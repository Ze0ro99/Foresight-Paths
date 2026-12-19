# Pi Testnet Portal SSO — PFO Wallet Pilot

**Status:** Testnet-only implementation proposal. The release flag remains disabled until signing and client credentials are provisioned, the matching wallet deployment is ready, and Pi Browser acceptance is completed.

## Trust model

The Testnet Foresight host is the only Pi identity verifier. It verifies the access token against Pi Platform GET /v2/me, reads only consented data, and owns the canonical host session. PFO Wallet receives a short-lived, portal-bound identity assertion through a server-to-server exchange; it never receives a Pi access token.

Pi's Platform API documents that /me returns user information limited to the scopes consented to by the Pioneer. The wallet_address scope is therefore requested only in the explicit PFO Wallet handoff flow. References:
- https://developers.minepi.com/docs/api-reference/PlatformAPI
- https://developers.minepi.com/docs/use-native-features/PiSignIn
- https://developers.minepi.com/docs/api-reference/SdkReference

Pi user UIDs are app-specific. A Testnet portal must treat the host-issued subject as the Foresight identity namespace; it must not equate it with a UID independently returned by a separate Pi app registration.

## Flow

1. PFO Wallet creates a high-entropy state value and opens the registered Testnet host authorization page. Only the public client ID and non-secret state appear in the URL.
2. The host validates its own HttpOnly session. If the user's session has not granted wallet_address, the Pi Browser SDK requests username and wallet_address consent in the host popup.
3. The host creates a random 256-bit code, stores only its SHA-256 digest and the state digest, and binds it to the canonical session, exact client ID, exact origin, Testnet network, and a maximum 60-second expiry.
4. The code is posted to the opener with window.postMessage and the exact allowlisted wallet origin. No wildcard origin is used.
5. PFO Wallet forwards the code and state to its own backend. Its backend calls the host redemption endpoint over HTTPS using a portal-specific server credential.
6. The database atomically consumes the code exactly once, checks session activity, audience, origin, network, expiry and state, and creates a portal-local session.
7. The host returns a short-lived Ed25519-signed assertion only to the wallet backend. The wallet verifies algorithm, key ID, signature, issuer, exact audience, subject, network, scope, expiry, token ID and session ID, then sets an opaque host-only HttpOnly cookie.
8. Every wallet session read checks the host introspection endpoint. Wallet logout revokes the portal session at the host. Host global logout revokes the canonical session and all child portal sessions.

## Testnet-only configuration

The following values are required before activation.

**Host project**
- PI_PORTAL_SSO_ENABLED=true (Testnet Production only after review).
- PI_PORTAL_SSO_SIGNING_PRIVATE_KEY_PEM (sensitive; Ed25519 private key).
- PI_PORTAL_SSO_PFO_WALLET_CLIENT_SECRET (sensitive; at least 32 random characters).
- A Production PI_APP_SESSION_SECRET is currently not configured in the observed Vercel environment. Provision a distinct Testnet Production secret before activating the session issuer.

**PFO Wallet Testnet project**
- PI_PORTAL_SSO_ENABLED=true (server-side).
- NEXT_PUBLIC_PI_PORTAL_SSO_ENABLED=true (UI feature flag).
- PI_PORTAL_SSO_CLIENT_SECRET (same client credential; sensitive).
- PI_PORTAL_SSO_VERIFICATION_PUBLIC_KEY_PEM (public verification key; no private key).
- NEXT_PUBLIC_PORTAL_NETWORK=testnet and NEXT_PUBLIC_PI_SDK_SANDBOX=false.

Never copy these Testnet credentials into either Mainnet project. No secrets are committed to Git. The issuer has one fixed registration:
- Client ID: pfo-wallet-testnet
- Exact origin: https://pfo-wallet-testnet-portal.vercel.app
- Network: testnet
- Allowed scopes: username, wallet_address

## Database boundary

Three tables reside in the Testnet Supabase private schema: canonical SSO sessions, one-use handoff codes, and portal sessions. RLS is enabled, there are no policies for anon or authenticated, and the RPCs are executable only by service_role. No raw Pi access token, payment, receipt, entitlement, wallet secret, or PFO/PFOs ledger data is stored in the SSO schema.

The database migration was applied to the Development/Testnet project only. Mainnet has not been changed.

## Release gates

- CI: tests, ESLint, TypeScript and production build on both repositories.
- Negative tests: wrong origin, wrong audience, wrong issuer, invalid signature, invalid key ID, malformed wallet address, missing scope, expiry, replay and cross-network use.
- Pi Browser: sign in once on the host, open PFO Wallet without a second Pi prompt, verify the consented wallet address, disconnect the portal, sign out globally and confirm portal introspection fails.
- Outage behavior: if the host or database is unavailable, protected portal session reads fail closed with HTTP 503; no local identity fallback is allowed.
- Keep the feature flag off until real Pi Browser acceptance is complete.

## Explicit exclusions

No Mainnet issuer, Mainnet migration, payment/receipt/subscription change, entitlement, wallet signing, outgoing transfer, A2U, x402 settlement, agent execution or PFO/PFOs ledger mutation is part of this pilot.


## Session continuity, logout and abuse controls

Existing encrypted App Studio and legacy OAuth host cookies are revalidated with Pi Platform before being migrated into the central Testnet session registry. When SSO is enabled, the host upgrades legacy cookies to the unified session cookie and binds them to a server-generated session ID. A revoked session ID cannot be re-registered.

Global sign-out is fail-closed: the host must confirm canonical-session revocation, and the legacy OAuth cookie must also be cleared before the client removes its local session snapshot. A failed revocation is returned to the user as an error; the UI does not claim logout succeeded.

Handoff issuance is serialized by locking the canonical session row and is limited to five codes per minute and ten codes per ten minutes per host session. Expired, consumed and revoked records are removed in bounded batches during authenticated handoff initiation.
