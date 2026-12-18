'use strict';

const http = require('http');
const crypto = require('crypto');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = Number(process.env.PORT) || 10000;
const DEPLOY_COMMIT = process.env.RENDER_GIT_COMMIT || 'unknown';
const rooms = new Map();
const quickQueues = new Map();
const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });

function sendJson(socket, value) {
  if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(value));
}

function newRoomCode() {
  return crypto.randomBytes(8).toString('hex');
}

function removeFromQuickQueue(socket) {
  const key = socket.quickQueueKey;
  if (!key) return;
  const queue = quickQueues.get(key);
  if (queue) {
    const index = queue.indexOf(socket);
    if (index >= 0) queue.splice(index, 1);
    if (queue.length === 0) quickQueues.delete(key);
  }
  socket.quickQueueKey = null;
}

function attachToRoom(socket, room, role) {
  socket.room = room;
  socket.roomRole = role;
  room[role] = socket;

  socket.on('message', raw => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch { return; }
    if (!message || typeof message !== 'object') return;
    if (message.t === 'ping') {
      sendJson(socket, { t: 'pong' });
      return;
    }
    const target = role === 'host' ? room.guest : room.host;
    if (target && target.readyState === WebSocket.OPEN) target.send(raw.toString());
  });

  socket.on('close', () => {
    if (room[role] === socket) room[role] = null;
    const other = role === 'host' ? room.guest : room.host;
    if (other && other.readyState === WebSocket.OPEN) sendJson(other, { t: 'left' });
    if (!room.host && !room.guest && rooms.get(room.code) === room) rooms.delete(room.code);
  });
  socket.on('error', () => {});
}

function rejectSocket(ws, reason) {
  sendJson(ws, { t: 'x', reason });
  ws.close(1008, reason);
}

function handleManualRoom(request, socket, head, url, code) {
  const role = url.searchParams.get('role');
  if (role !== 'host' && role !== 'join') {
    socket.write('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }

  wss.handleUpgrade(request, socket, head, ws => {
    let room = rooms.get(code);
    if (role === 'host') {
      if (room && (room.host || room.guest)) {
        rejectSocket(ws, 'Room code already in use');
        return;
      }
      room = { code, host: null, guest: null };
      rooms.set(code, room);
      attachToRoom(ws, room, 'host');
      sendJson(ws, { t: 'host' });
      return;
    }
    if (!room || !room.host || room.host.readyState !== WebSocket.OPEN || room.guest) {
      rejectSocket(ws, 'Room not found or full');
      return;
    }
    attachToRoom(ws, room, 'guest');
    sendJson(ws, { t: 'guest' });
  });
}

function handleQuickMatch(request, socket, head, url) {
  const mode = url.searchParams.get('mode');
  const map = url.searchParams.get('map');
  if (!['classic', 'akr_deagle'].includes(mode) || !['any', '0', '1', '2', '3'].includes(map)) {
    socket.write('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  const key = mode + ':' + map;
  wss.handleUpgrade(request, socket, head, ws => {
    ws.on('close', () => removeFromQuickQueue(ws));
    ws.on('error', () => removeFromQuickQueue(ws));
    const queue = (quickQueues.get(key) || []).filter(item => item.readyState === WebSocket.OPEN);
    const waiting = queue.shift();
    if (!waiting) {
      ws.quickQueueKey = key;
      queue.push(ws);
      quickQueues.set(key, queue);
      sendJson(ws, { t: 'waiting' });
      return;
    }
    waiting.quickQueueKey = null;
    ws.quickQueueKey = null;
    if (queue.length === 0) quickQueues.delete(key);
    else quickQueues.set(key, queue);
    const code = newRoomCode();
    const room = { code, host: null, guest: null };
    rooms.set(code, room);
    attachToRoom(waiting, room, 'host');
    attachToRoom(ws, room, 'guest');
    sendJson(waiting, { t: 'matched', role: 'host' });
    sendJson(ws, { t: 'matched', role: 'guest' });
  });
}

const server = http.createServer((request, response) => {
  let url;
  try { url = new URL(request.url, 'http://localhost'); }
  catch {
    response.writeHead(400, { 'content-type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ error: 'Bad request URL' }));
    return;
  }

  if (url.pathname === '/health' || url.pathname === '/') {
    response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    response.end(JSON.stringify({
      service: 'STRIKUBE multiplayer server',
      status: 'ok',
      protocol: 'websocket',
      maxPlayersPerRoom: 2,
      supportedRoutes: ['/ws/room/:fourDigits?role=host|join', '/ws/quick'],
      deployCommit: DEPLOY_COMMIT
    }));
    return;
  }

  // Opening this URL in a normal browser should return 426, not 404.
  if (/^\/ws\/room\/\d{4}\/?$/.test(url.pathname) || url.pathname === '/ws/quick') {
    response.writeHead(426, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'upgrade': 'websocket'
    });
    response.end(JSON.stringify({ error: 'This route requires a WebSocket connection.', status: 'route-found' }));
    return;
  }

  response.writeHead(404, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify({ error: 'Not found', path: url.pathname, deployCommit: DEPLOY_COMMIT }));
});

server.on('upgrade', (request, socket, head) => {
  let url;
  try { url = new URL(request.url, 'http://localhost'); }
  catch { socket.destroy(); return; }

  const manual = url.pathname.match(/^\/ws\/room\/(\d{4})\/?$/);
  if (manual) {
    console.log('WebSocket room upgrade received:', manual[1], url.searchParams.get('role') || 'missing-role');
    handleManualRoom(request, socket, head, url, manual[1]);
    return;
  }
  if (url.pathname === '/ws/quick') {
    console.log('WebSocket quick-match upgrade received');
    handleQuickMatch(request, socket, head, url);
    return;
  }
  console.warn('Rejected unknown WebSocket path:', url.pathname);
  socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
  socket.destroy();
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('STRIKUBE multiplayer server listening on port ' + PORT);
  console.log('STRIKUBE multiplayer server commit:', DEPLOY_COMMIT);
});

process.on('SIGTERM', () => {
  for (const room of rooms.values()) {
    if (room.host) room.host.close(1012, 'Server restarting');
    if (room.guest) room.guest.close(1012, 'Server restarting');
  }
  server.close(() => process.exit(0));
});
