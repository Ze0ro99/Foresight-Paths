# Pi Developer Portal Compliance Matrix

Audit date: 2026-12-03 (UTC)
Repository: https://github.com/Ze0ro99/Foresight-Paths
Review scope: Pi SDK authentication, Testnet U2A payments, incomplete-payment recovery, durable intent ledger, Testnet/Mainnet separation

This is an engineering-to-documentation comparison. It is not Pi Core Team approval, a Mainnet listing approval, a security certification, or evidence that a live Pi Browser transaction has passed.

## Official documentation

- Getting Started: https://developers.minepi.com/docs/build-first-app/GettingStarted
- Authentication: https://developers.minepi.com/docs/authenticate-user/Authentication
- Payments: https://developers.minepi.com/docs/accept-payment/Payments
- SDK Reference: https://developers.minepi.com/docs/api-reference/SdkReference
- Platform API: https://developers.minepi.com/docs/api-reference/PlatformAPI
- App registration: https://developers.minepi.com/docs/build-first-app/RegisterApp
- Production validation: https://developers.minepi.com/docs/build-first-app/Production

## Implementation matrix

| Pi requirement | Code location | Assessment |
|---|---|---|
| Load the official Pi SDK and initialize v2 before SDK calls | `app/layout.tsx`, `lib/pi-sdk-client.ts` | Implemented |
| Authenticate payment users with `username` and `payments` scopes | `components/PiSandboxPaymentPanel.tsx` | Implemented for the Testnet checkout surface |
| Verify the Pi access token through official Platform API `/v2/me`, then match App Studio UID | `app/api/pi/auth/route.ts`, `lib/pi-appstudio-auth.mjs` | Implemented server-side; mismatched identities are rejected |\n| Exchange access token server-side for a protected App Studio session | `app/api/pi/auth/route.ts`, `lib/pi-appstudio-auth.mjs` | Implemented; the session is encrypted in an HttpOnly cookie |
| Keep the Pi Server API key server-only | `app/api/pi/verify/route.ts` | Implemented; browser code sends only payment identifiers, plan IDs and transaction IDs |
| Enforce server-owned demo amounts and Testnet metadata | `lib/pi-payment.mjs`, `app/api/pi/verify/route.ts` | Implemented for 0.1 Pi and 1 Pi Testnet demonstration plans |
| Server-side approval, completion and authoritative read-back | `app/api/pi/verify/route.ts` | Implemented; requires Pi's completed/verified state and matching txid |
| Persist idempotent Testnet payment intents | `supabase/migrations/20261122195737_pi_testnet_payment_intent_rpcs.sql` | Implemented in the isolated Testnet database; no existing payment rows were found during the latest check |
| Recover interrupted payments before allowing a new checkout | `components/PiSandboxPaymentPanel.tsx`, `app/api/pi/verify/route.ts` | Implemented; a pending recovery blocks new payment attempts |
| Grant a paid entitlement | Not implemented | Explicitly disabled; verified demo payments do not grant credits, subscriptions or access |
| Recurring Pi subscriptions | Not implemented | Native subscription v1 is Testnet-only and is not a Mainnet subscription product |

## Release status

- The payment panel now wires the official SDK callbacks to the existing server approval/completion/recovery route.
- The panel queries server readiness before enabling either Testnet payment option.
- Testnet payment flags remain disabled until the current Preview proves that the Pi Server API key and elevated Supabase key are valid at runtime.
- No live Pi Browser payment or interrupted-payment recovery test has been claimed.
- Mainnet payment flags and Mainnet credentials are untouched.

## Owner verification still required

1. Deploy this exact Testnet branch to a Pi Browser-accessible Preview.
2. Open the Preview in Pi Browser and verify the server readiness endpoint reports Testnet payment readiness.
3. Use only Test-Pi on the registered Testnet app. Complete one 0.1 Pi demo payment, then test cancellation and incomplete-payment recovery.
4. Confirm the payment DTO from Pi, the verified txid, and the matching `private.payment_intents` row. Do not enable entitlements as part of this test.

Never paste server keys or private wallet material into chat, source control, or browser variables.

## Release boundary

Keep `PI_ENTITLEMENT_LEDGER_ENABLED=false` and `PI_MAINNET_PAYMENTS_APPROVED=false`. These demo plans grant no paid entitlement. Do not enable Mainnet payments, A2U payouts, x402 settlement, wallet signing, or automatic subscription renewals as part of this Testnet checkout work.
