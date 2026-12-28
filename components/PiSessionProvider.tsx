'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { initializePiSdk } from '@/lib/pi-sdk-client';

export interface UnifiedPiUser {
  uid?: string;
  username: string;
}

export type PiAuthMethod = 'appstudio' | 'oauth' | 'pi_browser' | null;

interface PiSessionContextValue {
  isAuthenticated: boolean;
  user: UnifiedPiUser | null;
  authMethod: PiAuthMethod;
  sdkReady: boolean;
  sdkError: string | null;
  busy: boolean;
  error: string | null;
  setSessionError: (msg: string | null) => void;
  setAuthenticatedSession: (payload: {
    user: UnifiedPiUser;
    authMethod: PiAuthMethod;
  }) => void;
  clearSession: () => void;
  signInWithPiBrowser: (onIncompletePayment?: (payment: unknown) => void) => Promise<UnifiedPiUser | null>;
  signOutAll: () => Promise<void>;
}

const PiSessionContext = createContext<PiSessionContextValue>({
  isAuthenticated: false,
  user: null,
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
  const [authMethod, setAuthMethod] = useState<PiAuthMethod>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkError, setSdkError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setAuthenticatedSession = useCallback(
    (payload: { user: UnifiedPiUser; authMethod: PiAuthMethod }) => {
      setUser(payload.user);
      setAuthMethod(payload.authMethod);
      setError(null);
    },
    []
  );

  const clearSession = useCallback(() => {
    setUser(null);
    setAuthMethod(null);
    setError(null);
  }, []);

  // 1. The server-owned HttpOnly cookie is the only persistent session source.
  // Remove the legacy snapshot once; never read or write a Pi bearer token in browser storage.
  useEffect(() => {
    let active = true;
    try {
      sessionStorage.removeItem('foresight_pi_unified_session_v1');
    } catch {
      // Browser storage may be disabled; the HttpOnly cookie remains authoritative.
    }

    fetch('/api/pi/session', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.authenticated && typeof data.user?.username === 'string') {
          setUser(data.user);
          setAuthMethod(data.method === 'oauth' ? 'oauth' : 'appstudio');
        } else {
          setUser(null);
          setAuthMethod(null);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setAuthMethod(null);
        }
      });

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

  // 3. Pi access tokens exist only transiently during the initial server exchange.
  // Every later in-app request authenticates with the sealed HttpOnly host cookie.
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
        if (!auth?.accessToken) throw new Error('لم يُعد Pi رمز وصول صالحاً.');

        const authRes = await fetch('/api/pi/auth', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken: auth.accessToken }),
        });
        const authData = await authRes.json().catch(() => ({}));
        if (!authRes.ok || authData?.authenticated !== true
          || typeof authData.user?.username !== 'string'
          || typeof authData.user?.uid !== 'string') {
          throw new Error(typeof authData?.error === 'string'
            ? authData.error
            : 'تعذر إنشاء جلسة Pi خادمية موثوقة.');
        }
        setAuthenticatedSession({ user: authData.user, authMethod: 'appstudio' });
        return authData.user;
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
