# Pi Portal Single Sign-On (SSO) Protocol

Status: **Host-side Testnet implementation present and gated; cross-portal rollout not enabled or accepted**  
Owner: Foresight Paths platform host  
First rollout target: isolated Testnet host + PFO Wallet Testnet portal  
Last reviewed: 2026-12-27

This document defines the security contract for a single verified Pi login that can be reused across separately deployed Foresight Paths portals. The Testnet host currently contains the Pi-authenticated start, one-time redeem, introspection, revocation and browser authorization routes, plus private Testnet-only SSO database migrations applied to the shared Dev project. This is implementation evidence, not evidence of a live cross-portal SSO deployment. The PFO Wallet consumer remains open PR #8 in `Ze0ro99/PFO-wallet`; its exact-head CI and Vercel release are still being validated. Neither the host nor wallet Vercel project currently has the required `PI_PORTAL_SSO_*` feature flag/client/signing/session variables. Keep SSO disabled until per-portal credentials are provisioned, the wallet portal is deployed, and Pi Browser popup, replay, central introspection, account-switch and logout acceptance passes.

## 1. Security objectives

1. The environment-specific Foresight platform host is the only authority that verifies Pi access tokens and establishes the canonical Pi identity.
2. A user signs in once to the platform host. Approved specialist portals may establish local, short-lived application sessions without calling `Pi.authenticate()` again.
3. Every portal session is bound to one registered portal audience, one Pi network and one centrally revocable platform session.
4. A portal is fail-closed when issuer, revocation or session state cannot be checked.
5. The browser never receives a reusable Pi access token, platform session token, service key or internal signing secret from the handoff.
6. Mainnet and Testnet are isolated security domains.

## 2. Authority and trust boundaries

### Platform host

The platform host:

- Verifies the Pi SDK access token against the official Pi Platform API `/v2/me` endpoint over HTTPS.
- Creates and owns the canonical encrypted, `Secure`, `HttpOnly` application session.
- Assigns a random internal session identifier and records its network, verified Pi UID, issue time, expiry and revocation state.
- Maintains a fixed server-side registry of approved portal IDs, exact HTTPS origins, callback paths and networks.
- Issues one-use, audience-bound handoff codes only to authenticated sessions.
- Redeems/introspects handoff codes and portal sessions, and owns global logout/revocation.

### Specialist portal

A specialist portal:

- Trusts only the configured platform issuer for its own network.
- Accepts only a handoff code delivered to its fixed registered callback.
- Redeems the code server-to-server over HTTPS.
- Creates a portal-local `Secure`, `HttpOnly`, host-only session cookie using a portal-specific secret.
- Keeps only the minimum identity claims required by that portal.
- Checks central session activity before protected actions and fails closed on issuer/revocation errors.
- Never verifies Pi tokens itself as a substitute for the platform host.

### Browser

The browser is an untrusted transport. It may navigate to a registered portal, but it cannot assert a Pi UID, username, wallet address, role, entitlement, network or portal audience.

## 3. Environment separation and portal registry

Maintain independent Testnet and Mainnet issuer deployments, Pi App registrations, secrets, session stores, callbacks and portal registries. A code or session minted in one network must never be accepted in the other.

The portal registry is server-side configuration, not a request parameter. Each entry contains:

- Immutable `portal_id`.
- Exact HTTPS origin (no wildcards, suffix matching or user-controlled redirect).
- Exact callback path.
- Permitted network.
- Enabled/disabled state and a version.
- Minimum claim set for the portal.

Reject unknown, disabled, mismatched-origin or mismatched-network portal IDs. Do not accept an arbitrary callback URL, redirect URL or audience from a browser request. Production registrations must be reviewed before activation.

## 4. Session and handoff lifecycle

### 4.1 Canonical platform session

After explicit Pi SDK consent, the platform backend verifies the access token at `/v2/me`, checks the returned UID and creates the canonical encrypted HttpOnly cookie. The platform session record uses:

- A cryptographically random session ID (at least 256 bits of entropy).
- Verified Pi UID and a separately stored display username.
- A fixed network/issuer identifier.
- Issued-at and absolute expiry timestamps.
- Revocation timestamp/reason, if revoked.
- A session version for key/contract rotation.

The raw Pi access token remains server-side only and must never be returned to a portal or included in a portal handoff. Apply a bounded absolute lifetime and revalidate with Pi according to the platform's session policy. A session with an expired or revoked state is invalid even if a browser cookie remains present.

