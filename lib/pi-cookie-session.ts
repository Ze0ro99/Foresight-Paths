import type { NextRequest } from 'next/server';
import {
  openPiAppStudioSession,
  PI_APP_SESSION_COOKIE,
} from '@/lib/pi-appstudio-session.mjs';
import {
  PiAppStudioAuthError,
  verifyPiAccessToken,
} from '@/lib/pi-appstudio-auth.mjs';
import { isPiPortalSsoEnabled } from '@/lib/pi-portal-sso.mjs';
import { isPiPortalSsoSessionActive } from '@/lib/pi-portal-sso-server';

export type VerifiedPiCookieSession = {
  uid: string;
  username: string;
  /** Server-only token retained inside the encrypted HttpOnly host cookie. */
  serverAccessToken: string;
};

export type VerifiedPiCookieSessionResult =
  | { ok: true; session: VerifiedPiCookieSession }
  | { ok: false; status: 401 | 503 };

export function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  return Boolean(origin && origin === request.nextUrl.origin);
}

/** Revalidate the encrypted host session against Pi before trusting its identity. */
export async function getVerifiedPiCookieSession(
  request: NextRequest,
): Promise<VerifiedPiCookieSessionResult> {
  const secret = process.env.PI_APP_SESSION_SECRET;
  if (!secret || secret.length < 32) return { ok: false, status: 503 };

  const cookieValue = request.cookies.get(PI_APP_SESSION_COOKIE)?.value;
  if (!cookieValue) return { ok: false, status: 401 };

  const stored = openPiAppStudioSession(cookieValue, secret);
  if (!stored) return { ok: false, status: 401 };

  try {
    const identity = await verifyPiAccessToken(stored.sessionToken);
    if (
      identity.uid !== stored.uid
      || identity.username !== stored.username
      || (stored.walletAddress && identity.walletAddress !== stored.walletAddress)
    ) {
      return { ok: false, status: 401 };
    }

    if (isPiPortalSsoEnabled(process.env)) {
      if (!stored.sessionId || !(await isPiPortalSsoSessionActive(stored.sessionId))) {
        return { ok: false, status: 401 };
      }
    }

    return {
      ok: true,
      session: {
        uid: identity.uid,
        username: identity.username,
        serverAccessToken: stored.sessionToken,
      },
    };
  } catch (error) {
    if (error instanceof PiAppStudioAuthError
      && (error.status === 400 || error.status === 401)) {
      return { ok: false, status: 401 };
    }
    return { ok: false, status: 503 };
  }
}
