# Solana Aquarium backend

The Next.js aquarium displays sampled, confirmed Solana mainnet activity. This workspace contains the frontend in `apps/web`, Express and Socket.IO in `apps/api`, the browser client and shared contracts in `packages`, and a Docker Compose configuration for both services.

## Run with Docker

From the directory containing `docker-compose.yml`, run:

```sh
docker compose up --build -d
docker compose ps
docker compose logs -f api
```

Open the [frontend](http://localhost:3000) and dive into the aquarium. Check [liveness](http://localhost:4000/health), [readiness](http://localhost:4000/ready), or the [transaction feed](http://localhost:4000/api/v1/transactions). The image tags are `solana-aquarium-api:local` and `solana-aquarium-web:local`. The default configuration uses public mainnet RPC and keyless Jupiter. A cold worker needs a confirmed sample and working RPC before readiness returns 200. Stop the service with `docker compose down`.

Use Docker Compose 2.24 or later for optional env files. To customize credentials, ports or sampling, copy `.env.example` to `.env` next to the Compose file. Set `HOST_PORT` to change the API host port and `WEB_PORT` to change the frontend port. If you change these, update the public API and socket URLs and the `FRONTEND_URL` origin accordingly. Compose passes public frontend settings as web build arguments. Compose fixes the container port at 4000. The multi-stage image runs compiled JavaScript as the unprivileged Node user. The Compose service has a read-only root filesystem, a temporary directory, a liveness check and a restart policy.

## Run locally

Install Node 24 LTS (24.12 or later) and pnpm 11.11.0. From the project root:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

For a production build or verification:

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm --filter @aquarium/api start
```

## Configuration

All variables have defaults. For local source development, put backend settings in the root `.env` and frontend settings in `apps/web/.env.local`. Provider secrets belong in the API environment. Generate a Helius mainnet RPC key in the Helius dashboard and set `HELIUS_API_KEY` to use that provider. Jupiter accepts a free developer key in `JUPITER_API_KEY`. The service sends it in the `x-api-key` header. [Helius plans](https://www.helius.dev/docs/billing/plans) · [Jupiter developer platform](https://developers.jup.ag/)

| Variable | Default | Meaning |
| --- | --- | --- |
| HELIUS_API_KEY | empty | Selects Helius HTTP and WebSocket endpoints |
| SOLANA_RPC_URL, SOLANA_WS_URL | derived | Mainnet provider overrides. Supply both when the WebSocket host or port differs. |
| JUPITER_API_KEY | empty | Optional key for pricing and token metadata |
| FRONTEND_URL | http://localhost:3000 | Comma-separated, exact browser origins including scheme and port, without trailing slashes |
| PORT, HOST_PORT | 4000 | Node listen port and Compose published port, respectively |
| SOLANA_CLUSTER, DATA_MODE | mainnet-beta, live | Supported network and operating mode |
| WHALE_THRESHOLD_USD | 10000 | A priced individual transfer leg must reach this value |
| SAMPLE_INTERVAL_MS | 15000 | Time between candidate polls |
| MAX_EVENTS_PER_SECOND | 10 | Outgoing transaction ceiling. The sampler selects at most two candidates per poll. |
| NETWORK_INTERVAL_MS | 60000 | Network snapshot refresh interval |
| PRICE_TTL_MS | 60000 | Quote lifetime. Metadata is cached for one hour. |
| RPC_TIMEOUT_MS | 5000 | Upstream HTTP timeout, including reading the body |
| RPC_DAILY_REQUESTS | 23000 | Maximum upstream RPC HTTP attempts per UTC day per running process |
| JUPITER_DAILY_REQUESTS | 5000 | Combined price and metadata HTTP attempt budget |
| REST_PER_MINUTE | 120 | API requests per client per minute |
| TRUST_PROXY_HOPS | 0 | Number of trusted reverse-proxy hops. Configure only with a fixed, enforced network path. |
| NODE_ENV, LOG_LEVEL | development, info | Runtime environment and Pino log level |

## Architecture and sampling

`apps/api/src/services/solana` maintains a single mainnet slot subscription, polls network statistics and enforces HTTP budgets, concurrency, timeouts and provider backoff. `services/runtime.ts` rotates between System, SPL Token, Token-2022 and Jupiter V6 program addresses. Each poll reads up to four confirmed signatures, checks slot freshness, and selects up to two signatures for detail lookup. A bounded retry queue handles delayed confirmations. Wallet/detail reads share the same upstream RPC budget. The standard slot subscription keeps incoming WebSocket traffic small. See [Solana slotSubscribe](https://solana.com/docs/rpc/websocket/slotsubscribe), [getSignaturesForAddress](https://solana.com/docs/rpc/http/getsignaturesforaddress), and [getTransaction](https://solana.com/docs/rpc/http/gettransaction).

`services/transactions` decodes parsed legacy and v0 instructions. It uses token balance indices to resolve owners and decimals. It recognizes selected Jupiter V6 route discriminators and Metaplex Bubblegum compressed NFT transfers. Unsupported program actions can produce OTHER. Swap and NFT legs are available for inspection but excluded from plain-transfer volume. Failed transactions retain their fee and carry no completed movements. For multi-leg transactions, top-level asset fields are null and each leg appears in `movements`. [Solana JSON structures](https://solana.com/docs/rpc/json-structures) · [Bubblegum transfer instruction](https://github.com/metaplex-foundation/mpl-bubblegum/blob/main/clients/js/src/generated/instructions/transfer.ts)

`services/jupiter` batches price and metadata lookups for up to 50 observed mints. Transfer amounts and balances use decimal strings and integer arithmetic. USD values are approximate and refer to the cached quote at observation. Historical detail lookups older than two minutes, first sightings without a cached quote, and unsupported assets can carry null USD. Previously emitted events keep their original valuation. [Jupiter prices](https://developers.jup.ag/docs/price) · [Jupiter token metadata](https://developers.jup.ag/docs/tokens/token-information)

`services/analytics` holds a ring of 4,096 transactions and caches aggregates for five seconds. Charts use local observation time. Network TPS comes from RPC performance samples. Estimated slot time measures slot throughput and can include skipped slots. `currentValidators` counts current vote-account records. Wallet activity counts distinct resolved sender/receiver addresses, including program-controlled accounts. Native SOL uses the wrapped SOL mint as its pricing identifier. Native SOL volume counts system transfers, while the by-mint distribution combines native and wrapped SOL equivalents.

This is a program-biased sample. Missed intervals, provider throttling and socket interruptions create gaps. Coverage includes the retained time bounds, earliest/latest event and eviction status. The 1H range shows a partial window during warm-up. 24H and 7D become available only when the entire requested span fits within retained process history. A busy worker may never accumulate a complete long range before eviction. Only populated buckets are emitted. A process restart clears all observations, caches and daily counters. Run one replica. Helius meters streamed bytes separately from RPC calls. Process budgets cannot enforce the account's billing-cycle quota across restarts, other applications or multiple workers. [Helius credit accounting](https://www.helius.dev/docs/billing/credits)

## REST reference

Every endpoint uses GET. Schemas and TypeScript types are in `packages/shared/src/index.ts`. Chain `timestamp` values are Unix seconds. Coverage, freshness and `updatedAt` values use Unix milliseconds.

| Path | Response |
| --- | --- |
| /health | Process liveness for container and host checks |
| /ready | HTTP 200 when ingestion is live and RPC metrics are available. HTTP 503 during warm-up, outage or stale ingestion. |
| /api/v1/network | TPS, non-vote TPS when available, estimated slot time, confirmed slot, cluster transaction count and local observation count |
| /api/v1/network/health | Provider state and latency, socket freshness, observed success fraction, current vote-account count |
| /api/v1/analytics/volume | Sampled successes/failures, exact native SOL volume, priced USD totals and counts of priced/unpriced legs |
| /api/v1/analytics/token-flow | Per-mint transfer counts, native amounts and shares of the priced USD total |
| /api/v1/analytics/wallets | Distinct transfer parties, incoming/outgoing leg counts and per-bucket activity |
| /api/v1/transactions | Newest-first sampled feed with `items` and `nextCursor` |
| /api/v1/transactions/:signature | Normalized read-through mainnet detail. Unavailable or filtered events return 404. |
| /api/v1/wallet/:address | Public lamport/SOL balance, balance slot and recent signature records |
| /api/v1/metrics | Client count, upstream HTTP attempts, sampling, queue, cache and memory counters |

Analytics accept `range=1H|24H|7D`. Disable a chart range when `coverage.supported` is false. Feed filters are `type`, `token` (mint), `cursor` (exclusive signature) and `limit` (1–100, default 25). Wallet pagination uses `before` and `limit`. An evicted feed cursor returns 410. Start again with the first page. Invalid inputs return 400. API limits return 429. Upstream timeouts return 504. Busy or unavailable providers usually return 503. The JSON error body contains a short `error` code.

## Frontend integration

The dashboard uses the live provider by default. It hydrates the feed through REST and processes sampled Socket.IO batches through the existing Zustand store and toy engine. Ingestion continues while visual playback is paused. The dashboard shows the retained portion of the last hour and reports when the selected longer range exceeds available history. The static landing links prefetch the aquarium route. The dashboard paints its existing layout before mounting the WebGL pool.

Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` to the backend origin, locally `http://localhost:4000`. The API uses standard JSON and Socket.IO v4. A separate frontend repository can install `socket.io-client@4` and use the following hook pattern inside an effect. The callback arguments refer to your own store actions.

```ts
import { io } from 'socket.io-client';

function subscribe(
  url: string,
  onBatch: (transactions: unknown[]) => void,
  setStatus: (state: string) => void,
) {
  const socket = io(url, {
    autoConnect: false,
    transports: ['websocket'],
    auth: { delivery: 'batch' },
  });
  socket.on('transaction:batch', onBatch);
  socket.on('connection:status', ({ state }) => setStatus(state));
  socket.on('connect_error', () => setStatus('reconnecting'));
  socket.on('disconnect', () => setStatus('disconnected'));
  socket.connect();
  return () => { socket.removeAllListeners(); socket.disconnect(); };
}
```

Within this pnpm workspace, depend on `@aquarium/client` and `@aquarium/shared` using `workspace:*`. `aquariumClient(apiUrl, wsUrl)` returns typed REST methods and an explicitly connected Socket.IO client. Hydrate the store from the REST feed at startup and after reconnects. Merge by signature when buffered socket events overlap a REST response. Feed the animation queue once per batch. Keep the socket and data store active while visual playback is paused.

| Socket event | Payload and delivery |
| --- | --- |
| transaction:batch | Array of normalized transactions. Default delivery mode. |
| transaction:new | One normalized transaction per event. Select `auth.delivery = 'single'` on connect. |
| block:new | `{kind: 'slot', slot, observedAt}` for the latest observed slot, at most once per second |
| connection:status | Ingestion state, sampled flag, last slot and last ingested transaction times |
| network:update, network-health:update | Same shapes as the corresponding REST resources |
| volume:update, token-flow:update, wallet-activity:update | 1H snapshots, broadcast every ten seconds |

Socket.IO handles reconnects. Time-sensitive feeds use volatile delivery so slow clients skip frames. The server accepts WebSocket transport and disconnects clients sending application events. It limits connection attempts, concurrent sockets per client and total sockets. Batch and single modes receive mutually exclusive transaction events.

## Deployment

On Render, create one Web Service from the backend repository, choose the Docker runtime, use the root Dockerfile and set the health check to `/health`. Set backend credentials as runtime environment variables and allow the exact deployed frontend origin via `FRONTEND_URL`. Render routes HTTP and WebSocket traffic through the same port. Use the HTTPS origin for both frontend URL variables on Vercel. Set the Vercel project root to `apps/web` and enable inclusion of source files outside the root, since the web package imports workspace libraries. Use the Next.js preset, Node.js 24 and a build command of `cd ../.. && pnpm build --filter=web...`. Add the deployed Vercel origin to Render's `FRONTEND_URL`. Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` before the web build. Free Render services can sleep after idle periods, which interrupts sampling and resets in-memory history when the process restarts. [Render Docker deployment](https://render.com/docs/docker) · [WebSockets](https://render.com/docs/websocket) · [Free service limits](https://render.com/docs/free)

## Verification

Vitest and Supertest cover decoding, precision, mint aggregation, pagination, quote batching, budget backoff, request timeouts, stale health and API validation. The transport integration test runs local HTTP and WebSocket providers, forces a reconnect and a null transaction, then checks the event and its detail via the public client. No credentials are required to run the suite.
