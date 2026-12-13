# Foresight Paths — Pi Testnet v1.0.1

**Release channel:** Pi Testnet  
**Application version:** 1.0.1  
**Pi JavaScript SDK API:** 2.0  
**Pi Core Protocol:** 28 (network protocol; not the SDK API version)  
**Primary app URL:** https://foresight-paths-observatory.vercel.app  
**Repository:** https://github.com/Ze0ro99/Foresight-Paths

## Release overview

This is the first versioned Testnet release candidate of the Foresight Paths Observatory application. It packages the current research workspace, Pi Testnet read-only telemetry, official Pi SDK loading, verified Pi identity integration paths, and the isolated Testnet development infrastructure.

## Included

- Arabic-first research workspace for source-attributed event mapping, competing-hypothesis analysis, and scenario exploration.
- Public-source intelligence and hazard views, including GDELT, USGS, and NASA EONET integrations. Coverage is partial and source freshness/availability must be shown honestly.
- Pi JavaScript SDK loaded from the official `https://sdk.minepi.com/pi-sdk.js` origin and initialized with SDK API version `2.0`.
- Pi Testnet Horizon fee and ledger telemetry. These endpoints are read-only and do not sign or submit blockchain transactions.
- Server-side Pi identity verification and isolated Testnet Supabase data access.
- Testnet-only CI coverage for the pinned official `PiNetwork/SmartContracts` subscription contract source, including WASM compilation and upstream tests.
- Internal PFO/PFOs economy calculators and read-only wallet/marketplace previews only; no blockchain token issuance workflow.

## Explicitly not enabled or not claimed

- No Mainnet transaction, wallet rotation, user-balance migration, or Mainnet database write is part of this release.
- No Pi Network approval, certification, PiOS listing, or hackathon acceptance is implied.
- The application does not claim that a Testnet subscription contract or FPO asset has been deployed by this release. CI compilation/tests are not an on-chain deployment.
- Pi Testnet payments and paid entitlements remain gated until an authenticated Pi Browser end-to-end Testnet transaction, server approval/completion, blockchain read-back, incomplete-payment recovery, and durable entitlement reconciliation have been verified.
- No user-custody wallet, seed/private-key storage, A2U payout, withdrawal, or autonomous transaction signing is enabled.
- PFO/PFOs are internal application accounting units only. No separate blockchain asset, token mint, conversion, bridge, or guaranteed future value is part of this app.
- Agent templates and research analyses are prototypes/research aids, not autonomous agents, verified threat intelligence, emergency alerts, or calibrated predictions.

## Developer Portal configuration

Register/select the separate **Pi Testnet** app in the Pi Developer Portal and use the verified public HTTPS origin:

```
https://foresight-paths-observatory.vercel.app
```

The app loads the official Pi SDK and calls:

```ts
await window.Pi.init({ version: '2.0' });
```

Do not enter `28` as the SDK version. Protocol 28 is a Core Protocol version; `2.0` is the SDK API version.

Use only the API key generated for this Testnet app in the server-side Vercel variable `PI_API_KEY`. Never expose it through a `NEXT_PUBLIC_` variable. Keep the Testnet Supabase project isolated from Mainnet and PiRC.

## Validation evidence

The release is gated by the repository CI workflow. CI must pass:
- ESLint
- Node unit tests
- TypeScript type checking
- Supabase Edge Function Deno checks
- Next.js production build
- Pinned official Pi subscription contract WASM build and upstream contract tests

The Vercel Testnet project is `foresight-paths-observatory`. The primary URL must return HTTP 200 and serve the Pi SDK script before submission. The release automation also verifies that the CI-tested commit is still the current `main` commit before publishing a release.

## Reviewer-facing statement

Foresight Paths v1.0.1 is a Pi Testnet application release for review and testing. It demonstrates the application UI, source-attributed research workflows, and read-only Pi Testnet network telemetry. Payment settlement, entitlements, internal PFO/PFOs settlement, blockchain token issuance, contract deployment, and Mainnet operations remain separately gated and are not represented as complete.
