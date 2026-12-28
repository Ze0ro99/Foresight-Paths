import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  openPiAppStudioSession,
  PI_APP_SESSION_COOKIE,
  PI_APP_SESSION_TTL_SECONDS,
  sealPiAppStudioSession,
} from '@/lib/pi-appstudio-session.mjs';
import {
  PiAppStudioAuthError,
  verifyPiAccessToken,
} from '@/lib/pi-appstudio-auth.mjs';
import { isPiPortalSsoEnabled } from '@/lib/pi-portal-sso.mjs';
import { isPiPortalSsoSessionActive, registerPiPortalSsoSession, revokePiPortalSsoSession } from '@/lib/pi-portal-sso-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PI_OAUTH_SESSION_COOKIE = 'foresight_pi_oauth_session';

function noStore(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store, private');
  response.headers.set('Vary', 'Cookie');
  return response;
}

function clearCookie(response: NextResponse, name: string) {
  response.cookies.set(name, '', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    path: '/',
    maxAge: 0,
  });
  return response;
}

async function verifiedSessionResponse(
  cookieValue: string,
  secret: string,
  cookieName: string,
  method: 'appstudio' | 'oauth',
) {
  const session = openPiAppStudioSession(cookieValue, secret);
  if (!session) return null;

  try {
    // Never report authenticated from the locally encrypted cookie alone.
    const verified = await verifyPiAccessToken(session.sessionToken);
    if (verified.uid !== session.uid || verified.username !== session.username
      || (session.walletAddress && verified.walletAddress !== session.walletAddress)) {
      throw new PiAppStudioAuthError('Pi session identity changed.', 401);
    }

    const ssoEnabled = isPiPortalSsoEnabled(process.env);
    let sessionId = session.sessionId;
    if (ssoEnabled) {
      sessionId ||= randomUUID();
      let active = await isPiPortalSsoSessionActive(sessionId);
      if (!active) {
        active = await registerPiPortalSsoSession({
          sessionId,
          uid: verified.uid,
          username: verified.username,
          walletAddress: verified.walletAddress ?? null,
          expiresAt: session.expiresAt,
        });
      }
      if (!active) {
        return clearCookie(noStore(NextResponse.json({
          authenticated: false,
          method: null,
          user: null,
          error: 'The central Testnet session has been revoked or expired.',
        }, { status: 401 })), cookieName);
      }
    }

    const response = noStore(NextResponse.json({
      authenticated: true,
      method,
      user: verified,
      expiresAt: session.expiresAt,
    }));

    if (ssoEnabled) {
      // Upgrade legacy cookies to one canonical, centrally revocable host session.
      const needsUpgrade = !session.sessionId || session.walletAddress !== verified.walletAddress;
      const mustConsolidateOAuth = cookieName === PI_OAUTH_SESSION_COOKIE;
      if (needsUpgrade) {
        const remainingSeconds = Math.max(
          1,
          Math.min(PI_APP_SESSION_TTL_SECONDS, session.expiresAt - Math.floor(Date.now() / 1000)),
        );
        const encrypted = sealPiAppStudioSession({
          sessionToken: session.sessionToken,
          sessionId,
          user: verified,
        }, secret, Date.now(), remainingSeconds);
        if (encrypted.length > 3800) {
          throw new PiAppStudioAuthError('The unified Pi session is too large for a secure cookie.', 502);
        }
        response.cookies.set(PI_APP_SESSION_COOKIE, encrypted, {
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          path: '/',
          maxAge: remainingSeconds,
        });
      } else if (mustConsolidateOAuth) {
        const remainingSeconds = Math.max(1, session.expiresAt - Math.floor(Date.now() / 1000));
        response.cookies.set(PI_APP_SESSION_COOKIE, cookieValue, {
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          path: '/',
          maxAge: remainingSeconds,
        });
      }
      if (mustConsolidateOAuth) clearCookie(response, PI_OAUTH_SESSION_COOKIE);
    }

    if (!ssoEnabled && cookieName === PI_OAUTH_SESSION_COOKIE) {
      // Even without the central SSO registry, in-app services use one canonical
      // HttpOnly host cookie. Consolidate OAuth before reporting the session.
      const remainingSeconds = Math.max(1, session.expiresAt - Math.floor(Date.now() / 1000));
      response.cookies.set(PI_APP_SESSION_COOKIE, cookieValue, {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        path: '/',
        maxAge: remainingSeconds,
      });
      clearCookie(response, PI_OAUTH_SESSION_COOKIE);
    }

    return response;
  } catch (error) {
    const status = error instanceof PiAppStudioAuthError ? error.status : 503;
    if (status === 400 || status === 401) {
      if (isPiPortalSsoEnabled(process.env) && session.sessionId) {
        try {
          // A rejected Pi token invalidates the canonical Testnet session and its child portals.
          await revokePiPortalSsoSession(session.sessionId);
        } catch {
          return noStore(NextResponse.json({
            authenticated: false,
            method: null,
            user: null,
            error: 'Pi rejected this session, but central portal revocation is temporarily unavailable. Retry session check.',
          }, { status: 503 }));
        }
      }
      return clearCookie(noStore(NextResponse.json({
        authenticated: false,
        method: null,
        user: null,
      }, { status: 401 })), cookieName);
    }

    // Upstream outages are not treated as successful sign-in and do not
    // silently fall back to a second cookie/session.
    return noStore(NextResponse.json({
      authenticated: false,
      method: null,
      user: null,
      error: 'Pi identity verification is temporarily unavailable.',
    }, { status: 503 }));
  }
}

export async function GET(req: NextRequest) {
  const secret = process.env.PI_APP_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    return noStore(NextResponse.json({
      authenticated: false,
      method: null,
      user: null,
    }));
  }

  const appCookie = req.cookies.get(PI_APP_SESSION_COOKIE)?.value;
  if (appCookie) {
    const response = await verifiedSessionResponse(appCookie, secret, PI_APP_SESSION_COOKIE, 'appstudio');
    if (response) return response;
  }

  const oauthCookie = req.cookies.get(PI_OAUTH_SESSION_COOKIE)?.value;
  if (oauthCookie) {
    const response = await verifiedSessionResponse(oauthCookie, secret, PI_OAUTH_SESSION_COOKIE, 'oauth');
    if (response) return response;
  }

  // Preserve the existing HTTP 200 contract for "no signed-in user".
  return noStore(NextResponse.json({
    authenticated: false,
    method: null,
    user: null,
  }));
}
