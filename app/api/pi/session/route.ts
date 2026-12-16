import { NextRequest, NextResponse } from 'next/server';
import {
  openPiAppStudioSession,
  PI_APP_SESSION_COOKIE,
} from '@/lib/pi-appstudio-session.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PI_OAUTH_SESSION_COOKIE = 'foresight_pi_oauth_session';

export async function GET(req: NextRequest) {
  const secret = process.env.PI_APP_SESSION_SECRET;
  if (secret && secret.length >= 32) {
    const appCookie = req.cookies.get(PI_APP_SESSION_COOKIE)?.value;
    if (appCookie) {
      const appSession = openPiAppStudioSession(appCookie, secret);
      if (appSession) {
        return NextResponse.json(
          {
            authenticated: true,
            method: 'appstudio',
            user: { uid: appSession.uid, username: appSession.username },
            expiresAt: appSession.expiresAt,
          },
          { headers: { 'Cache-Control': 'no-store, private' } }
        );
      }
    }

    const oauthCookie = req.cookies.get(PI_OAUTH_SESSION_COOKIE)?.value;
    if (oauthCookie) {
      const oauthSession = openPiAppStudioSession(oauthCookie, secret);
      if (oauthSession) {
        return NextResponse.json(
          {
            authenticated: true,
            method: 'oauth',
            user: { uid: oauthSession.uid, username: oauthSession.username },
            expiresAt: oauthSession.expiresAt,
          },
          { headers: { 'Cache-Control': 'no-store, private' } }
        );
      }
    }
  }

  return NextResponse.json(
    {
      authenticated: false,
      method: null,
      user: null,
    },
    { headers: { 'Cache-Control': 'no-store, private' } }
  );
}
