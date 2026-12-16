'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { initializePiSdk } from '@/lib/pi-sdk-client';
import { usePiSession } from './PiSessionProvider';

type PiIdentity = { uid: string; username: string };
type PaymentPlan = { id: string; amount: number; label: string };
type PiIncompletePayment = { identifier?: unknown; paymentId?: unknown };
type VerifyResponse = {
  approved?: boolean;
  completed?: boolean;
  verified?: boolean;
  recovered?: boolean;
  entitlementGranted?: boolean;
  error?: string;
  note?: string;
};

const TESTNET_PLANS: PaymentPlan[] = [
  { id: 'testnet_payment_0_1_demo', amount: 0.1, label: '0.1 Pi' },
  { id: 'testnet_payment_1_0_demo', amount: 1, label: '1 Pi' },
];

function getPaymentId(value: unknown): string | null {
  if (!value || typeof value !== 'object') return null;
  const payment = value as PiIncompletePayment;
  const candidate =
    typeof payment.identifier === 'string'
      ? payment.identifier
      : typeof payment.paymentId === 'string'
        ? payment.paymentId
        : '';
  return /^[A-Za-z0-9_-]{6,160}$/.test(candidate) ? candidate : null;
}

async function postVerification(body: Record<string, string>): Promise<VerifyResponse> {
  const response = await fetch('/api/pi/verify', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = (await response.json().catch(() => ({}))) as VerifyResponse;
  if (!response.ok) {
    throw new Error(result.error || 'Pi could not verify this payment step.');
  }
  return result;
}

export default function PiSandboxPaymentPanel({ locale }: { locale: string }) {
  const ar = locale === 'ar';
  const { setAuthenticatedSession, signOutAll } = usePiSession();
  const [sdkReady, setSdkReady] = useState(false);
  const [paymentReady, setPaymentReady] = useState(false);
  const [identity, setIdentity] = useState<PiIdentity | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [recoveryPending, setRecoveryPending] = useState(false);
  const [message, setMessage] = useState('');
  const [settledPayment, setSettledPayment] = useState<string | null>(null);
  const pendingIncompleteRef = useRef<string[]>([]);
  const authenticatedRef = useRef(false);
  const recoveryLockRef = useRef(false);
  const mountedRef = useRef(true);

  const drainIncompletePayments = useCallback(async (): Promise<boolean> => {
    if (!authenticatedRef.current || recoveryLockRef.current) return false;
    if (pendingIncompleteRef.current.length === 0) return true;

    recoveryLockRef.current = true;
    if (mountedRef.current) setRecoveryPending(true);
    try {
      while (pendingIncompleteRef.current.length > 0) {
        const paymentId = pendingIncompleteRef.current[0];
        const result = await postVerification({
          action: 'payment_recover_incomplete',
          paymentId,
        });
        if (result.completed !== true || result.verified !== true) {
          throw new Error(result.error || 'The interrupted payment still requires review.');
        }
        pendingIncompleteRef.current.shift();
        if (mountedRef.current) {
          setSettledPayment(paymentId);
          setMessage(ar
            ? 'تمت استعادة الدفعة غير المكتملة والتحقق منها من Pi. لم تُمنح أي صلاحية مدفوعة.'
            : 'The interrupted Pi payment was recovered and verified. No paid entitlement was granted.');
        }
      }
      return true;
    } catch (error) {
      if (mountedRef.current) {
        setMessage(error instanceof Error
          ? error.message
          : (ar ? 'تعذرت استعادة الدفعة؛ أوقفنا أي شراء جديد.' : 'Payment recovery failed; new purchases are blocked.'));
      }
      return false;
    } finally {
      recoveryLockRef.current = false;
      if (mountedRef.current) setRecoveryPending(pendingIncompleteRef.current.length > 0);
    }
  }, [ar]);

  const queueIncompletePayment = useCallback((payment: unknown) => {
    const paymentId = getPaymentId(payment);
    if (!paymentId) {
      if (mountedRef.current) {
        setMessage(ar
          ? 'أبلغ Pi عن دفعة غير مكتملة دون معرّف صالح؛ أوقفنا الشراء الجديد.'
          : 'Pi reported an incomplete payment without a valid identifier; new purchases are blocked.');
        setRecoveryPending(true);
      }
      return;
    }
    if (!pendingIncompleteRef.current.includes(paymentId)) {
      pendingIncompleteRef.current.push(paymentId);
    }
    if (mountedRef.current) {
      setRecoveryPending(true);
      setMessage(ar
        ? 'وجدت Pi دفعة سابقة غير مكتملة. نتحقق منها قبل السماح بشراء جديد.'
        : 'Pi found an earlier incomplete payment. It must be reconciled before another purchase.');
    }
    if (authenticatedRef.current) void drainIncompletePayments();
  }, [ar, drainIncompletePayments]);

  const refreshStatus = useCallback(async () => {
    const [authResponse, readinessResponse] = await Promise.all([
      fetch('/api/pi/session', { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/pi/verify', { credentials: 'same-origin', cache: 'no-store' }),
    ]);
    const authPayload = await authResponse.json().catch(() => ({}));
    const readiness = await readinessResponse.json().catch(() => ({}));
    if (mountedRef.current) {
      const validIdentity = authResponse.ok &&
        authPayload.authenticated === true &&
        typeof authPayload.user?.uid === 'string' &&
        typeof authPayload.user?.username === 'string';
      setIdentity(validIdentity ? authPayload.user : null);
      authenticatedRef.current = validIdentity;
      setPaymentReady(readinessResponse.ok && readiness.paymentEnabled === true &&
        readiness.network === 'Pi Testnet');
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    let active = true;
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (!window.Pi) {
        if (attempts >= 40) {
          window.clearInterval(timer);
          if (active) setMessage(ar
            ? 'افتح التطبيق من Pi Browser لتحميل خدمة Pi.'
            : 'Open this app in Pi Browser to load the Pi service.');
        }
        return;
      }
      window.clearInterval(timer);
      void initializePiSdk()
        .then(async () => {
          if (!active) return;
          setSdkReady(true);
          await refreshStatus();
        })
        .catch(() => {
          if (active) setMessage(ar
            ? 'تعذرت تهيئة خدمة Pi.'
            : 'Pi service initialization failed.');
        });
    }, 200);

    return () => {
      active = false;
      mountedRef.current = false;
      window.clearInterval(timer);
    };
  }, [ar, refreshStatus]);

  const authenticateForPayments = useCallback(async (): Promise<boolean> => {
    if (!window.Pi || !sdkReady) {
      setMessage(ar ? 'افتح التطبيق داخل Pi Browser أولاً.' : 'Open the app inside Pi Browser first.');
      return false;
    }

    setAuthBusy(true);
    setMessage('');
    try {
      await initializePiSdk();
      const auth = await window.Pi.authenticate(
        ['username', 'payments'],
        queueIncompletePayment,
      );
      if (!auth?.accessToken) throw new Error('Pi authentication did not return an access token.');

      const response = await fetch('/api/pi/auth', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: auth.accessToken }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.authenticated !== true ||
          typeof payload.user?.uid !== 'string' || typeof payload.user?.username !== 'string') {
        throw new Error(payload.error || 'App Studio could not verify this Pi account.');
      }

      setIdentity(payload.user);
      setAuthenticatedSession({
        user: payload.user,
        accessToken: auth.accessToken,
        authMethod: 'appstudio',
      });
      authenticatedRef.current = true;
      const hadIncompletePayment = pendingIncompleteRef.current.length > 0;
      if (hadIncompletePayment) {
        const recovered = await drainIncompletePayments();
        if (!recovered) return false;
        setMessage(ar
          ? 'اكتملت مراجعة الدفعة السابقة. راجع حالتها ثم اضغط شراء مرة أخرى عند الحاجة.'
          : 'The earlier payment has been reconciled. Review its status, then start a new purchase separately if needed.');
        return false;
      }
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : (ar ? 'فشل التحقق من حساب Pi.' : 'Pi account verification failed.'));
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, [ar, drainIncompletePayments, queueIncompletePayment, sdkReady, setAuthenticatedSession]);

  const startPayment = useCallback(async (plan: PaymentPlan) => {
    if (authBusy || paymentBusy || recoveryPending || !paymentReady) return;
    setSettledPayment(null);
    const authenticated = await authenticateForPayments();
    if (!authenticated || !window.Pi) return;

    setPaymentBusy(true);
    setMessage(ar
      ? 'أكمل موافقة الدفع داخل Pi Browser. لن تُمنح ميزة مدفوعة في هذا الاختبار.'
      : 'Complete the payment approval in Pi Browser. This test does not grant a paid feature.');

    try {
      await initializePiSdk();
      window.Pi.createPayment(
        {
          amount: plan.amount,
          memo: `Foresight Paths Testnet payment verification — ${plan.label}`,
          metadata: {
            app: 'foresight-paths',
            network: 'Pi Testnet',
            planId: plan.id,
          },
        },
        {
          onReadyForServerApproval: async (paymentId) => {
            const result = await postVerification({
              action: 'payment_approve',
              paymentId,
              planId: plan.id,
            });
            if (result.approved !== true && result.completed !== true) {
              throw new Error('Pi server approval was not confirmed.');
            }
            if (mountedRef.current) {
              setMessage(ar
                ? 'تم اعتماد الطلب خادمياً. انتظر تأكيد المعاملة داخل Pi.'
                : 'The server approved the payment request. Waiting for Pi transaction confirmation.');
            }
          },
          onReadyForServerCompletion: async (paymentId, txid) => {
            const result = await postVerification({
              action: 'payment_complete',
              paymentId,
              planId: plan.id,
              txid,
            });
            if (result.completed !== true || result.verified !== true || result.entitlementGranted !== false) {
              throw new Error('Pi settlement could not be verified by the server.');
            }
            if (mountedRef.current) {
              setPaymentBusy(false);
              setSettledPayment(paymentId);
              setMessage(ar
                ? 'اكتمل التحقق من تسوية Test-Pi. هذه تجربة دفع فقط ولا تمنح رصيداً أو اشتراكاً أو صلاحية.'
                : 'Test-Pi settlement was verified. This is a payment-flow test only; it grants no credits, subscription, or entitlement.');
            }
          },
          onCancel: () => {
            if (mountedRef.current) {
              setPaymentBusy(false);
              setMessage(ar ? 'ألغيت عملية الدفع.' : 'The payment was cancelled.');
            }
          },
          onError: (error) => {
            if (mountedRef.current) {
              setPaymentBusy(false);
              setMessage(error instanceof Error ? error.message : (ar ? 'تعذر إكمال الدفع.' : 'The payment could not be completed.'));
            }
          },
        },
      );
    } catch (error) {
      setPaymentBusy(false);
      setMessage(error instanceof Error ? error.message : (ar ? 'تعذر بدء عملية الدفع.' : 'Could not start the payment.'));
    }
  }, [ar, authBusy, authenticateForPayments, paymentBusy, paymentReady, recoveryPending]);

  const signOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOutAll();
      authenticatedRef.current = false;
      setIdentity(null);
      setMessage(ar ? 'تم إنهاء جلسة Pi.' : 'Pi session signed out.');
    } finally {
      setAuthBusy(false);
    }
  }, [ar, signOutAll]);

  const blocked = !sdkReady || !paymentReady || authBusy || paymentBusy || recoveryPending;

  return (
    <section className="mt-4 rounded-xl border border-violet-300/20 bg-violet-300/[0.035] p-4" aria-labelledby="testnet-payment-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="testnet-payment-heading" className="text-sm font-semibold text-white">
            {ar ? 'مختبر دفعات Pi التجريبية' : 'Pi Testnet payment lab'}
          </h3>
          <p className="mt-1 text-[11px] text-white/55">
            {ar ? 'اختبار U2A على Testnet فقط · لا توجد مدفوعات Mainnet' : 'Testnet U2A verification only · no Mainnet payments'}
          </p>
        </div>
        <span className="rounded-full border border-cyan-300/20 px-2.5 py-1 text-[10px] text-cyan-100/80">
          {sdkReady ? (ar ? 'خدمة Pi جاهزة' : 'Pi service ready') : (ar ? 'جارٍ التحميل' : 'Loading')}
        </span>
      </div>

      {identity && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2">
          <span className="text-[11px] text-emerald-100">{identity.username}</span>
          <button type="button" onClick={() => void signOut()} disabled={authBusy || paymentBusy}
            className="text-[10px] text-white/55 underline disabled:opacity-40">
            {ar ? 'تسجيل الخروج' : 'Sign out'}
          </button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {TESTNET_PLANS.map((plan) => (
          <button
            key={plan.id}
            type="button"
            onClick={() => void startPayment(plan)}
            disabled={blocked}
            className="flex items-center justify-between rounded-lg border border-violet-200/25 bg-violet-500/10 px-4 py-3 text-left text-sm text-violet-50 transition hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>{ar ? 'اختبار دفع' : 'Test payment'}</span>
            <strong>{plan.label}</strong>
          </button>
        ))}
      </div>

      {!paymentReady && (
        <p role="status" className="mt-3 text-[11px] text-amber-100/80">
          {ar
            ? 'الدفع التجريبي غير متاح حالياً. يجب أولاً اجتياز فحص إعدادات Pi Testnet ودفتر المعاملات في الخادم.'
            : 'Test payments are not available yet. The server must first pass its Pi Testnet and payment-ledger readiness checks.'}
        </p>
      )}

      {recoveryPending && (
        <p role="status" className="mt-3 text-[11px] text-amber-100/80">
          {ar ? 'استعادة دفعة سابقة قيد التنفيذ؛ الشراء الجديد محظور مؤقتاً.' : 'A previous payment is being recovered; new purchases are temporarily blocked.'}
        </p>
      )}

      {settledPayment && (
        <p className="mt-3 break-all text-[10px] text-emerald-100/75">
          {ar ? 'مرجع التسوية المتحقق منه: ' : 'Verified settlement reference: '}{settledPayment}
        </p>
      )}

      {message && <p role="status" className="mt-3 text-[11px] text-cyan-100/85">{message}</p>}

      <p className="mt-3 border-t border-white/10 pt-3 text-[10px] leading-5 text-white/45">
        {ar
          ? 'مهم: هذه دفعات Test-Pi اختبارية فقط. لا تنشئ رصيداً أو اشتراكاً أو حق وصول، ولا تُحوّل أي شيء على Mainnet.'
          : 'Important: these are Test-Pi verification transactions only. They create no credits, subscriptions, or access rights and do not transfer anything on Mainnet.'}
      </p>
    </section>
  );
}