### 4.2 Start handoff

The platform exposes a same-origin, CSRF-protected start operation such as `POST /api/portals/sso/start`.

It accepts only a registered `portal_id`, not a URL. Before issuing anything, it must:

1. Validate the current platform cookie and canonical session.
2. Confirm the central session is active and bound to the current network.
3. Resolve the requested portal from the fixed registry.
4. Check any explicit, portal-specific consent requirement.
5. Enforce same-origin and CSRF protections.

The server creates a high-entropy, cryptographically random, opaque one-use code. Store only its SHA-256 hash. Bind the record to the canonical session ID, portal ID/audience, issuer, network, registry version, creation time and expiry. The code lifetime must not exceed **60 seconds**.

### 4.3 Browser transfer

Transfer the one-use code only through a top-level HTTPS POST to the exact registered callback, using a minimal auto-submitting HTML form or an equivalently protected POST navigation.

- The code must be in the POST body, never in a URL path, query string or fragment.
- Use a strict CSP (`default-src 'none'`, narrowly scoped `form-action`, `base-uri 'none'`, `frame-ancestors 'none'`) and `Referrer-Policy: no-referrer`.
- Set `Cache-Control: no-store`; do not cache the handoff document.
- Do not load third-party scripts, analytics or assets on the handoff page.
- Redact request bodies and callback fields from proxy, application, observability and error logs.
- Never copy the code into localStorage, sessionStorage, IndexedDB, a URL or public HTML that persists after the POST.

The callback must validate the exact configured origin and expected method, enforce a small request-body limit, and immediately exchange the code. It must not render or echo the code.

### 4.4 Atomic, one-use redemption

The portal backend redeems the code through a server-to-server HTTPS request to the platform issuer. The portal ID is taken from its own trusted deployment configuration, never from the browser.

Redemption must atomically consume the code exactly once. It succeeds only when all checks pass:

- Code hash exists and is unconsumed.
- Code is unexpired.
- Issuer and network match the portal's trusted configuration.
- Audience/portal ID matches exactly.
- Bound canonical session exists, is active, unexpired and not revoked.
- Portal registry entry is still enabled and its version is acceptable.

Any mismatch returns a generic authentication failure. A second redemption, concurrent replay, expired code, disabled portal or wrong-network code is rejected. Redemption must not return the raw Pi access token.

### 4.5 Portal-local session

After successful redemption, the portal creates a random opaque local session handle and a host-only cookie with `Secure`, `HttpOnly`, `Path=/`, an appropriate `SameSite` policy, and `Cache-Control: no-store` on authentication responses.

- Use an independently managed portal secret/key; never share the platform host's cookie-encryption secret across portals.
- Do not put identity or reusable bearer tokens in the cookie payload. Prefer an opaque random handle stored server-side; if a signed/encrypted stateless envelope is used, it must still be centrally revocable.
- Cap the portal cookie lifetime at **15 minutes**, and never extend beyond the canonical platform session's absolute expiry.
- Store the portal session's canonical session ID, portal ID, network, created-at and expiry server-side.
- Do not persist Pi secrets, raw access tokens or full user profiles in portal databases.

## 5. Introspection, revocation and global logout

Every protected portal request and every sensitive action must verify that its portal-local session remains valid and that the central session is still active. A short cache may be considered only after a separate threat review; the initial implementation should use live introspection for each protected request/action.

An operation such as `POST /api/portals/sso/introspect` must authenticate the calling portal service (mTLS or a per-portal server credential stored only server-side), validate the portal identity and network, and return only the minimum subject and expiry fields.

- Platform logout revokes the canonical session centrally before clearing its cookie.
- All portal introspection calls for a revoked or expired canonical session fail immediately.
- Portal logout clears its local cookie; it does not revoke other portals unless the user selects global logout.
- Revoking a portal registration or rotating its server credential invalidates affected portal sessions.
- If the issuer, revocation store, network or introspection call is unavailable, protected access fails closed. Do not silently fall back to client identity or portal-local Pi authentication.

## 6. Minimum claims and privacy

The baseline handoff response may contain only:

- `sub`: verified Pi UID.
- `iss`: exact environment issuer.
- `aud`: exact registered portal ID.
- `network`: `testnet` or `mainnet`.
- `sid`: opaque canonical session reference.
- `iat`, `exp`: bounded timestamps.
- `jti`: unique one-use handoff identifier.
- `portal_registry_version`.

