import Peer, { type DataConnection } from 'peerjs';
import type { GameMode } from './constants.ts';

export interface RoomPlayer {
  id: string;
  name: string;
  gid: string;
  team: number;
  ready: boolean;
  bot: boolean;
  gone?: boolean;
}

export interface RoomInfo {
  code: string;
  name: string;
  mode: GameMode;
  size: number;
  time: number;
  tour: boolean;
  locked: boolean;
  playing: boolean;
  hostId: string;
  players: RoomPlayer[];
}

export interface RoomMessage {
  t: string;
  [key: string]: unknown;
}

export interface RoomConnection {
  code: string;
  playerId: string;
  isHost: boolean;
  transport: 'server' | 'peerjs';
  close: () => void;
  send: (msg: RoomMessage) => Promise<boolean>;
}

const PEER_PREFIX = 'gcbrm-';
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function cleanStr(val: unknown, max = 20): string {
  return String(val ?? '').replace(/[<>&"'`]/g, '').trim().slice(0, max);
}

function makeCode(): string {
  return Array.from({ length: 6 }, () => CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]).join('');
}

async function postJson<T = Record<string, unknown>>(
  url: string,
  body: Record<string, unknown>
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, status: res.status || 404, error: 'Server API unavailable' };
    }
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      return { ok: false, status: res.status, error: data.error || 'Request failed' };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, status: 0, error: 'Server unreachable' };
  }
}

function connectServerStream(
  code: string,
  playerId: string,
  onEvent: (ev: RoomMessage) => void,
  onDisconnect: () => void
): { close: () => void; send: (msg: RoomMessage) => Promise<boolean> } {
  const url = `/api/rooms/${encodeURIComponent(code)}/events?playerId=${encodeURIComponent(playerId)}`;
  const es = new EventSource(url);
  let closed = false;

  es.onmessage = (e) => {
    try {
      const data = JSON.parse(e.data) as RoomMessage;
      onEvent(data);
    } catch {
      // ignore malformed messages
    }
  };

  es.onerror = () => {
    if (!closed && es.readyState === EventSource.CLOSED) {
      onDisconnect();
    }
  };

  const send = async (msg: RoomMessage): Promise<boolean> => {
    if (closed) return false;
    const res = await postJson(`/api/rooms/${encodeURIComponent(code)}/message`, { playerId, msg });
    return res.ok;
  };

  const close = () => {
    if (closed) return;
    closed = true;
    es.close();
    navigator.sendBeacon?.(
      `/api/rooms/${encodeURIComponent(code)}/leave`,
      new Blob([JSON.stringify({ playerId })], { type: 'application/json' })
    );
  };

  return { close, send };
}

