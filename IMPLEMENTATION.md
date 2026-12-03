# Full-stack delivery

The frontend from Solana Aquarium Frontend V2 now uses the backend's REST endpoints for dashboard snapshots and Socket.IO for live transaction batches and slot pulses. The connection badges, feed, transaction drawer and analytics use sampled mainnet data. The existing wallet connection continues to read a public address and can highlight matching transfer legs.

Your supplied logo is used in the landing navbar, footer, dashboard navbar and browser icon. The original global stylesheet, LazyFloatPool WebGL component and canvas toy engine match the source archive byte for byte. Dashboard layout, chart styling and toy assets were retained.

Aquarium links prefetch the route. The live client loads independently of the initial dashboard render, and the WebGL wrapper defers mounting until after the dashboard can paint. The production build reports 189 kB of first-load JavaScript for the aquarium route, down from 228 kB before splitting out the data client. In one local headless Chrome run with WebGL disabled, the prefetched navigation reached the dashboard heading in about 130 ms.

## Verification

- The locked dependency install, lint, type checking, 16 backend tests, and the local production build passed.
- The API and web Linux images built with pinned dependencies. The Compose services reached healthy status during local verification.
- The API reached live readiness against public Solana mainnet. Headless Chrome verified the supplied logo, prefetched navigation, all six dashboard REST endpoints, a live Socket.IO transaction batch, the transaction drawer and its Solscan link, the wallet dialog, pause and resume, unsupported history, and navigation during a simulated REST outage. The browser reported no page errors.
- The released source requires no provider keys for a local smoke test. Authenticated Helius and Jupiter requests, a real extension wallet connection, and cloud deployment require your environment.

Copy the root `.env.example` to `.env` and supply provider keys there for Docker Compose. Use the deployment section of the README for a Render API and Vercel frontend.
