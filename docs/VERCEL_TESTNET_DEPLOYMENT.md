# Testnet Vercel deployment

The Testnet app is deployed through the Vercel project `foresight-paths-observatory`.

- Vercel project ID: `prj_99wBK3tnD8KlR4qpWqBdN1weyOAF`
- Vercel team ID: `team_F1QAXWYDoABSfuGxahv9FQOWN`
- GitHub repository: `Ze0ro99/Foresight-Paths`

## Automated deployment

`.github/workflows/vercel-testnet-prebuilt-deploy.yml` deploys the exact commit only after the `CI` workflow succeeds on `main`. It also supports a manual `workflow_dispatch` run. The workflow verifies that `main` still points to the tested commit before deploying.

Add a Vercel personal access token with access to the project as a GitHub Actions repository secret:

`Settings → Secrets and variables → Actions → New repository secret`

Secret name: `VERCEL_TOKEN`

Do not store the token in source files, repository variables, build output, or chat. A missing token causes an explicit deployment failure; it never produces a false success.

## Release boundaries

This workflow deploys the Testnet app only. It does not change Pi payment flags, entitlement settings, Mainnet credentials, signing, transfers, or automatic subscriptions. Keep Testnet payment release flags disabled until the runtime readiness endpoint confirms the Pi Testnet Server API key and elevated private-ledger key are valid, then run a real Pi Browser Test-Pi test.
