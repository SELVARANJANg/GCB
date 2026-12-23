import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);

interface RoomPlayer {
  id: string;
  pid: string;
  name: string;
  gid: string;
  team: number;
  ready: boolean;
  bot: boolean;
  gone?: boolean;
}

interface RoomState {
  code: string;
  name: string;
  mode: string;
  size: number;
  time: number;
  tour: boolean;
  pw: string;
  playing: boolean;
  hostId: string;
  seq: number;
  players: RoomPlayer[];
  clients: Map<string, Response>;
  lastActive: number;
}

const rooms = new Map<string, RoomState>();
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function cleanStr(val: unknown, maxLen = 20): string {
  return String(val ?? '').replace(/[<>&"'`]/g, '').trim().slice(0, maxLen);
}

function genCode(): string {
  let code = '';
  for (let attempt = 0; attempt < 10; attempt++) {
    code = Array.from({ length: 6 }, () => CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]).join('');
    if (!rooms.has(code)) return code;
  }
  return code;
}

function publicRoom(room: RoomState) {
  return {
    code: room.code,
    name: room.name,
    mode: room.mode,
    size: room.size,
    time: room.time,
    tour: room.tour,
    locked: Boolean(room.pw),
    playing: room.playing,
    hostId: room.hostId,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      gid: p.gid,
      team: p.team,
      ready: p.ready,
      bot: p.bot,
      gone: p.gone,
    })),
  };
}

function sendTo(res: Response, data: Record<string, unknown>) {
  try {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  } catch {
    // ignore broken pipe
  }
}

function broadcast(room: RoomState, data: Record<string, unknown>, exceptId?: string) {
  for (const [id, client] of room.clients.entries()) {
    if (exceptId && id === exceptId) continue;
    sendTo(client, data);
  }
}

function pushLobby(room: RoomState) {
  broadcast(room, { t: 'lobby', room: publicRoom(room) });
}

// Periodically expire idle rooms (older than 2 hours)
setInterval(() => {
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.lastActive < cutoff && room.clients.size === 0) {
      rooms.delete(code);
    }
  }
}, 5 * 60 * 1000).unref();

const app = express();
app.use(express.json({ limit: '512kb' }));

// Create a new live room
app.post('/api/rooms/create', (req: Request, res: Response) => {
  const body = req.body || {};
  const code = genCode();
  const mode = ['pool', 'carrom', 'freestyle'].includes(body.mode) ? body.mode : 'pool';
  const size = Number(body.size) === 2 ? 2 : 1;
  const hostPid = cleanStr(body.pid, 32);
  const hostName = cleanStr(body.name, 14) || 'Guest';
  const hostGid = /^GCB-[A-Z2-9]{6}$/.test(String(body.gid || '')) ? String(body.gid) : '';

  const me: RoomPlayer = {
    id: 'p0',
    pid: hostPid,
    name: hostName,
    gid: hostGid,
    team: 0,
    ready: true,
    bot: false,
  };

  const room: RoomState = {
    code,
    name: cleanStr(body.roomName, 20) || 'GCB room',
    mode,
    size,
    time: 30,
    tour: false,
    pw: cleanStr(body.pw, 20),
    playing: false,
    hostId: 'p0',
    seq: 1,
    players: [me],
    clients: new Map(),
    lastActive: Date.now(),
  };

  rooms.set(code, room);
  res.json({ code, playerId: 'p0', room: publicRoom(room) });
});

// Join an existing room
app.post('/api/rooms/join', (req: Request, res: Response) => {
  const body = req.body || {};
  const code = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: 'No room with that code.' });
    return;
  }
  const pw = cleanStr(body.pw, 20);
  if (room.pw && pw !== room.pw) {
    res.status(403).json({ error: 'Wrong password.' });
    return;
  }
  if (room.players.filter((p) => !p.bot).length >= 8) {
    res.status(409).json({ error: 'The room is full.' });
    return;
  }

  room.lastActive = Date.now();
  const pid = cleanStr(body.pid, 32);
  const name = cleanStr(body.name, 14) || 'Guest';
  const gid = /^GCB-[A-Z2-9]{6}$/.test(String(body.gid || '')) ? String(body.gid) : '';

  let player = room.players.find((p) => pid && p.pid === pid);
  if (player) {
    player.bot = false;
    player.gone = false;
    player.name = name || player.name.replace(/ \(bot\)$/, '');
    if (gid) player.gid = gid;
  } else {
    const id = 'p' + room.seq++;
    const count = (t: number) => room.players.filter((q) => q.team === t).length;
    const team = room.playing ? -1 : count(0) <= count(1) && count(0) < room.size ? 0 : count(1) < room.size ? 1 : -1;
    player = { id, pid, name, gid, team, ready: false, bot: false };
    room.players.push(player);
  }

  pushLobby(room);
  res.json({ code, playerId: player.id, room: publicRoom(room) });
});

