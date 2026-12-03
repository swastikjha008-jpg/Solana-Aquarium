
<div align="center">

# 🌊 SOLANA AQUARIUM

### Watch Solana make waves.

An interactive visualization of the Solana blockchain.

**Every transaction leaves a ripple.**

[![Explore Aquarium](https://img.shields.io/badge/EXPLORE_THE_AQUARIUM-2E7CC0?style=for-the-badge&logo=solana&logoColor=white)](https://solana-aquarium.vercel.app)
![Mainnet](https://img.shields.io/badge/SOLANA-MAINNET-123A6B?style=for-the-badge&logo=solana&logoColor=7FC6E6)
[![Docker Hub](https://img.shields.io/badge/DOCKER_HUB-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://hub.docker.com/u/swastik7)

[Overview](#overview) •
[Screenshots](#screenshots) •
[Tech Stack](#tech-stack) •
[Getting Started](#getting-started) •
[Docker](#docker-installation)

</div>

---

<div align="center">
  <img src="./01-landing.png" width="100%" alt="Solana Aquarium Landing Page"/>
</div>

## Overview

**Solana Aquarium** brings blockchain activity to life.

Instead of navigating endless transaction tables,
explore Solana through an interactive swimming pool
where real on-chain transactions become floating
beach balls, rubber ducks and inflatable toys.

Powered by Solana RPC, Helius, Jupiter and a
real-time WebSocket pipeline, the aquarium combines
blockchain analytics with an immersive aquatic
experience.

Built with WebGL2 water physics, liquid-glass
interfaces and bold editorial typography.

## Features

| Feature | Description |
| :--- | :--- |
| 🌊 Interactive Aquarium | GPU-powered water simulation and animated pool toys |
| ⚡ Live Transactions | Sampled Solana mainnet transactions streamed in real time |
| 🛟 Transaction Toys | Floating objects representing transaction types and sizes |
| 📊 Network Analytics | TPS, slot updates and observed transaction activity |
| 🪙 Token Flow | Token distribution and transaction volume |
| 💙 Network Health | RPC latency, connectivity and success metrics |
| 👛 Wallet Activity | Optional wallet connection and public address activity |
| 🔍 Transaction Explorer | Inspect transaction details and explore them on Solscan |
| 🎛️ Pool Controls | Playback, filters and rendering quality controls |
| 🐳 Docker Support | Prebuilt frontend and backend images available on Docker Hub |

---

## Screenshots

### The Aquarium

<div align="center">
  <a href="./02-live-aquarium.png">
    <img src="./02-live-aquarium.png" width="100%" alt="Live Aquarium"/>
  </a>
  <sub>Solana blockchain activity brought to life.</sub>
</div>

### Explore & Interact

<table>
  <tr>
    <td width="50%" align="center">
      <a href="./03-connect-wallet.png">
        <img src="./03-connect-wallet.png" width="100%" alt="Connect Wallet"/>
      </a>
      <br/>
      <b>Connect Wallet</b>
    </td>
    <td width="50%" align="center">
      <a href="./04-pool-controls.png">
        <img src="./04-pool-controls.png" width="100%" alt="Pool Controls"/>
      </a>
      <br/>
      <b>Pool Controls</b>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="./05-network-and-recent-transactions.png">
        <img src="./05-network-and-recent-transactions.png" width="100%" alt="Network and Transactions"/>
      </a>
      <br/>
      <b>Network & Recent Transactions</b>
    </td>
    <td width="50%" align="center">
      <a href="./06-transaction-details.png">
        <img src="./06-transaction-details.png" width="100%" alt="Transaction Details"/>
      </a>
      <br/>
      <b>Transaction Details</b>
    </td>
  </tr>
</table>

### Beneath the Surface

<div align="center">
  <a href="./07-volume-token-flow-and-rpc.png">
    <img src="./07-volume-token-flow-and-rpc.png" width="100%" alt="Transaction Analytics"/>
  </a>
  <sub>Transaction volume, token flow and RPC health.</sub>
</div>

<br/>

<div align="center">
  <a href="./08-wallet-activity-and-toy-legend.png">
    <img src="./08-wallet-activity-and-toy-legend.png" width="100%" alt="Wallet Activity"/>
  </a>
  <sub>Wallet activity and the aquarium's visual language.</sub>
</div>

---

## Tech Stack

<div align="center">

### Frontend & Visualization

![Next.js](https://img.shields.io/badge/Next.js-123A6B?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-2E7CC0?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-235D96?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-7FC6E6?style=for-the-badge&logo=tailwindcss&logoColor=123A6B)
![WebGL2](https://img.shields.io/badge/WebGL2-123A6B?style=for-the-badge&logo=webgl&logoColor=white)
![Canvas 2D](https://img.shields.io/badge/Canvas_2D-2E7CC0?style=for-the-badge&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-7FC6E6?style=for-the-badge&logoColor=123A6B)
![Recharts](https://img.shields.io/badge/Recharts-235D96?style=for-the-badge&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-123A6B?style=for-the-badge&logoColor=white)

### Backend & Blockchain

![Node.js](https://img.shields.io/badge/Node.js-123A6B?style=for-the-badge&logo=nodedotjs&logoColor=7FC6E6)
![Express.js](https://img.shields.io/badge/Express.js-235D96?style=for-the-badge&logo=express&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-2E7CC0?style=for-the-badge&logo=socketdotio&logoColor=white)
![Solana](https://img.shields.io/badge/Solana_RPC-123A6B?style=for-the-badge&logo=solana&logoColor=7FC6E6)
![Helius](https://img.shields.io/badge/Helius_RPC-7FC6E6?style=for-the-badge&logoColor=123A6B)
![Jupiter](https://img.shields.io/badge/Jupiter_API-2E7CC0?style=for-the-badge&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-235D96?style=for-the-badge&logo=zod&logoColor=white)

### Infrastructure & Deployment

![Turborepo](https://img.shields.io/badge/Turborepo-123A6B?style=for-the-badge&logo=turborepo&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-7FC6E6?style=for-the-badge&logo=pnpm&logoColor=123A6B)
![Docker](https://img.shields.io/badge/Docker-2E7CC0?style=for-the-badge&logo=docker&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-123A6B?style=for-the-badge&logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Render-235D96?style=for-the-badge&logo=render&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-7FC6E6?style=for-the-badge&logo=vitest&logoColor=123A6B)

</div>

---

## Getting Started

### Prerequisites

- Node.js 24 LTS (24.12 or newer within 24.x)
- pnpm 11.11.0
- Docker (optional)
- Helius API key (optional)
- Jupiter API key (optional)

### Installation

```bash
git clone https://github.com/swastikjha008-jpg/Solana-Aquarium.git

cd Solana-Aquarium

pnpm install --frozen-lockfile
```

### Environment Variables

Copy the provided `.env.example` to `.env`
in the root directory.

```env
HELIUS_API_KEY=
JUPITER_API_KEY=
PORT=4000
FRONTEND_URL=http://localhost:3000
SOLANA_CLUSTER=mainnet-beta
DATA_MODE=live
```

Create `apps/web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_WS_URL=http://localhost:4000
```

API credentials can be obtained from:

- [Helius Dashboard](https://dashboard.helius.dev/)
- [Jupiter Developer Platform](https://developers.jup.ag/)

Keep all provider API keys on the backend.

### Start the Application

```bash
pnpm dev
```

| Service | URL |
| :--- | :--- |
| Frontend | http://localhost:3000 |
| Backend | http://localhost:4000 |
| Health Check | http://localhost:4000/health |

---

## Docker Installation

<div align="center">

<img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/docker/docker-original.svg" width="110" alt="Docker Logo"/>

### Pull. Run. Dive in.

**Solana Aquarium is available on Docker Hub.**

Run the entire application using prebuilt containers,
without installing Node.js, pnpm or building from source.

[![Frontend Image](https://img.shields.io/badge/Docker_Hub-Frontend-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://hub.docker.com/r/swastik7/solana-aquarium-web)
[![Backend Image](https://img.shields.io/badge/Docker_Hub-Backend-123A6B?style=for-the-badge&logo=docker&logoColor=white)](https://hub.docker.com/r/swastik7/solana-aquarium-api)

![Frontend Pulls](https://img.shields.io/docker/pulls/swastik7/solana-aquarium-web?style=flat-square&logo=docker&label=Frontend%20Pulls&color=2496ED)
![Backend Pulls](https://img.shields.io/docker/pulls/swastik7/solana-aquarium-api?style=flat-square&logo=docker&label=Backend%20Pulls&color=123A6B)

</div>

### Docker Images

| Image | Port | Description |
| :--- | :---: | :--- |
| [solana-aquarium-web](https://hub.docker.com/r/swastik7/solana-aquarium-web) | `3000` | Next.js frontend and WebGL2 aquarium |
| [solana-aquarium-api](https://hub.docker.com/r/swastik7/solana-aquarium-api) | `4000` | Express API, Solana RPC and WebSocket server |

### 01 — Prerequisites

Install [Docker](https://docs.docker.com/get-docker/) and
ensure the Docker engine is running.

```bash
docker --version
```

### 02 — Pull the Images

```bash
docker pull swastik7/solana-aquarium-api:latest
docker pull swastik7/solana-aquarium-web:latest
```

### 03 — Configure the Environment

Create a `.env` file in your working directory:

```env
HELIUS_API_KEY=
JUPITER_API_KEY=
SOLANA_CLUSTER=mainnet-beta
DATA_MODE=live
FRONTEND_URL=http://localhost:3000
```

Helius and Jupiter API keys are optional,
but recommended for reliable live blockchain data.

### 04 — Start the Backend

```bash
docker run -d --name aquarium-api --restart unless-stopped -p 4000:4000 --env-file .env swastik7/solana-aquarium-api:latest
```

### 05 — Start the Frontend

```bash
docker run -d --name aquarium-web --restart unless-stopped -p 3000:3000 swastik7/solana-aquarium-web:latest
```

### 06 — Explore the Aquarium

<div align="center">

[![Open Aquarium](https://img.shields.io/badge/OPEN_LOCAL_AQUARIUM-2E7CC0?style=for-the-badge&logo=solana&logoColor=white)](http://localhost:3000/aquarium)

</div>

| Service | URL |
| :--- | :--- |
| 🌊 Aquarium | http://localhost:3000/aquarium |
| ⚡ Backend | http://localhost:4000 |
| 💙 Health Check | http://localhost:4000/health |
| 🟢 Readiness | http://localhost:4000/ready |

> [!NOTE]
> The prebuilt installation assumes that both images
> use the `latest` tag and that the frontend was built
> with `http://localhost:4000` as its API and WebSocket URL.
> Next.js public environment variables are configured
> at build time. For custom endpoints, use the
> Docker Compose build method below.

> [!IMPORTANT]
> Keep Helius and Jupiter API credentials on the backend.
> Never expose private API keys through frontend
> environment variables.

### Container Management

| Action | Command |
| :--- | :--- |
| List running containers | `docker ps` |
| View backend logs | `docker logs -f aquarium-api` |
| View frontend logs | `docker logs -f aquarium-web` |
| Stop services | `docker stop aquarium-web aquarium-api` |
| Start services | `docker start aquarium-api aquarium-web` |
| Restart services | `docker restart aquarium-api aquarium-web` |
| Remove containers | `docker rm -f aquarium-web aquarium-api` |

---

### Alternative — Docker Compose

Build and orchestrate both services directly from
the source repository.

```bash
git clone https://github.com/swastikjha008-jpg/Solana-Aquarium.git

cd Solana-Aquarium
```

Copy `.env.example` to `.env` and configure
your environment variables.

Build and start both services:

```bash
docker compose up --build -d
```

Check container status:

```bash
docker compose ps
```

View live logs:

```bash
docker compose logs -f
```

Stop the application:

```bash
docker compose down
```

<div align="center">

**No external database. No complicated infrastructure.**

Just Docker, Solana and an aquarium full of transactions.

</div>

---

## Project Structure

```text
Solana-Aquarium/
├── apps/
│   ├── web/          # Next.js frontend
│   └── api/          # Express + Socket.IO
│
├── packages/
│   ├── client/       # Typed API client
│   └── shared/       # Shared schemas and types
│
├── Dockerfile
├── Dockerfile.web
├── docker-compose.yml
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
└── turbo.json
```

## Development

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

---

## Deployment

<div align="center">

[![Frontend](https://img.shields.io/badge/Frontend-Vercel-123A6B?style=for-the-badge&logo=vercel)](https://solana-aquarium.vercel.app)
[![Backend](https://img.shields.io/badge/Backend-Render-2E7CC0?style=for-the-badge&logo=render)](https://solana-aquarium.onrender.com/health)
[![Containers](https://img.shields.io/badge/Containers-Docker_Hub-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://hub.docker.com/u/swastik7)

</div>

| Infrastructure | Platform | Responsibility |
| :--- | :--- | :--- |
| Frontend | Vercel | Next.js application hosting |
| Backend | Render | Persistent API and WebSocket service |
| Container Registry | Docker Hub | Distribution of prebuilt images |
| Blockchain Data | Helius / Solana RPC | Sampled mainnet activity |
| Token Data | Jupiter | Token metadata and pricing |

The frontend is designed for Vercel, while the
Dockerized backend runs as a persistent Node.js
service on Render.

Both services are also distributed as standalone
Docker images for local deployment and self-hosting.

No external database is required.

For detailed API documentation, configuration
and deployment instructions, refer to the
[Technical Reference](https://github.com/swastikjha008-jpg/Solana-Aquarium/blob/389f1f36230ef610b03bf48832cc70fe42802483/README.md).

---

## A Note on Data

Solana Aquarium displays sampled blockchain activity
rather than every transaction on the network.

Analytics are maintained in bounded in-memory storage
and reset when the backend restarts.

The application is read-only. Connecting a wallet
is entirely optional.

---

<div align="center">

### Every transaction makes waves. 🌊

Built with curiosity, creativity and Solana.

**Created by [Swastik Jha](https://github.com/swastikjha008-jpg)**

[![GitHub](https://img.shields.io/badge/GitHub-123A6B?style=for-the-badge&logo=github&logoColor=white)](https://github.com/swastikjha008-jpg)
[![Docker Hub](https://img.shields.io/badge/Docker_Hub-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://hub.docker.com/u/swastik7)
[![Explore Aquarium](https://img.shields.io/badge/Dive_Into_The_Pool-2E7CC0?style=for-the-badge&logo=solana&logoColor=white)](https://solana-aquarium.vercel.app)

**If you enjoyed exploring this project, consider leaving a ⭐**

</div>
