'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, KeyRound, LogOut } from 'lucide-react';
import { initializePiSdk } from '@/lib/pi-sdk-client';
import { usePiSession } from './PiSessionProvider';

export default function PiAppStudioSignIn() {
  const {
    user,
    busy: globalBusy,
    error: globalError,
    setAuthenticatedSession,
    setSessionError,
    signOutAll,
  } = usePiSession();

  const [localBusy, setLocalBusy] = useState(false);
  const [minimized, setMinimized] = useState(true);
  const busy = localBusy || globalBusy;

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = params.get('access_token');
    const oauthError = params.get('error');
    if (!accessToken && !oauthError) return;

    const expectedState = sessionStorage.getItem('pi_oauth_state');
    sessionStorage.removeItem('pi_oauth_state');
    window.history.replaceState(null, '', window.location.pathname + window.location.search);

    if (!expectedState || params.get('state') !== expectedState) {
      queueMicrotask(() => setSessionError('Pi OAuth state validation failed. Please start sign-in again.'));
      return;
    }
    if (oauthError) {
      queueMicrotask(() => setSessionError(`Pi Sign-In was not completed: ${oauthError}`));
      return;
    }

    queueMicrotask(() => setLocalBusy(true));
    fetch('/api/pi/oauth-auth', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken }),
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.authenticated || typeof data.user?.username !== 'string') {
          throw new Error(data.error || 'Pi OAuth identity verification failed.');
        }
        setAuthenticatedSession({
          user: data.user,
          accessToken,
          authMethod: 'oauth',
        });
      })
      .catch((cause) => setSessionError(cause instanceof Error ? cause.message : 'Pi OAuth sign-in failed.'))
      .finally(() => setLocalBusy(false));
  }, [setAuthenticatedSession, setSessionError]);

  async function signIn() {
    setLocalBusy(true);
    setSessionError(null);
    try {
      if (!window.Pi) throw new Error('Pi SDK is not available. Open this app in Pi Browser and try again.');
      await initializePiSdk();
      const auth = await window.Pi.authenticate(['username'], () => {
        // Incomplete-payment recovery is handled strictly inside the payment flow.
      });
      if (!auth?.accessToken) throw new Error('Pi authentication did not return an access token.');
      const response = await fetch('/api/pi/auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: auth.accessToken }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.authenticated || typeof data.user?.username !== 'string') {
        throw new Error(data.error || 'App Studio could not verify this Pi account.');
      }
      setAuthenticatedSession({
        user: data.user,
        accessToken: auth.accessToken,
        authMethod: 'appstudio',
      });
    } catch (cause) {
      setSessionError(cause instanceof Error ? cause.message : 'Pi sign-in failed.');
    } finally {
      setLocalBusy(false);
    }
  }

  async function signInWithOAuth() {
    setLocalBusy(true);
    setSessionError(null);
    try {
      const clientId = process.env.NEXT_PUBLIC_PI_OAUTH_CLIENT_ID;
      const redirectUri = process.env.NEXT_PUBLIC_PI_OAUTH_REDIRECT_URI;
      if (!clientId) throw new Error('Pi OAuth Client ID is not configured for this deployment.');
      if (!redirectUri) throw new Error('The exact Pi OAuth redirect URI is not configured.');
      const registeredRedirect = new URL(redirectUri);
      if (registeredRedirect.protocol !== 'https:' || registeredRedirect.origin !== window.location.origin) {
        throw new Error('Pi OAuth is enabled only on its registered HTTPS domain. Open the production app URL in Pi Browser.');
      }
      if (!window.Pi) throw new Error('Pi SDK is not available. Open this app in Pi Browser and try again.');
      await initializePiSdk();
      const state = window.crypto.randomUUID();
      sessionStorage.setItem('pi_oauth_state', state);
      if (!window.Pi.signIn) throw new Error('Pi OAuth sign-in is not available in this SDK.');
      window.Pi.signIn({
        clientId,
        redirectUri,
        scopes: ['username'],
        state,
      });
    } catch (cause) {
      sessionStorage.removeItem('pi_oauth_state');
      setSessionError(cause instanceof Error ? cause.message : 'Pi OAuth sign-in could not start.');
      setLocalBusy(false);
    }
  }

  if (minimized && !globalError) {
    return (
      <div className="fixed bottom-4 right-4 z-[60]">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="Pi Unified Session Dock"
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
            user
              ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100 hover:bg-emerald-900'
              : 'border-violet-500/40 bg-[#11111A]/90 text-white hover:bg-[#1B1B2B]'
          }`}
        >
          {user ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          ) : (
            <KeyRound className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
          )}
          <span className="max-w-32 truncate font-latin-math">
            {user ? `π ${user.username}` : 'π Pi Session'}
          </span>
          <ChevronUp className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex max-w-[90vw] flex-wrap items-center gap-2 rounded-xl border border-white/15 bg-[#11111A]/95 p-2.5 text-xs text-white shadow-2xl backdrop-blur-md">
      {user ? (
        <>
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300" title={user.username}>
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="max-w-36 truncate font-latin-math">π {user.username}</span>
          </span>
          <span className="text-[10px] text-slate-400">· Unified App Session</span>
          <button
            type="button"
            onClick={() => void signOutAll()}
            disabled={busy}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2 py-1 hover:bg-white/10"
          >
            <LogOut className="h-3 w-3" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={signIn}
            className="rounded-lg bg-[#7C3AED] px-3 py-1.5 font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50"
          >
            {busy ? 'Signing in…' : 'Pi App Sign-In'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={signInWithOAuth}
            className="rounded-lg border border-white/20 px-3 py-1.5 font-semibold hover:bg-white/10 disabled:opacity-50"
          >
            Pi OAuth Sign-In
          </button>
        </>
      )}
      <button
        type="button"
        onClick={() => {
          setSessionError(null);
          setMinimized(true);
        }}
        aria-label="Minimize Pi session dock"
        className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
      >
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
      </button>
      {globalError && (
        <span role="alert" className="basis-full max-w-xs text-[11px] leading-relaxed text-rose-300">
          {globalError}
        </span>
      )}
    </div>
  );
}