// Server-Sent Events stream for real-time sync
app.get('/api/rooms/:code/events', (req: Request, res: Response) => {
  const code = String(req.params.code || '').toUpperCase();
  const playerId = String(req.query.playerId || '');
  const room = rooms.get(code);

  if (!room || !room.players.some((p) => p.id === playerId)) {
    res.status(404).end();
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  room.clients.set(playerId, res);
  room.lastActive = Date.now();

  sendTo(res, { t: 'lobby', room: publicRoom(room) });

  // Notify host if a returning player rejoined during an active game
  if (room.playing && playerId !== room.hostId) {
    const hostClient = room.clients.get(room.hostId);
    if (hostClient) {
      sendTo(hostClient, { t: 'peer_rejoin', from: playerId });
    }
  }

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
    }
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    if (room.clients.get(playerId) === res) {
      room.clients.delete(playerId);
    }
  });
});

// Relay room messages (host-authoritative referee pattern)
app.post('/api/rooms/:code/message', (req: Request, res: Response) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: 'Room not found.' });
    return;
  }
  const playerId = String(req.body?.playerId || '');
  const msg = req.body?.msg;
  if (!playerId || !msg || typeof msg !== 'object') {
    res.status(400).json({ error: 'Invalid message.' });
    return;
  }

  const sender = room.players.find((p) => p.id === playerId);
  if (!sender) {
    res.status(403).json({ error: 'Not in room.' });
    return;
  }

  room.lastActive = Date.now();
  const t = String(msg.t || '');

  // Host actions
  if (playerId === room.hostId) {
    if (t === 'lobby_update' && msg.room && typeof msg.room === 'object') {
      const r = msg.room as Record<string, unknown>;
      if (['pool', 'carrom', 'freestyle'].includes(String(r.mode))) room.mode = String(r.mode);
      if (Number(r.size) === 1 || Number(r.size) === 2) room.size = Number(r.size);
      if ([20, 30, 45, 60].includes(Number(r.time))) room.time = Number(r.time);
      if (typeof r.tour === 'boolean') room.tour = r.tour;
      if (typeof r.playing === 'boolean') room.playing = r.playing;
      if (Array.isArray(r.players)) {
        const nextPlayers: RoomPlayer[] = [];
        for (const p of r.players) {
          if (!p || typeof p !== 'object') continue;
          const existing = room.players.find((e) => e.id === p.id);
          nextPlayers.push({
            id: cleanStr(p.id, 16),
            pid: existing?.pid || '',
            name: cleanStr(p.name, 24) || 'Player',
            gid: /^GCB-[A-Z2-9]{6}$/.test(String(p.gid || '')) ? String(p.gid) : '',
            team: [-1, 0, 1].includes(Number(p.team)) ? Number(p.team) : -1,
            ready: Boolean(p.ready),
            bot: Boolean(p.bot),
            gone: Boolean(p.gone),
          });
        }
        room.players = nextPlayers;
      }
      pushLobby(room);
      res.json({ ok: true });
      return;
    }

    if (t === 'kick' && typeof msg.targetId === 'string') {
      const target = room.clients.get(msg.targetId);
      if (target) {
        sendTo(target, { t: 'kicked' });
        room.clients.delete(msg.targetId);
      }
      room.players = room.players.filter((p) => p.id !== msg.targetId);
      pushLobby(room);
      res.json({ ok: true });
      return;
    }

    if (t === 'direct' && typeof msg.targetId === 'string' && msg.payload) {
      const target = room.clients.get(msg.targetId);
      if (target) sendTo(target, msg.payload as Record<string, unknown>);
      res.json({ ok: true });
      return;
    }

    // Broadcast host events (start, shot, state, aim, chat, sticker, etc.)
    broadcast(room, msg, playerId);
    res.json({ ok: true });
    return;
  }

  // Non-host messages are forwarded to host for validation/refereeing
  const hostClient = room.clients.get(room.hostId);
  if (hostClient) {
    sendTo(hostClient, { t: 'from_peer', from: playerId, payload: msg });
  }
  res.json({ ok: true });
});

// Leave room cleanly
app.post('/api/rooms/:code/leave', (req: Request, res: Response) => {
  const code = String(req.params.code || '').toUpperCase();
  const playerId = String(req.body?.playerId || '');
  const room = rooms.get(code);
  if (!room) {
    res.json({ ok: true });
    return;
  }

  room.clients.delete(playerId);
  if (playerId === room.hostId) {
    broadcast(room, { t: 'closed' });
    rooms.delete(code);
  } else {
    const hostClient = room.clients.get(room.hostId);
    if (hostClient) {
      sendTo(hostClient, { t: 'peer_left', from: playerId });
    }
    if (!room.playing) {
      room.players = room.players.filter((p) => p.id !== playerId);
      pushLobby(room);
    }
  }
  res.json({ ok: true });
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GAMURA Carom Board server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