/* ---------- PeerJS fallback for static hosting (e.g., Vercel) ---------- */
function createPeerRoom(
  params: {
    roomName: string;
    mode: GameMode;
    size: number;
    pw: string;
    name: string;
    gid: string;
    pid: string;
  },
  onEvent: (ev: RoomMessage) => void,
  onDisconnect: () => void
): Promise<{ code: string; playerId: string; room: RoomInfo; conn: RoomConnection }> {
  return new Promise((resolve, reject) => {
    const code = makeCode();
    const peer = new Peer(PEER_PREFIX + code);
    const conns = new Map<string, DataConnection>();
    const pidMap = new Map<string, string>();
    let seq = 1;
    let closed = false;
    let settled = false;

    const me: RoomPlayer = {
      id: 'p0',
      name: cleanStr(params.name, 14) || 'Guest',
      gid: /^GCB-[A-Z2-9]{6}$/.test(params.gid) ? params.gid : '',
      team: 0,
      ready: true,
      bot: false,
    };
    pidMap.set('p0', params.pid);

    const room: RoomInfo = {
      code,
      name: cleanStr(params.roomName, 20) || 'GCB room',
      mode: params.mode,
      size: params.size === 2 ? 2 : 1,
      time: 30,
      tour: false,
      locked: Boolean(params.pw),
      playing: false,
      hostId: 'p0',
      players: [me],
    };

    const broadcastPeers = (payload: RoomMessage) => {
      for (const c of conns.values()) {
        if (c.open) {
          try {
            c.send(payload);
          } catch {
            // ignore
          }
        }
      }
    };

    const send = async (msg: RoomMessage): Promise<boolean> => {
      if (closed) return false;
      if (msg.t === 'lobby_update' && msg.room && typeof msg.room === 'object') {
        Object.assign(room, msg.room as RoomInfo);
        broadcastPeers({ t: 'lobby', room });
        return true;
      }
      if (msg.t === 'kick' && typeof msg.targetId === 'string') {
        const target = conns.get(msg.targetId);
        if (target) {
          try {
            target.send({ t: 'kicked' });
          } catch {
            // ignore
          }
          setTimeout(() => target.close(), 250);
          conns.delete(msg.targetId);
        }
        room.players = room.players.filter((p) => p.id !== msg.targetId);
        broadcastPeers({ t: 'lobby', room });
        return true;
      }
      if (msg.t === 'direct' && typeof msg.targetId === 'string' && msg.payload) {
        const target = conns.get(msg.targetId);
        if (target?.open) target.send(msg.payload);
        return true;
      }
      broadcastPeers(msg);
      return true;
    };

    const close = () => {
      if (closed) return;
      closed = true;
      broadcastPeers({ t: 'closed' });
      setTimeout(() => {
        try {
          peer.destroy();
        } catch {
          // ignore
        }
      }, 250);
    };

    const guard = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        close();
        reject(new Error('Could not create room. Check your internet connection.'));
      }
    }, 15000);

    peer.on('open', () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(guard);
      resolve({
        code,
        playerId: 'p0',
        room,
        conn: { code, playerId: 'p0', isHost: true, transport: 'peerjs', close, send },
      });
    });

    peer.on('error', () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(guard);
        reject(new Error('Could not create the room. Check your internet connection.'));
      } else if (!closed) {
        onDisconnect();
      }
    });

    peer.on('connection', (c) => {
      let playerId: string | null = null;
      c.on('data', (raw) => {
        if (closed || !raw || typeof raw !== 'object') return;
        const m = raw as RoomMessage;
        if (!playerId) {
          if (m.t !== 'hello') return;
          if (params.pw && String(m.pw || '') !== params.pw) {
            c.send({ t: 'deny', why: 'Wrong password.' });
            setTimeout(() => c.close(), 300);
            return;
          }
          if (room.players.filter((p) => !p.bot).length >= 8) {
            c.send({ t: 'deny', why: 'The room is full.' });
            setTimeout(() => c.close(), 300);
            return;
          }
          const incomingPid = cleanStr(m.pid, 32);
          const existing = room.players.find((p) => incomingPid && pidMap.get(p.id) === incomingPid);
          if (existing) {
            playerId = existing.id;
            existing.bot = false;
            existing.gone = false;
            existing.name = cleanStr(m.name, 14) || existing.name.replace(/ \(bot\)$/, '');
          } else {
            playerId = 'p' + seq++;
            pidMap.set(playerId, incomingPid);
            const count = (t: number) => room.players.filter((q) => q.team === t).length;
            const team = room.playing
              ? -1
              : count(0) <= count(1) && count(0) < room.size
                ? 0
                : count(1) < room.size
                  ? 1
                  : -1;
            room.players.push({
              id: playerId,
              name: cleanStr(m.name, 14) || 'Guest',
              gid: /^GCB-[A-Z2-9]{6}$/.test(String(m.gid || '')) ? String(m.gid) : '',
              team,
              ready: false,
              bot: false,
            });
          }
          conns.set(playerId, c);
          c.send({ t: 'welcome', id: playerId, room });
          broadcastPeers({ t: 'lobby', room });
          onEvent({ t: 'lobby', room });
          if (room.playing) {
            onEvent({ t: 'peer_rejoin', from: playerId });
          }
          return;
        }
        if (m.t === 'bye') {
          c.close();
          return;
        }
        onEvent({ t: 'from_peer', from: playerId, payload: m });
      });

      c.on('close', () => {
        if (!playerId) return;
        if (conns.get(playerId) === c) conns.delete(playerId);
        onEvent({ t: 'peer_left', from: playerId });
      });
    });
  });
}

