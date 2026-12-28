# Foresight Paths — Testnet / Development Environment Matrix

**Snapshot:** 2026-12-27 UTC  
**Repository:** `Ze0ro99/Foresight-Paths`  
**Main branch at snapshot:** `fdd86b435180f8a34821323cb0fa340de547e206`  
**Package version:** `1.0.2`

This document records observed configuration and deployment evidence only. It is not an assertion that real Pi Browser acceptance, payments, identity handoff, or all third-party data providers have passed.

## 1. Current Testnet release

| Item | Observed value |
|---|---|
| Registered network | Pi Testnet |
| Pi SDK mode | Direct Testnet; Sandbox is false |
| Vercel project | `foresight-paths-observatory` |
| Vercel project ID | `prj_99wBK3tnD8KlR4qpWqBdN1weyOAF` |
| Production alias | `https://foresight-paths-observatory.vercel.app` |
| Latest READY Production deployment | `dpl_BuCBah87Urbf4qVFzaXr5H39ktmD` |
| Production source | `main` / `fdd86b435180f8a34821323cb0fa340de547e206` |
| Latest deployment state | `READY`, target `production` |

The live `/api/health` endpoint returned HTTP 200 and `operational_with_restricted_features`. It reported the application as available, global signals with partial source coverage, Gemini configuration present but not live-tested, Pi identity requiring a Pi Browser session, the payment-intent ledger disabled, paid entitlements disabled, and the agent workbench in Testnet simulation-only mode.

A READY deployment and HTTP 200 health response do not prove interactive Pi Browser authentication, session handoff, or payment acceptance.

## 2. Pi network and release flags

The project-wide Production values observed through the non-decrypting Vercel environment listing and the live Pi verification gateway are:

| Variable / check | Observed value |
|---|---|
| `PI_NETWORK` | `Pi Testnet` |
| `PI_SANDBOX_MODE` | `false` |
| `NEXT_PUBLIC_PI_SANDBOX_MODE` | `false` |
| `PI_DIRECT_TESTNET_ENABLED` | `true` |
| SDK/server Sandbox match | `true` |
| Pi Testnet identity gateway | HTTP 200 |
| `PI_PAYMENTS_ENABLED` | `false` |
| `PI_PAYMENT_INTENT_LEDGER_READY` | `false` |
| Paid entitlements | Disabled |
| A2U / outgoing transfers / signing | Disabled |
| x402 | Read-only discovery only |

Branch-specific Preview overrides are separate from Production. In particular, old QA branches may contain payment flags enabled in Preview only. Do not copy those overrides into Production or treat them as authorization for a payment.

## 3. Hosting, environment variables and session boundaries

Only variable names, scopes and non-secret booleans were inspected; secret values were not decrypted or copied.

- The Testnet Vercel project targets the Dev Supabase project `mlrbbnjoczpfmbgewgrm`.
- The Mainnet Vercel project and Mainnet Supabase project remain separate; no Mainnet credentials or user data are used by this Testnet matrix.
- `PI_APP_SESSION_SECRET` has previously been observed as present in the Production target through a duplicate-variable conflict response. Exact record metadata/value were not read.
- `SUPABASE_SECRET_KEY`, legacy `SUPABASE_SERVICE_ROLE_KEY`, `PI_API_KEY` and `GEMINI_API_KEY` are sensitive server-side variables. Their values must not be placed in the repository, browser settings or logs.
- The existence of a Pi session key does not prove that login cookies, account switching, logout, revocation, or cross-origin portal handoff work in a real Pi Browser.
- Portal SSO signing/client credentials were not independently validated; do not enable the SSO pilot until issuer, audience, callback origin, nonce, replay protection, key rotation and revocation have been accepted.

## 4. Supabase Dev project

| Item | Observed value |
|---|---|
| Project ref | `mlrbbnjoczpfmbgewgrm` |
| Project health | `ACTIVE_HEALTHY` |
| Database engine | PostgreSQL 17.12 |
| Latest recorded migration | `20261227172837` — `restrict_public_catalog_and_community_rpc` |
| Edge Functions | `agent-workbench` v9, `news-refresh` v7, `hazard-refresh` v3 |
| Edge Function JWT setting | `verify_jwt=false` for these three functions; application-level custom authentication must remain intact |

### ACL hardening applied on Dev

The Testnet ACL hardening migration was applied to this Dev project only and read back after application:

- `anon` and `authenticated` retain SELECT on `public.agent_catalog_templates` and `public.agent_catalog_counts`.
- INSERT, UPDATE and DELETE are false for both client roles on those catalog tables.
- `PUBLIC` and `anon` no longer have EXECUTE on `community_is_moderator()` or `community_moderate_message(uuid,text,text)`.
- `authenticated` and `service_role` retain the intended EXECUTE privileges.
- RLS policies were not loosened, and no rows were deleted or rewritten.

Supabase security checks may still report informational RLS-enabled/no-policy findings for private server-only tables. Do not add public policies or broad grants just to silence those findings.

### Edge Function project-boundary updates

Testnet PR #70 restored the deployed hazard refresh source in Git and added strict project-host validation for the news and hazard refresh functions. After merge, the two functions were deployed to this Dev project only:

- `hazard-refresh` v3 — ACTIVE.
- `news-refresh` v7 — ACTIVE.

