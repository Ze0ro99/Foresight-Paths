import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { exchangePiAccessToken, PiAppStudioAuthError, verifyPiAccessToken } from '@/lib/pi-appstudio-auth.mjs';
import { isPiPortalSsoEnabled } from '@/lib/pi-portal-sso.mjs';
import { callPiPortalSsoRpc, isPiPortalSsoSessionActive, registerPiPortalSsoSession, revokePiPortalSsoSession } from '@/lib/pi-portal-sso-server';
import {
  openPiAppStudioSession,
  PI_APP_SESSION_COOKIE,
  PI_APP_SESSION_TTL_SECONDS,
  sealPiAppStudioSession,
} from '@/lib/pi-appstudio-session.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function hasSameOrigin(req: NextRequest) {
  const origin = req.headers.get('origin');
  return Boolean(origin && origin === req.nextUrl.origin);
}

function noStore(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store, private');
  response.headers.set('Vary', 'Cookie');
  return response;
}

function clearSessionCookie(response: NextResponse) {
  response.cookies.set(PI_APP_SESSION_COOKIE, '', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    path: '/',
    maxAge: 0,
  });
  return response;
}

function getSession(req: NextRequest) {
  const secret = process.env.PI_APP_SESSION_SECRET;
  const encrypted = req.cookies.get(PI_APP_SESSION_COOKIE)?.value;
  if (!secret || !encrypted) return null;
  return openPiAppStudioSession(encrypted, secret);
}

export async function GET(req: NextRequest) {
  const session = getSession(req);
  if (!session) {
    return noStore(NextResponse.json({ authenticated: false }, { status: 401 }));
  }

  try {
    // A valid encrypted cookie is not sufficient by itself: re-check the
    // stored Pi access token with the authoritative Platform API on reads.
    const verified = await verifyPiAccessToken(session.sessionToken);
    if (verified.uid !== session.uid || verified.username !== session.username
      || (session.walletAddress && verified.walletAddress !== session.walletAddress)) {
      return clearSessionCookie(noStore(NextResponse.json(
        { authenticated: false, error: 'Pi session identity changed.' },
        { status: 401 },
      )));
    }

    const response = noStore(NextResponse.json({
      authenticated: true,
      user: verified,
      expiresAt: session.expiresAt,
    }));

    if (isPiPortalSsoEnabled(process.env)) {
      const sessionId = session.sessionId || randomUUID();
      const remainingSeconds = Math.max(
        1,
        Math.min(PI_APP_SESSION_TTL_SECONDS, session.expiresAt - Math.floor(Date.now() / 1000)),
      );
      // Registering an existing SID also refreshes newly consented wallet_address
      // claims. The RPC refuses to resurrect a centrally revoked session.
      const registered = await registerPiPortalSsoSession({
        sessionId,
        uid: verified.uid,
        username: verified.username,
        walletAddress: verified.walletAddress ?? null,
        expiresAt: session.expiresAt,
      });
      if (!registered) {
        return clearSessionCookie(noStore(NextResponse.json(
          { authenticated: false, error: 'The central Testnet session has been revoked or expired.' },
          { status: 401 },
        )));
      }

      if (!session.sessionId || session.walletAddress !== verified.walletAddress) {
        const encryptedSession = sealPiAppStudioSession({
          sessionToken: session.sessionToken,
          sessionId,
          user: verified,
        }, process.env.PI_APP_SESSION_SECRET!, Date.now(), remainingSeconds);
        if (encryptedSession.length > 3800) {
          return noStore(NextResponse.json(
            { authenticated: false, error: 'The unified session is too large for a secure cookie.' },
            { status: 502 },
          ));
        }
        response.cookies.set(PI_APP_SESSION_COOKIE, encryptedSession, {
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          path: '/',
          maxAge: remainingSeconds,
        });
      }
    }

    return response;
  } catch (error) {
    const status = error instanceof PiAppStudioAuthError ? error.status : 503;
    if (status === 400 || status === 401) {
      if (isPiPortalSsoEnabled(process.env) && session.sessionId) {
        try {
          // A rejected Pi token invalidates its canonical session and all child portals.
          await revokePiPortalSsoSession(session.sessionId);
        } catch {
          // Keep the host cookie so revocation can be retried; never leave an
          // unrevoked child portal while claiming the Pioneer is signed out.
          return noStore(NextResponse.json({
            authenticated: false,
            error: 'Pi rejected this session, but central portal revocation is temporarily unavailable. Retry session check.',
          }, { status: 503 }));
        }
      }
      return clearSessionCookie(noStore(NextResponse.json(
        { authenticated: false, error: 'Pi session could not be verified.' },
        { status: 401 },
      )));
    }

    // Preserve a valid cookie during transient upstream outages. Do not
    // claim authentication or silently switch to a client-provided identity.
    return noStore(NextResponse.json(
      { authenticated: false, error: 'Pi identity verification is temporarily unavailable.' },
      { status: 503 },
    ));
  }
}