Username and wallet address are not identity proof. Add them only when a portal has a documented need and the user has consented. The wallet portal must request `wallet_address` scope only when its explicit wallet feature is opened; ordinary portal sign-in must not silently broaden Pi scopes. The `payments` scope must remain exclusive to an explicit checkout action and must never be part of shared login.

Do not transfer Premium status, paid entitlements, balances, receipts or permissions as unverified claims. Protected features must request an authenticated, user-scoped entitlement decision from the platform at the point of use.

## 7. Required negative and integration tests

No portal may be promoted until automated tests cover all of the following:

1. Valid single sign-in and successful navigation to each enabled portal without another Pi authentication prompt.
2. Unregistered portal ID, disabled portal and origin/callback mismatch.
3. Missing or invalid platform session, invalid Pi token and mismatched Pi UID.
4. Expired handoff code, unknown code and repeated redemption.
5. Concurrent redemption attempts (exactly one succeeds).
6. Wrong issuer, wrong audience, wrong network and stale portal-registry version.
7. Revoked/expired canonical session and global logout propagation.
8. Invalid portal service credential and attempted portal-to-portal impersonation.
9. Handoff issuer or revocation-store unavailable (protected action is denied).
10. Client-supplied UID, username, wallet address, roles or entitlements ignored.
11. No token/code in URL, browser storage, logs, analytics, referrer or rendered page source after callback.
12. Cookie flags, CSRF protection, CSP, request size limits and rate limits.
13. Testnet issuer/code/session rejected by Mainnet and vice versa.
14. Pi Browser device acceptance for navigation, expiry, local logout and global logout.

## 8. Rollout gates

### Stage A — contract and review

- Review this document with the platform and portal owners.
- Confirm exact Testnet and Mainnet origins and registered Pi App identities.
- Select the authoritative session/revocation store and retention policy.
- Confirm the issuer-to-portal service authentication mechanism.
- Produce a threat model and data-flow diagram before implementation.

### Stage B — isolated Testnet pilot

- Implement the issuer, one-use handoff and introspection in Testnet only.
- Pilot with the Testnet PFO Wallet portal using a separate Testnet portal registration and secrets.
- Keep the direct Pi SDK authentication path available only as a temporary, explicitly labelled fallback during the controlled pilot; remove it only after acceptance tests pass.
- Add automated tests and inspect logs to prove no credential leakage.
- Complete Pi Browser device acceptance and rollback rehearsal.
- Keep all production routes and Mainnet secrets untouched.

### Stage C — Mainnet promotion

- Open per-repository pull requests with the exact portal audience/origin and CI evidence.
- Review security, privacy, accessibility, CSP and cookie behavior independently.
- Promote only after the Testnet acceptance matrix passes and the owner explicitly approves the rollout.
- Do not deploy Mainnet issuer changes or change portal login behavior as part of a docs-only change.

## 9. Explicit financial and operational non-goals

This protocol must not change or bypass:

- Pi payment creation, approval, completion, verification or reconciliation.
- Existing receipts, payment IDs, idempotency records or payment history.
- The existing Premium subscription price of **0.0001 Pi for 30 days**, its renewal semantics, or active entitlements.
- Payment fees, destinations, wallet balances, Pi ledger entries or settlement.
- Internal PFO/PFOs points, PFO accounting units, marketplace pricing, reward approvals or economic ledgers.
- Pi wallet signing, A2U, transfers, custody, x402 settlement, agent execution or payouts.

Identity handoff is not a payment authorization mechanism. No SSO claim may independently grant a paid feature or alter accounting.

## 10. Current implementation gap (verified 2026-12-17)

The current Testnet and Mainnet Pi session cookies are encrypted and HttpOnly, but the inspected session payloads do not include a central revocation/session registry reference. The Testnet `/api/pi/session` endpoint currently reads the local cookie; it does not establish cross-portal introspection or global revocation. The standalone PFO Wallet currently authenticates directly with the Pi SDK.

Therefore, **single sign-on across independent portals is not complete**. Implementing a portal cookie alone would create misleading partial SSO and would not satisfy global logout. The next engineering phase must implement and test the central session registry/revocation contract in isolated Testnet before any portal integration.

This document itself adds no runtime behavior, database migration, secret, environment variable or deployment.
