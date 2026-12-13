# John's Game Board

[![CI](https://github.com/Hovhannes1/johns-game-board/actions/workflows/ci.yml/badge.svg)](https://github.com/Hovhannes1/johns-game-board/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/Hovhannes1/johns-game-board/actions/workflows/pages.yml/badge.svg)](https://github.com/Hovhannes1/johns-game-board/actions/workflows/pages.yml)

**Play live:** **[https://hovhannes1.github.io/johns-game-board/](https://hovhannes1.github.io/johns-game-board/)**

A 100% static, serverless **peer-to-peer (WebRTC)** multiplayer board & card game platform built with Next.js, TypeScript, Tailwind CSS, and [Trystero](https://github.com/dmotz/trystero) — hosted directly on **GitHub Pages** with zero backend servers, accounts, or databases.

---

## Games on the Platform

| Game | Players | Modes | Highlights | Live Link |
| --- | --- | --- | --- | --- |
| **Bazar Blot** *(Armenian Belote)* | 4 *(2v2 partnerships)* | Online P2P | Full Bazar auction (Trump, Boy / No-Trump, Kaput, Kontra & Rekontra), must-overtrump enforcement, Trick 1 combination declarations (`Terz`, `50`, `100`, `4×`) & Trick 2 card reveals, Blot-Reblot, optional `4×7` redeal & `4×8` combo-cancellation toggle, `101 / 151 / 201 / 301` target scores, expandable round-history scoreboard, and zero-scroll responsive felt table built for desktop & landscape mobile. | [Play Bazar Blot →](https://hovhannes1.github.io/johns-game-board/bazar-blot/) |
| **Splendor** | 2–7 | Online P2P & Local Hot-Seat | Full base game (2–4 players) plus automatic **Big Table** expansion pack for 5–7 players, gem drafting, card reservations, noble visits, match history, and deterministic action-log replay. | [Play Splendor →](https://hovhannes1.github.io/johns-game-board/splendor/) |

The main gallery at [`/`](https://hovhannes1.github.io/johns-game-board/) also lets players paste a 10-character room code or invite link, resume active rooms saved in their browser, and jump to external tabletop favorites.

---

## How Serverless P2P Multiplayer Works

1. **Host-Authoritative WebRTC** — The player who creates a room acts as the authoritative host directly inside their browser tab, validating every `ActionIntent` against a pure deterministic TypeScript rules engine, enforcing turn timers, and broadcasting redacted per-seat views (`viewFor(state, viewerId)`) so hidden hands and deck seeds never leak to opponents.
2. **Zero-Server Encrypted Signaling** — Peers discover one another over public Nostr relays via Trystero. Signaling payloads are encrypted with the 10-character room code stored in the URL `#hash` fragment (which is never sent in HTTP requests).
3. **Resilient Persistence & Reconnects** — Hosted rooms and match histories persist locally in **IndexedDB** (`BrowserRoomStore`), while player identities use a local `clientKey` so refreshing or re-opening an invite link seamlessly reconnects you to your seat.
4. **NAT Traversal (STUN + Optional TURN)** — Direct peer connections negotiate via public STUN servers (`stun.l.google.com:19302`, `stun.cloudflare.com:3478`) and automatically use TURN fallback when `NEXT_PUBLIC_TURN_*` repository secrets are configured.
5. **Table UX** — Shared online rooms include configurable turn timers (rendered as live countdown progress bars), disconnect auto-skip settings, spectator support, and a collapsible floating table chat.

---

## Architecture & Repository Layout

```text
├── app/                        # Next.js Static Export routes (`output: 'export'`)
│   ├── page.tsx                # Main game gallery & room-code joiner
│   ├── bazar-blot/             # /bazar-blot/{host,play,history,rules}
│   └── splendor/               # /splendor/{host,play,local,history}
├── platform/                   # Game-agnostic multiplayer & storage runtime
│   ├── crypto.ts               # Web Crypto IDs, room codes, seeds & deterministic shuffle
│   ├── games/                  # GameModule contract & central game registry
│   ├── net/                    # Trystero WebRTC, BroadcastChannel & Loopback transports
│   ├── room/                   # HostRoomManager, HostRuntime, RoomClient, IndexedDB store
│   └── ui/                     # Shared dialogs, buttons & floating dock primitives
├── components/                 # Shared online room, lobby, settings & floating chat UI
├── games/
│   ├── bazar-blot/
│   │   ├── engine/             # Pure TS rules engine (100% DOM/network-free) + unit & fuzz tests
│   │   ├── components/         # Responsive table, cards, thought bubbles, bidding & scoreboard
│   │   └── module.ts           # GameModule registration & Zod options/intent schemas
│   └── splendor/
│       ├── engine/             # Pure TS rules engine + unit & 2p–7p fuzz tests
│       ├── data/               # Base & Big Table card/noble packs
│       ├── components/         # Splendor board, gem bank, vector SVG artwork
│       └── module.ts           # GameModule registration
├── e2e/                        # Playwright multi-tab P2P (`?transport=broadcast`) & hot-seat specs
└── .agents/skills/             # `add-board-game` checklist & architecture guide for new games
```

> **Engine Purity Guarantee:** ESLint enforces strict import boundaries so `games/*/engine/**` remains 100% pure TypeScript with zero React, DOM, Node, or networking dependencies — enabling deterministic replay and thousands of fuzzed matches per CI run.

---

## Local Development

Requires **Node.js 24+**.

```bash
npm install
npm run dev        # Start local dev server at http://localhost:3000
```

### Scripts & Quality Gates

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run check` | Run Prettier check, ESLint, TypeScript (`tsc --noEmit`), and Vitest unit + fuzz suites |
| `npm test` | Run Vitest unit, multiplayer, and random-play fuzz tests (`FUZZ_GAMES=5000` in CI) |
| `npm run build` | Build the static production export into `out/` |
| `npm run preview` | Serve the static `out/` export locally (`npx serve out`) |
| `npm run test:e2e` | Run Playwright multi-player E2E tests against `out/` over `BroadcastChannel` |
| `npm run format` | Format all files with Prettier |

---

## Deployment

Every push to `main` runs the full CI matrix ([`.github/workflows/ci.yml`](.github/workflows/ci.yml) — formatting, lint, typecheck, 5,000+ fuzzed matches per game, `npm audit`, static build, and Playwright E2E) and automatically deploys the static `out/` bundle to GitHub Pages via [`.github/workflows/pages.yml`](.github/workflows/pages.yml) at:

**[https://hovhannes1.github.io/johns-game-board/](https://hovhannes1.github.io/johns-game-board/)**

### Artwork Note

`games/splendor/components/art/` and `games/bazar-blot/components/PlayingCard.tsx` use original inline SVG and CSS vector artwork by default. Local illustrated sprite sheets under `assets/*.jpg` remain git-ignored and excluded from public builds.
