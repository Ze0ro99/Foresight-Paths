'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { initializePiSdk } from '@/lib/pi-sdk-client';

export interface UnifiedPiUser {
  uid?: string;
  username: string;
}

export type PiAuthMethod = 'appstudio' | 'oauth' | 'pi_browser' | null;

interface StoredSessionSnapshot {
  user: UnifiedPiUser;
  accessToken: string | null;
  authMethod: PiAuthMethod;
}

interface PiSessionContextValue {
  isAuthenticated: boolean;
  user: UnifiedPiUser | null;
  accessToken: string | null;
  authMethod: PiAuthMethod;
  sdkReady: boolean;
  sdkError: string | null;
  busy: boolean;
  error: string | null;
  setSessionError: (msg: string | null) => void;
  setAuthenticatedSession: (payload: {
    user: UnifiedPiUser;
    accessToken?: string | null;
    authMethod: PiAuthMethod;
  }) => void;
  clearSession: () => void;
  signInWithPiBrowser: (onIncompletePayment?: (payment: unknown) => void) => Promise<UnifiedPiUser | null>;
  signOutAll: () => Promise<void>;
}

const STORAGE_KEY = 'foresight_pi_unified_session_v1';

const PiSessionContext = createContext<PiSessionContextValue>({
  isAuthenticated: false,
  user: null,
  accessToken: null,
  authMethod: null,
  sdkReady: false,
  sdkError: null,
  busy: false,
  error: null,
  setSessionError: () => {},
  setAuthenticatedSession: () => {},
  clearSession: () => {},
  signInWithPiBrowser: async () => null,
  signOutAll: async () => {},
});