export async function POST(req: NextRequest) {
  if (!hasSameOrigin(req)) {
    return noStore(NextResponse.json({ error: 'Same-origin authentication is required.' }, { status: 403 }));
  }

  const secret = process.env.PI_APP_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    return noStore(NextResponse.json({ error: 'App session encryption is not configured.' }, { status: 503 }));
  }
  const previousSession = openPiAppStudioSession(
    req.cookies.get(PI_APP_SESSION_COOKIE)?.value || '',
    secret,
  );

  let body: { accessToken?: unknown };
  try {
    const raw = await req.text();
    if (raw.length > 12000) {
      return noStore(NextResponse.json({ error: 'Authentication request is too large.' }, { status: 413 }));
    }
    body = JSON.parse(raw);
  } catch {
    return noStore(NextResponse.json({ error: 'A valid JSON body is required.' }, { status: 400 }));
  }

  try {
    // Verify identity independently with Pi before relying on App Studio session exchange.
    const platformUser = await verifyPiAccessToken(body.accessToken);
    const appStudioSession = await exchangePiAccessToken(body.accessToken);
    if (appStudioSession.user.uid !== platformUser.uid) {
      throw new PiAppStudioAuthError('Pi Platform and App Studio returned different user identities.', 401);
    }

    let sessionId = randomUUID();
    let sessionExpiresAt = Math.floor(Date.now() / 1000) + PI_APP_SESSION_TTL_SECONDS;

    if (isPiPortalSsoEnabled(process.env) && previousSession?.sessionId) {
      let previousPiUser: { uid: string; username: string; walletAddress?: string } | null = null;
      try {
        previousPiUser = await verifyPiAccessToken(previousSession.sessionToken);
      } catch (error) {
        if (!(error instanceof PiAppStudioAuthError) || (error.status !== 400 && error.status !== 401)) {
          // Do not switch identity while the current canonical session cannot be checked.
          throw new PiAppStudioAuthError('The existing Pi session must be verified before switching accounts.', 503);
        }
      }

      if (previousPiUser?.uid === platformUser.uid
        && await isPiPortalSsoSessionActive(previousSession.sessionId)) {
        // Re-authentication for the same Pioneer keeps the canonical SID and child portals.
        sessionId = previousSession.sessionId;
        sessionExpiresAt = previousSession.expiresAt;
      } else {
        // A different or no-longer-valid Pi identity must revoke old child portals first.
        // A missing registry row is safe: its FK-linked child records cannot remain.
        await revokePiPortalSsoSession(previousSession.sessionId);
      }
    }

    const verified = {
      sessionToken: appStudioSession.sessionToken,
      sessionId,
      user: platformUser,
    };
    if (isPiPortalSsoEnabled(process.env)) {
      const registered = await registerPiPortalSsoSession({
        sessionId: verified.sessionId,
        uid: verified.user.uid,
        username: verified.user.username,
        walletAddress: verified.user.walletAddress ?? null,
        expiresAt: sessionExpiresAt,
      });
      if (!registered) {
        return noStore(NextResponse.json({ error: 'The central Testnet Pi session registry is unavailable.' }, { status: 503 }));
      }
    }
    const remainingTtl = Math.max(1, sessionExpiresAt - Math.floor(Date.now() / 1000));
    const encryptedSession = sealPiAppStudioSession(verified, secret, Date.now(), remainingTtl);
    if (encryptedSession.length > 3800) {
      return noStore(NextResponse.json({ error: 'App Studio session is too large for a secure browser cookie.' }, { status: 502 }));
    }

    const response = NextResponse.json({
      authenticated: true,
      user: verified.user,
    });
    response.cookies.set(PI_APP_SESSION_COOKIE, encryptedSession, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/',
      maxAge: PI_APP_SESSION_TTL_SECONDS,
    });
    return noStore(response);
  } catch (error) {
    const status = error instanceof PiAppStudioAuthError ? error.status : 502;
    return noStore(NextResponse.json({
      authenticated: false,
      error: error instanceof Error ? error.message : 'Pi authentication failed.',
    }, { status }));
  }
}

export async function DELETE(req: NextRequest) {
  if (!hasSameOrigin(req)) {
    return noStore(NextResponse.json({ error: 'Same-origin logout is required.' }, { status: 403 }));
  }

  const secret = process.env.PI_APP_SESSION_SECRET;
  const encrypted = req.cookies.get(PI_APP_SESSION_COOKIE)?.value;
  const session = secret && encrypted ? openPiAppStudioSession(encrypted, secret) : null;
  if (isPiPortalSsoEnabled(process.env) && session?.sessionId) {
    try {
      const revoked = await revokePiPortalSsoSession(session.sessionId);
      if (!revoked) {
        return noStore(NextResponse.json({
          authenticated: false,
          globalLogout: false,
          error: 'The central Testnet session could not be revoked. Retry logout to stop every portal session.',
        }, { status: 503 }));
      }
    } catch {
      return noStore(NextResponse.json({
        authenticated: false,
        globalLogout: false,
        error: 'The central Testnet session registry is unavailable. Retry logout to confirm global sign-out.',
      }, { status: 503 }));
    }
  }
  const response = NextResponse.json({ authenticated: false, globalLogout: true });
  clearSessionCookie(response);
  return noStore(response);
}