The news function produced POST HTTP 200 entries in the Dev Edge logs after deployment. The hazard function was deployed successfully; the sampled Edge log query did not show a corresponding hazard invocation, so a live hazard refresh invocation is not claimed as verified by this snapshot.

## 5. Testnet pull-request inventory

| PR | State | Scope | Current acceptance boundary |
|---|---|---|---|
| [#65](https://github.com/Ze0ro99/Foresight-Paths/pull/65) | Open | HttpOnly canonical Pi host session | Real Pi Browser login, reload/hydration, account switch, logout/revocation, origin mismatch and cross-user tests remain required. |
| [#66](https://github.com/Ze0ro99/Foresight-Paths/pull/66) | Open | This environment matrix | Documentation-only. Its branch is based on the current main commit. |
| [#68](https://github.com/Ze0ro99/Foresight-Paths/pull/68) | Open | Strict Testnet Supabase/payment isolation | Exact-head CI/Vercel checks passed on the previous head; real Pi Browser identity and project-isolation acceptance still required. |
| [#69](https://github.com/Ze0ro99/Foresight-Paths/pull/69) | Open | Fail-closed Testnet workbench environment guards | Exact-head CI/Vercel checks passed on the previous head; real Pi Browser workbench identity and environment acceptance still required. |
| [#70](https://github.com/Ze0ro99/Foresight-Paths/pull/70) | Merged | Edge refresh source and project-boundary validation | Merged as `fdd86b435180f8a34821323cb0fa340de547e206`; Edge Functions deployed to Dev as noted above. |
| [#67](https://github.com/Ze0ro99/Foresight-Paths/pull/67) | Merged | Public catalog and Community RPC least-privilege ACL | Merged as `1c559c67a314ade6fe5df4bb0b79b7561ebff059`; migration applied and read-back verified on Dev. |
| [#71](https://github.com/Ze0ro99/Foresight-Paths/pull/71) | Merged | Hono 4.13.28 dependency update | Merged as `2dc4d838fa9c92505390c272b869bfad854aa496`; post-merge CI passed and the later Production deployment includes this dependency. |

The remaining security/session PRs were rebased onto the latest Testnet main after the Hono, ACL and Edge-source merges. Their exact-head CI/Vercel checks must be checked after each subsequent branch update; previous green runs do not certify a newer head. Do not merge authentication/session changes on CI alone.

## 6. Supabase Edge authentication boundary

All three Dev Edge Functions report `verify_jwt=false`. This is an intentional compatibility setting for functions which implement their own authentication or API-key validation; it is not permission to trust arbitrary request bodies.

- `news-refresh` and `hazard-refresh` require a project publishable key and validate the canonical Supabase project URL before using the server-side admin credential.
- `agent-workbench` verifies the Pi access token server-side, derives the Pioneer UID from the validated Pi Platform response, and checks the Premium entitlement ledger before protected actions.
- Keep private ledger tables, wallet data, payment receipts, session secrets and entitlement records inaccessible to public/anon access.
- Never treat public D1/Horizon activity as proof of a Pioneer identity, paid subscription, entitlement or financial journal entry.

## 7. Remaining acceptance gates

1. **Pi Browser sessions:** complete login, HttpOnly cookie hydration after reload, same-user reauthentication, account switch, invalid/expired-token rejection, logout and revocation, host outage, origin mismatch, and cross-user ownership tests for PR #65.
2. **Workbench isolation:** run real Testnet Pi Browser acceptance for PRs #68 and #69; verify the exact Testnet Supabase project, fail-closed environment mismatch behavior, creator ownership, votes, and no external payment/wallet side effects.
3. **Edge refresh:** invoke `hazard-refresh` through its authenticated Testnet path and verify its source freshness/manifest result; the deployment itself is ACTIVE, but this invocation was not present in the sampled log output.
4. **SSO pilot:** validate owner-controlled Testnet-only SSO client/signing configuration and all issuer/audience/nonce/replay/revocation/origin checks before enabling it.
5. **Payments:** keep Testnet payment execution and entitlements disabled until a separate explicitly approved Test-Pi demo, verified private ledger write/read-back and refund/replay acceptance pass. Mainnet must never be used for this test.
6. **Repository governance:** the repository main branch currently reports unprotected/no Rulesets. Enable required review and status checks in GitHub repository settings; this connected workflow cannot write branch-protection settings.

## 8. Safety and network separation

- This repository is the Pi Testnet/Development application. Production `PI_NETWORK` remains `Pi Testnet`; `PI_SANDBOX_MODE=false` selects direct Testnet mode, not Mainnet.
- Supabase Dev `mlrbbnjoczpfmbgewgrm` and Mainnet Supabase `zbnhrfndkonltgvwsiev` are distinct. Never share private keys, session cookies, Pi identities, wallet state, ledger rows or entitlement data between them.
- Mainnet Cloudflare Workers/D1 and Testnet Vercel/Supabase are not interchangeable hosting/data planes.
- No Mainnet payment, A2U, wallet signing, outgoing transfer, paid x402 settlement, or PFO reward is enabled by this matrix.
- Do not commit secret values, bearer tokens, wallet seeds, service-role keys or Pi API credentials.

This is a Testnet configuration/operations snapshot. It is not a declaration that every interactive capability has passed acceptance.
