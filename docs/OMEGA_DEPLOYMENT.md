# OmegaXi deployment and recovery guide

This document describes the OmegaShell-maintained candidate, not a claim of full production acceptance.

- Public entry point: https://rpcnode.ir/xi/
- Core RPC source: OmegaPi, https://rpcnode.ir/pi/ and https://api.rpcnode.ir/
- Indexed analytics: OmegaPsi, https://rpcnode.ir/psi/; address history currently only published Tron USDT ranges.
- Market reference: CoinGecko public market snapshot, independent of blockchain/network activity; timestamp and stale state shown.
- Source lineage: OpenScan MIT, retain LICENSE and attribution.

## Build and promote (immutable release)
1. Check the latest deployed ref/tag and release manifest; never rebuild a service from memory.
2. On an independent build computer, install dependencies from the lockfile with the pinned Bun toolchain. Run `bun x tsc --noEmit` and `OMEGA_XI_BASE=/xi/ OPENSCAN_COMMIT_HASH=<full commit> OPENSCAN_GITHUB_REPO=https://github.com/OmegaShell/OmegaXi-OpenScan NODE_ENV=production bun run build`.
3. Include LICENSE in dist; generate SHA-256 manifest and package the immutable dist. Record source commit, artifact SHA and toolchain version.
4. Verify artifact checksum at the destination; create a new immutable release directory. Keep the last working release. Scope web routing to /xi/ and /xi/market.json. Test configuration, then graceful reload of the Omega-owned web reverse proxy only. Never replace unrelated services.
5. Browser acceptance: language switch, shared Tron/EVM dashboard, actual transaction graph and receipt, actual Psi graph with published coverage, market source and timestamp, routes on desktop/mobile. Publish a Git ref/tag for the deployed candidate only after tests; mark known limitations. Roll back route to previous immutable release and reload if regression is found.
6. Store the source, release manifest, current pointer and deployment history in GitHub and the private OmegaLab registry. No secret values or production data in Git.

## Startup / power recovery
- Docker and user services must not assume process startup means healthy. Wait for correct mounted filesystem and network, then dependency health.
- Existing nodes and data stores belong to their existing owners; do not reset, migrate, recreate, or restart them automatically merely because application health fails.
- Order: filesystem / storage integrity, network and management access → Docker and existing upstream node readiness → Pi RPC → Psi read-only DB and published coverage → Xi read-only UI → public edge / health verification. Public edge may respond with explicit upstream-unavailable status instead of fake data.
- Market snapshot is a small, independent read-only job; use user systemd timer, 15-minute refresh, timeout and modest resource caps. Preserve last good snapshot on errors, mark age in UI. No trading, credentials or paid API.
- Keep read-only account secrets outside Git in protected local configuration and backup securely. Keep DB / chain backups separate from code/manifest backups.
- Readiness checks: verify public 200 and actual RPC/API integration; check advancing heights, timestamps, index coverage, error rates and resource limits. Never announce sync from merely running containers.
- Test power-cycle/reboot only after backups, storage health, management reachability, and explicit operational approval. For now disk errors and incomplete chain backups block safe reboot acceptance.

## Known scope
EVM transaction graphs show the actual transaction call and receipt Transfer logs, including explicitly raw token amounts when decimals are unknown; internal execution traces and full address history require separate verified data. Tron graph consumes published Psi transfers. No fabricated exchange rates, no claiming complete historical coverage or full TronScan parity.
