# Foresight Paths — Testnet v1.0.2 candidate

**Release channel:** Pi Testnet only  
**Application version:** 1.0.2  
**Pi JavaScript SDK API:** 2.0  
**Pi Core Protocol target:** 28  
**Testnet application:** https://foresight-paths-observatory.vercel.app  
**Repository:** https://github.com/Ze0ro99/Foresight-Paths

## Purpose

This candidate corrects the Testnet agent-workbench eligibility gate and synchronizes the deployed Supabase Edge Function source into the repository. It provides a narrowly scoped, read-only simulation mode for the isolated Testnet Supabase project.

## Testnet features in this candidate

- Testnet-only access to reviewed, credential-free demo/prototype agent templates: Cyber Threat Watch, Global Disaster Watch, News Source Verifier, and Pi Testnet Observer.
- Agent creation and read-only analysis runs saved to the Testnet workspace.
- Proposal and governance simulations; votes do not trigger transactions or external actions.
- Economy wallet and marketplace pricing/rental previews. These are previews, not payments or settlement.
- Pi Testnet Horizon ledger/fee observation remains read-only.
- Official Pi SDK API 2.0 loading remains in place. Protocol 28 is a network protocol target, not the SDK API version.

## Hard safety boundary

The Testnet simulation gate only activates when the Edge Function SUPABASE_URL host is exactly mlrbbnjoczpfmbgewgrm.supabase.co, PI_NETWORK is exactly Pi Testnet, and PI_DIRECT_TESTNET_ENABLED=true. It also requires payment, entitlement, Mainnet approval, and PFO settlement flags to remain off.

The following are not enabled by this candidate:
- Pi payment execution, transfers, payouts, subscription charges, or entitlement grants.
- PFO marketplace settlement, paid rentals, paid purchases, real reward payouts, or token conversion.
- Autonomous signing, user seed/private-key storage, or any Mainnet write.
- Deployment of an application-owned smart contract or issuance of an FPO asset.

The CI contract task compiles and tests the pinned official Pi subscription contract source. Passing compilation/tests does not prove that an application-owned contract has been deployed.

## Five Testnet acceptance checks before the stable v1.0.2 release

1. **Reachability:** application root and /api/health return HTTP 200; official Pi SDK script is served.
2. **Pi Browser identity:** a Testnet account signs in inside Pi Browser and the server verifies the Pi identity token.
3. **Agent lifecycle:** an eligible Testnet agent can be created and run; its result is saved as simulation, with zero external actions and zero submitted transactions.
4. **Economy preview:** wallet summary and marketplace/rental preview endpoints work for the Testnet identity; settlement remains disabled and no balance is fabricated.
5. **Contract/network evidence:** official Testnet contract/WASM checks pass, the intended contract address/network is verified, and no Mainnet address or signer is used.

A stable GitHub release is gated on all five checks. The first check is verified by the current Vercel HTTP diagnostic. Pi Browser identity and user-context checks still require an actual Testnet Pi Browser session.

## Network separation

- Testnet Supabase: mlrbbnjoczpfmbgewgrm
- Mainnet Supabase: separate project; not modified by this candidate.
- No Mainnet user data, entitlements, balances, wallet state, or payment records are copied to Testnet.

## Reviewer note

This is a Testnet simulation candidate, not a declaration that PFO token settlement, Pi payments, or an app-specific Soroban contract are live. It should not be presented as a production economy or autonomous contract platform until the missing on-chain and Pi Browser evidence is complete.
