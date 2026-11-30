import { getRelaySockets, joinRoom } from 'trystero';
import type { DataPayload, MessageAction, Room } from 'trystero';
import { newId } from '@/platform/crypto';
import { buildRtcConfig } from './ice';
import type {
  IcePathKind,
  PeerId,
  Transport,
  TransportDiagnostics,
  TransportStatus,
} from './transport';

const APP_ID = 'johns-game-board-v1';
const ICE_POLL_MS = 2_000;

/**
 * Serverless WebRTC transport backed by Trystero (Nostr relays by default).
 * The room code acts as both the room identifier and the signaling encryption key.
 */
export class TrysteroTransport<M = unknown> implements Transport<M> {
  readonly selfId: PeerId = newId('rtc');
  private readonly room: Room;
  private readonly action: MessageAction<DataPayload>;
  private readonly msgCbs = new Set<(from: PeerId, data: M) => void>();
  private readonly joinCbs = new Set<(peer: PeerId) => void>();
  private readonly leaveCbs = new Set<(peer: PeerId) => void>();
  private readonly statusCbs = new Set<
    (status: TransportStatus, path?: IcePathKind, diagnostics?: TransportDiagnostics) => void
  >();
  private readonly watchedPcs = new WeakSet<RTCPeerConnection>();
  private readonly icePollTimer: ReturnType<typeof setInterval> | null = null;
  private closed = false;
  private peersSeen = 0;
  private iceFailed = false;

  constructor(gameId: string, roomCode: string, opts: { isHost: boolean; includeTurn?: boolean }) {
    const topic = `${gameId}:${roomCode.toUpperCase()}`;
    this.room = joinRoom(
      {
        appId: APP_ID,
        password: roomCode.toUpperCase(),
        rtcConfig: buildRtcConfig(opts.includeTurn ?? true),
      },
      topic,
    );

    this.action = this.room.makeAction<DataPayload>('m');
    this.action.onMessage((data, ctx) => {
      if (this.closed) return;
      for (const cb of this.msgCbs) cb(ctx.peerId, data as M);
    });

    this.room.onPeerJoin(({ peerId }) => {
      if (this.closed) return;
      this.peersSeen += 1;
      for (const cb of this.joinCbs) cb(peerId);
      void this.inspectIcePath(peerId);
    });

    this.room.onPeerLeave(({ peerId }) => {
      if (this.closed) return;
      for (const cb of this.leaveCbs) cb(peerId);
    });

    if (!opts.isHost) {
      // Poll pending RTCPeerConnections so ICE failures are caught even if
      // the data channel never opens (onPeerJoin never fires).
      this.icePollTimer = setInterval(() => this.pollPeers(), ICE_POLL_MS);
    }

    queueMicrotask(() => {
      if (!this.closed) this.emitStatus(opts.isHost ? 'connected' : 'searching');
    });
  }

  private diagnostics(): TransportDiagnostics {
    let relaysOpen = 0;
    try {
      for (const ws of Object.values(getRelaySockets())) {
        if (ws.readyState === WebSocket.OPEN) relaysOpen += 1;
      }
    } catch {
      // Ignore if relay sockets are unavailable.
    }
    return {
      peersSeen: this.peersSeen,
      iceFailed: this.iceFailed,
      relaysOpen,
    };
  }

  private emitStatus(status: TransportStatus, path?: IcePathKind): void {
    const diag = this.diagnostics();
    for (const cb of this.statusCbs) cb(status, path, diag);
  }

  private pollPeers(): void {
    if (this.closed) return;
    try {
      for (const info of Object.values(this.room.getPeers())) {
        const pc = info.connection;
        if (!pc) continue;
        this.watchPeerConnection(pc);
      }
    } catch {
      // Ignore.
    }
  }

  private watchPeerConnection(pc: RTCPeerConnection): void {
    if (this.watchedPcs.has(pc)) return;
    this.watchedPcs.add(pc);
    const check = () => {
      if (this.closed) return;
      if (pc.iceConnectionState === 'failed' || pc.connectionState === 'failed') {
        this.iceFailed = true;
        this.emitStatus('failed-nat');
      }
    };
    pc.addEventListener('iceconnectionstatechange', check);
    pc.addEventListener('connectionstatechange', check);
    check();
  }

  private async inspectIcePath(peerId: PeerId): Promise<void> {
    try {
      const pc = this.room.getPeers()[peerId]?.connection;
      if (!pc) return;
      this.watchPeerConnection(pc);
      const stats = await pc.getStats();
      for (const report of stats.values()) {
        if (report.type === 'candidate-pair' && report.state === 'succeeded') {
          const local = stats.get(report.localCandidateId as string) as
            { candidateType?: string } | undefined;
          const remote = stats.get(report.remoteCandidateId as string) as
            { candidateType?: string } | undefined;
          const isRelay = local?.candidateType === 'relay' || remote?.candidateType === 'relay';
          this.emitStatus('connected', isRelay ? 'relay' : 'direct');
          return;
        }
      }
    } catch {
      // Ignore stats errors on older browsers.
    }
  }

  send(to: PeerId | 'all', data: M): void {
    if (this.closed) return;
    if (to === 'all') {
      void this.action.send(data as DataPayload);
    } else {
      void this.action.send(data as DataPayload, { target: to });
    }
  }

  onMessage(cb: (from: PeerId, data: M) => void): () => void {
    this.msgCbs.add(cb);
    return () => this.msgCbs.delete(cb);
  }

  onPeerJoin(cb: (peer: PeerId) => void): () => void {
    this.joinCbs.add(cb);
    return () => this.joinCbs.delete(cb);
  }

  onPeerLeave(cb: (peer: PeerId) => void): () => void {
    this.leaveCbs.add(cb);
    return () => this.leaveCbs.delete(cb);
  }

  onStatus(
    cb: (status: TransportStatus, path?: IcePathKind, diagnostics?: TransportDiagnostics) => void,
  ): () => void {
    this.statusCbs.add(cb);
    return () => this.statusCbs.delete(cb);
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    if (this.icePollTimer) clearInterval(this.icePollTimer);
    await this.room.leave();
    this.emitStatus('closed');
  }
}
