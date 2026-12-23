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
import { legalPlaySets } from './engine';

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

describe('aramazd HostRuntime multiplayer smoke test', () => {
  it('validates gameLength lobby options, redacts hands, and plays a Super short match to completion', async () => {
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
    const mod = getGameModule('aramazd')!;
    expect(mod).toBeDefined();
    expect(mod.minPlayers).toBe(2);
    expect(mod.maxPlayers).toBe(6);

    // Reject unknown gameLength option
    const bad = manager.create({
      gameId: 'aramazd',
      name: 'Mount Ararat',
      passwordHash: '',
      settings: {
        ...DEFAULT_SETTINGS,
        gameOptions: { gameLength: 'endless' },
      },
      hostName: 'Ani',
      hostColor: 'brass',
    });
    expect(bad.ok).toBe(false);

    const created = manager.create({
      gameId: 'aramazd',
      name: 'Mount Ararat',
      passwordHash: '',
      settings: {
        ...DEFAULT_SETTINGS,
        maxPlayers: 4,
        seatOrder: 'joined',
        firstPlayer: 'firstSeat',
        gameOptions: { gameLength: 'super-short' },
      },
      hostName: 'Ani',
      hostColor: 'brass',
    });
    if (!created.ok) throw new Error(created.message);

    const hub = new MemoryHub<Envelope>();
    const loopback = createLoopbackPair<Envelope>('host-lb', 'host-ui');
    const runtime = new HostRuntime(manager, created.room, mod, {
      hostMemberId: created.member.id,
      hostClientKey: 'host-key-ar01',
      rates: {
        messages: { capacity: 1000, perSecond: 1000 },
        chat: { capacity: 100, perSecond: 100 },
      },
    });
    events = runtime.createRoomEvents();
    runtime.attachTransport(loopback.host, { isLocal: true });
    runtime.attachTransport(hub.join('host-net'), { isLocal: false });

    const views: (GameView | null)[] = [null, null, null];
    const hostClient = new RoomClient(
      loopback.client,
      { clientKey: 'host-key-ar01' },
      {
        onGame: (v) => {
          views[0] = v as GameView;
        },
      },
      true,
    );

    const peers = ['Tigran', 'Nare'].map((name, i) => {
      const idx = i + 1;
      return new RoomClient(
        hub.join(`peer-${idx}`),
        {
          clientKey: `peer-key-ar0${idx}`,
          join: { name, color: 'teal', spectator: false },
        },
        {
          onGame: (v) => {
            views[idx] = v as GameView;
          },
        },
      );
    });

    await waitFor(() => created.room.members.length === 3);
    for (const p of peers) await p.send('lobby:ready', { ready: true });
    await expect(hostClient.send('host:start', {})).resolves.toEqual({ ok: true });
    await waitFor(() => views.every((v) => v !== null && v.version === 0));

    // Verify 9 cards each and strict redaction across seats
    for (let s = 0; s < 3; s++) {
      expect(views[s]!.gameLength).toBe('super-short');
      expect(views[s]!.players[s]!.hand).toHaveLength(9);
      for (let o = 0; o < 3; o++) {
        if (o !== s) expect(views[s]!.players[o]!.hand).toBeNull();
      }
    }

    const clients = [hostClient, ...peers];
    let ver = 0;
    while (views[0]!.status === 'playing') {
      const seat = views[0]!.currentSeat;
      const myView = views[seat]!;
      const hand = myView.players[seat]!.hand!;
      const sets = legalPlaySets(hand, myView.middle);
      const shrinkSets = sets.filter((s) => myView.middle.length === 0 || s.length > 1);
      const chosen = shrinkSets.sort((a, b) => b.length - a.length)[0];

      const intent =
        chosen === undefined
          ? { type: 'PASS' as const }
          : myView.middle.length >= 2 && chosen.length < hand.length
            ? { type: 'PLAY' as const, cards: chosen, pickup: myView.middle[0]! }
            : { type: 'PLAY' as const, cards: chosen };

      await expect(clients[seat]!.send('game:intent', { version: ver, intent })).resolves.toEqual({
        ok: true,
      });
      ver++;
      await waitFor(() => views.every((v) => v!.version === ver));
    }

    expect(views[0]!.status).toBe('finished');
    expect(views[0]!.history).toHaveLength(1);
    const history = store.listHistory();
    expect(history).toHaveLength(1);
    expect(history[0]!.gameId).toBe('aramazd');

    await runtime.close();
  });
});