function joinPeerRoom(
  params: { code: string; pw: string; name: string; gid: string; pid: string },
  onEvent: (ev: RoomMessage) => void,
  onDisconnect: () => void
): Promise<{ code: string; playerId: string; room: RoomInfo; conn: RoomConnection }> {
  return new Promise((resolve, reject) => {
    const code = params.code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const peer = new Peer();
    let dc: DataConnection | null = null;
    let closed = false;
    let settled = false;

    const close = () => {
      if (closed) return;
      closed = true;
      if (dc?.open) {
        try {
          dc.send({ t: 'bye' });
        } catch {
          // ignore
        }
      }
      setTimeout(() => {
        try {
          peer.destroy();
        } catch {
          // ignore
        }
      }, 250);
    };

    const send = async (msg: RoomMessage): Promise<boolean> => {
      if (closed || !dc?.open) return false;
      try {
        dc.send(msg);
        return true;
      } catch {
        return false;
      }
    };

    const guard = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        close();
        reject(new Error('Could not reach that room. Check the code and ensure the host has GCB open.'));
      }
    }, 15000);

    peer.on('error', (err) => {
      if (!settled) {
        settled = true;
        window.clearTimeout(guard);
        close();
        reject(
          new Error(
            err.type === 'peer-unavailable'
              ? 'No room with that code.'
              : 'Could not connect. Check your internet connection.'
          )
        );
      }
    });

    peer.on('open', () => {
      dc = peer.connect(PEER_PREFIX + code, { reliable: true });
      dc.on('open', () => {
        dc!.send({
          t: 'hello',
          name: cleanStr(params.name, 14) || 'Guest',
          gid: params.gid,
          pid: params.pid,
          pw: params.pw,
        });
      });

      dc.on('data', (raw) => {
        if (closed || !raw || typeof raw !== 'object') return;
        const m = raw as RoomMessage;
        if (!settled) {
          if (m.t === 'deny') {
            settled = true;
            window.clearTimeout(guard);
            close();
            reject(new Error(cleanStr(m.why, 80) || 'Unable to join room.'));
            return;
          }
          if (m.t === 'welcome' && typeof m.id === 'string' && m.room) {
            settled = true;
            window.clearTimeout(guard);
            resolve({
              code,
              playerId: m.id,
              room: m.room as RoomInfo,
              conn: { code, playerId: m.id, isHost: false, transport: 'peerjs', close, send },
            });
            return;
          }
        }
        onEvent(m);
      });

      dc.on('close', () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(guard);
          reject(new Error('The host closed the room.'));
        } else if (!closed) {
          onDisconnect();
        }
      });
    });
  });
}

/* ---------- Hybrid entrypoints: Server SSE first, PeerJS fallback on Vercel ---------- */
export async function createHybridRoom(
  params: {
    roomName: string;
    mode: GameMode;
    size: number;
    pw: string;
    name: string;
    gid: string;
    pid: string;
  },
  onEvent: (ev: RoomMessage) => void,
  onDisconnect: () => void
): Promise<{ code: string; playerId: string; room: RoomInfo; conn: RoomConnection }> {
  const res = await postJson<{ code: string; playerId: string; room: RoomInfo }>(
    '/api/rooms/create',
    params
  );
  if (res.ok) {
    const stream = connectServerStream(res.data.code, res.data.playerId, onEvent, onDisconnect);
    return {
      ...res.data,
      conn: {
        code: res.data.code,
        playerId: res.data.playerId,
        isHost: true,
        transport: 'server',
        ...stream,
      },
    };
  }
  // If hosted statically (e.g. Vercel where /api/rooms/* returns 404/405), fall back to PeerJS WebRTC
  if (res.status === 404 || res.status === 405 || res.status === 0 || res.status >= 500) {
    return createPeerRoom(params, onEvent, onDisconnect);
  }
  throw new Error(res.error);
}

export async function joinHybridRoom(
  params: {
    code: string;
    pw: string;
    name: string;
    gid: string;
    pid: string;
  },
  onEvent: (ev: RoomMessage) => void,
  onDisconnect: () => void
): Promise<{ code: string; playerId: string; room: RoomInfo; conn: RoomConnection }> {
  const res = await postJson<{ code: string; playerId: string; room: RoomInfo }>(
    '/api/rooms/join',
    params
  );
  if (res.ok) {
    const stream = connectServerStream(res.data.code, res.data.playerId, onEvent, onDisconnect);
    return {
      ...res.data,
      conn: {
        code: res.data.code,
        playerId: res.data.playerId,
        isHost: false,
        transport: 'server',
        ...stream,
      },
    };
  }
  // Only fall back to PeerJS when the server room API itself isn't deployed (e.g. static Vercel)
  if (res.status === 404 && res.error === 'Server API unavailable') {
    return joinPeerRoom(params, onEvent, onDisconnect);
  }
  if (res.status === 405 || res.status === 0 || res.status >= 500) {
    return joinPeerRoom(params, onEvent, onDisconnect);
  }
  throw new Error(res.error);
}