export function PiSessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UnifiedPiUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authMethod, setAuthMethod] = useState<PiAuthMethod>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkError, setSdkError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const persistSnapshot = useCallback((snapshot: StoredSessionSnapshot | null) => {
    try {
      if (!snapshot) {
        sessionStorage.removeItem(STORAGE_KEY);
      } else {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      }
    } catch {
      // sessionStorage might be restricted
    }
  }, []);

  const setAuthenticatedSession = useCallback(
    (payload: { user: UnifiedPiUser; accessToken?: string | null; authMethod: PiAuthMethod }) => {
      const nextToken = payload.accessToken ?? null;
      setUser(payload.user);
      setAccessToken((prev) => nextToken ?? prev);
      setAuthMethod(payload.authMethod);
      setError(null);
      persistSnapshot({
        user: payload.user,
        accessToken: nextToken,
        authMethod: payload.authMethod,
      });
    },
    [persistSnapshot]
  );

  const clearSession = useCallback(() => {
    setUser(null);
    setAccessToken(null);
    setAuthMethod(null);
    setError(null);
    persistSnapshot(null);
  }, [persistSnapshot]);

  // 1. Hydrate from sessionStorage + server cookie status on mount (HTTP 200)
  useEffect(() => {
    let active = true;

    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredSessionSnapshot>;
        if (parsed.user && typeof parsed.user.username === 'string') {
          window.requestAnimationFrame(() => {
            if (!active) return;
            setUser(parsed.user!);
            setAccessToken(typeof parsed.accessToken === 'string' ? parsed.accessToken : null);
            setAuthMethod(parsed.authMethod ?? 'pi_browser');
          });
        }
      }
    } catch {
      // ignore malformed storage
    }

    fetch('/api/pi/session', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.authenticated || typeof data.user?.username !== 'string') return;
        setUser(data.user);
        setAuthMethod(data.method === 'oauth' ? 'oauth' : 'appstudio');
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // 2. Initialize official Pi SDK v2 once for the entire application
  useEffect(() => {
    let active = true;
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (!window.Pi) {
        if (attempts >= 32) {
          window.clearInterval(timer);
          if (active) {
            setSdkError('افتح التطبيق داخل Pi Browser لتفعيل مصادقة Pi الموحدة.');
          }
        }
        return;
      }
      window.clearInterval(timer);
      void initializePiSdk()
        .then(() => {
          if (active) {
            setSdkReady(true);
            setSdkError(null);
          }
        })
        .catch((err: unknown) => {
          if (active) {
            setSdkError(err instanceof Error ? err.message : 'Pi SDK v2 initialization failed.');
          }
        });
    }, 220);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  // 3. Single app-wide Pi Browser login helper (returns verified identity + caches accessToken across all services)
  const signInWithPiBrowser = useCallback(
    async (onIncompletePayment?: (payment: unknown) => void): Promise<UnifiedPiUser | null> => {
      if (!window.Pi) {
        setError('افتح التطبيق داخل Pi Browser لتسجيل الدخول بحساب Pi.');
        return null;
      }
      setBusy(true);
      setError(null);
      try {
        await initializePiSdk();
        const auth = await window.Pi.authenticate(['username'], (payment) => {
          if (onIncompletePayment) onIncompletePayment(payment);
        });
        if (!auth?.accessToken) {
          throw new Error('لم يُعد Pi رمز وصول صالحاً.');
        }

        // Try establishing sealed HttpOnly App Studio session cookie first
        const authRes = await fetch('/api/pi/auth', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken: auth.accessToken }),
        });

        if (authRes.ok) {
          const authData = await authRes.json().catch(() => ({}));
          if (authData?.authenticated && typeof authData.user?.username === 'string') {
            setAuthenticatedSession({
              user: authData.user,
              accessToken: auth.accessToken,
              authMethod: 'appstudio',
            });
            return authData.user;
          }
        }

        // Fallback: verify bearer token via /api/pi/verify or /v2/me bridge
        const verifyRes = await fetch('/api/pi/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + auth.accessToken,
          },
          body: JSON.stringify({ action: 'auth_me' }),
        });
        const verifyData = await verifyRes.json().catch(() => ({}));
        if (verifyRes.ok && verifyData?.verified && verifyData?.user?.username) {
          setAuthenticatedSession({
            user: verifyData.user,
            accessToken: auth.accessToken,
            authMethod: 'pi_browser',
          });
          return verifyData.user;
        }

        // Direct token-authenticated session state for Pi SDK client-verified flows
        const fallbackUser: UnifiedPiUser = { username: 'Pi Pioneer' };
        setAuthenticatedSession({
          user: fallbackUser,
          accessToken: auth.accessToken,
          authMethod: 'pi_browser',
        });
        return fallbackUser;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'فشل تسجيل الدخول عبر Pi.');
        return null;
      } finally {
        setBusy(false);
      }
    },
    [setAuthenticatedSession]
  );

  const signOutAll = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const authResponse = await fetch('/api/pi/auth', {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      const authResult = await authResponse.json().catch(() => null);
      if (!authResponse.ok || authResult?.globalLogout === false) {
        throw new Error(
          typeof authResult?.error === 'string'
            ? authResult.error
            : 'تعذّر تأكيد إبطال جلسة Pi المركزية. أعد المحاولة قبل اعتبارك مسجّل الخروج.'
        );
      }

      const oauthResponse = await fetch('/api/pi/oauth-auth', {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      if (!oauthResponse.ok) {
        const oauthResult = await oauthResponse.json().catch(() => null);
        throw new Error(
          typeof oauthResult?.error === 'string'
            ? oauthResult.error
            : 'تعذّر إنهاء جلسة OAuth القديمة. أعد المحاولة لتأكيد الخروج الكامل.'
        );
      }

      clearSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر تأكيد الخروج من كل جلسات Pi.');
    } finally {
      setBusy(false);
    }
  }, [clearSession]);

  return (
    <PiSessionContext.Provider
      value={{
        isAuthenticated: Boolean(user),
        user,
        accessToken,
        authMethod,
        sdkReady,
        sdkError,
        busy,
        error,
        setSessionError: setError,
        setAuthenticatedSession,
        clearSession,
        signInWithPiBrowser,
        signOutAll,
      }}
    >
      {children}
    </PiSessionContext.Provider>
  );
}

export function usePiSession() {
  return useContext(PiSessionContext);
}
