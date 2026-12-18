import { describe, expect, it } from 'vitest';
import { getGameModule } from '@/platform/games/registry';
import type { Envelope } from '@/platform/net/envelope';
import { MemoryHub, createLoopbackPair } from '@/platform/net/loopback';
import { RoomClient } from '@/platform/room/client';
import { HostRoomManager } from '@/platform/room/host-room';
import type { RoomEvents } from '@/platform/room/host-room';
import { HostRuntime } from '@/platform/room/host-runtime';
import type { HistoryEntry } from '@/platform/room/protocol';
import { DEFAULT_SETTINGS } from '@/platform/room/protocol';
import type { RoomStore } from '@/platform/room/store';
import { noopLogger } from '@/platform/room/store';
import type { GameView } from './engine';

class MemoryRoomStore implements RoomStore {
  private readonly rooms = new Map();
  private readonly history: HistoryEntry[] = [];
  allRooms() {
    return [...this.rooms.values()];
  }
  saveRoom(room: { id: string }) {
    this.rooms.set(room.id, structuredClone(room));
  }
  deleteRoom(id: string) {
    this.rooms.delete(id);
  }
  addHistory(entry: HistoryEntry) {
    this.history.unshift(structuredClone(entry));
  }
  listHistory(limit = 100) {
    return this.history.slice(0, limit);
  }
}

async function waitFor(pred: () => boolean, timeoutMs = 2_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!pred()) {
    if (Date.now() > deadline) throw new Error('Timed out');
    await new Promise((r) => setTimeout(r, 5));
  }
}

describe('pirate-king HostRuntime multiplayer smoke test', () => {
  it('supports simultaneous out-of-turn bidding with bid redaction and plays Hand 1 into Hand 2', async () => {
    const store = new MemoryRoomStore();
    let events: RoomEvents | null = null;
    const manager = new HostRoomManager(
      store,
      {
        roomChanged: (r) => events?.roomChanged(r),
        gameChanged: (r) => events?.gameChanged(r),
        chat: (r, m) => events?.chat(r, m),
        memberRemoved: (r, id, reason) => events?.memberRemoved(r, id, reason),
      },
      noopLogger,
    );
    const mod = getGameModule('pirate-king')!;
    expect(mod).toBeDefined();
    expect(mod.minPlayers).toBe(2);
    expect(mod.maxPlayers).toBe(6);

    const created = manager.create({
      gameId: 'pirate-king',
      name: 'Black Pearl',
      passwordHash: '',
      settings: {
        ...DEFAULT_SETTINGS,
        maxPlayers: 5,
        seatOrder: 'joined',
        firstPlayer: 'firstSeat',
      },
      hostName: 'Anne',
      hostColor: 'brass',
    });
    if (!created.ok) throw new Error(created.message);

    const hub = new MemoryHub<Envelope>();
    const loopback = createLoopbackPair<Envelope>('host-lb', 'host-ui');
    const runtime = new HostRuntime(manager, created.room, mod, {
      hostMemberId: created.member.id,
      hostClientKey: 'host-key-pk01',
      rates: {
        messages: { capacity: 1000, perSecond: 1000 },
        chat: { capacity: 100, perSecond: 100 },
      },
    });
    events = runtime.createRoomEvents();
    runtime.attachTransport(loopback.host, { isLocal: true });
    runtime.attachTransport(hub.join('host-net'), { isLocal: false });

    const views: (GameView | null)[] = [null, null, null, null];
    const hostClient = new RoomClient(
      loopback.client,
      { clientKey: 'host-key-pk01' },
      {
        onGame: (v) => {
          views[0] = v as GameView;
        },
      },
      true,
    );

    const peers = ['Bonny', 'Calico', 'Drake'].map((name, i) => {
      const idx = i + 1;
      return new RoomClient(
        hub.join(`peer-${idx}`),
        {
          clientKey: `peer-key-pk0${idx}`,
          join: { name, color: 'teal', spectator: false },
        },
        {
          onGame: (v) => {
            views[idx] = v as GameView;
          },
        },
      );
    });

    await waitFor(() => created.room.members.length === 4);
    for (const p of peers) await p.send('lobby:ready', { ready: true });
    await expect(hostClient.send('host:start', {})).resolves.toEqual({ ok: true });
    await waitFor(() => views.every((v) => v !== null && v.version === 0));

    // Hand 1 deals 1 card per player; hands are redacted
    for (let s = 0; s < 4; s++) {
      expect(views[s]!.players[s]!.hand).toHaveLength(1);
      for (let o = 0; o < 4; o++) {
        if (o !== s) expect(views[s]!.players[o]!.hand).toBeNull();
      }
    }

    const clients = [hostClient, ...peers];

    // Seat 2 bids first (out of turn!) -> host accepts, Anne sees Seat 2 hasBid=true but bid=null
    await expect(
      clients[2]!.send('game:intent', { version: 0, intent: { type: 'BID', bid: 1 } }),
    ).resolves.toEqual({ ok: true });
    await waitFor(() => views[0]!.version === 1);
    expect(views[0]!.players[2]!.hasBid).toBe(true);
    expect(views[0]!.players[2]!.bid).toBeNull();
    expect(views[2]!.players[2]!.bid).toBe(1);

    // Remaining seats bid in order 3 -> 0 -> 1
    let ver = 1;
    for (const [seat, bid] of [
      [3, 0],
      [0, 1],
      [1, 0],
    ] as const) {
      await expect(
        clients[seat]!.send('game:intent', { version: ver, intent: { type: 'BID', bid } }),
      ).resolves.toEqual({ ok: true });
      ver++;
      await waitFor(() => views.every((v) => v!.version === ver));
    }

    // All bids revealed simultaneously and playing starts at Seat 0
    expect(views[0]!.phase).toBe('playing');
    expect(views[0]!.players.map((p) => p.bid)).toEqual([1, 0, 1, 0]);

    // Play the 4 cards of Hand 1 -> automatically scores Hand 1 and deals 2 cards each in Hand 2
    for (let turn = 0; turn < 4; turn++) {
      const activeSeat = views[0]!.currentSeat;
      const card = views[activeSeat]!.legalCards[0]!;
      const intent =
        card === 'SM' ? { type: 'PLAY', card, scaryMaryAs: 'pirate' } : { type: 'PLAY', card };
      await expect(
        clients[activeSeat]!.send('game:intent', { version: ver, intent }),
      ).resolves.toEqual({ ok: true });
      ver++;
      await waitFor(() => views.every((v) => v!.version === ver));
    }

    expect(views[0]!.handNo).toBe(2);
    expect(views[0]!.phase).toBe('bidding');
    expect(views[0]!.history).toHaveLength(1);
    expect(views[0]!.players[0]!.hand).toHaveLength(2);

    await runtime.close();
  });
});
