import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Server-side password verification.
// If OPEN_CHAT_PASSWORD env var is configured, verify against it;
// otherwise verify against the salted scrypt digest of the configured room password.
const DEFAULT_SALT = 'sd_open_v1_salt';
const DEFAULT_DIGEST_HEX =
  '58688a9bbdfce1d4be57a874176bfcc2cda0b47c7e62049b954d6edb75879272be928277d9bab391e164bb23e36bdf6924d89807d1c62aac73421f925c6d5711';

function verifyChatPassword(candidate: string): boolean {
  if (!candidate || typeof candidate !== 'string') return false;
  const configured = process.env.OPEN_CHAT_PASSWORD?.trim();
  if (configured) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(configured).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const derived = crypto.scryptSync(candidate, DEFAULT_SALT, 64);
  const expected = Buffer.from(DEFAULT_DIGEST_HEX, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

interface EphemeralChatMessage {
  id: string;
  senderId: string;
  senderLabel: string;
  text: string;
  timestamp: number;
  kind: 'user' | 'system';
}

interface ClientMeta {
  id: string;
  label: string;
  token: string;
  lastMsgAt: number;
}

const MAX_EPHEMERAL_MESSAGES = 50;
const TOKEN_TTL_MS = 1000 * 60 * 30;
const RATE_LIMIT_WINDOW_MS = 1000 * 60;
const MAX_VERIFY_ATTEMPTS_PER_WINDOW = 15;

const activeTokens = new Map<string, { expiresAt: number }>();
const verifyAttempts = new Map<string, { count: number; resetAt: number }>();
const clientMetaMap = new Map<WebSocket, ClientMeta>();
let ephemeralMessages: EphemeralChatMessage[] = [];

function pruneExpiredTokens() {
  const now = Date.now();
  for (const [token, info] of activeTokens.entries()) {
    if (info.expiresAt <= now) {
      activeTokens.delete(token);
    }
  }
}

function broadcastJson(payload: Record<string, unknown>, exclude?: WebSocket) {
  const raw = JSON.stringify(payload);
  for (const client of clientMetaMap.keys()) {
    if (client !== exclude && client.readyState === WebSocket.OPEN) {
      client.send(raw);
    }
  }
}

function appendEphemeralMessage(msg: EphemeralChatMessage) {
  ephemeralMessages.push(msg);
  if (ephemeralMessages.length > MAX_EPHEMERAL_MESSAGES) {
    ephemeralMessages = ephemeralMessages.slice(-MAX_EPHEMERAL_MESSAGES);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/open-chat/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      realtime: 'websocket',
      onlineCount: clientMetaMap.size,
      ephemeralOnly: true,
      passwordSource: process.env.OPEN_CHAT_PASSWORD ? 'env' : 'default',
    });
  });

  app.post('/api/open-chat/verify', (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = verifyAttempts.get(ip);
    if (record && record.resetAt > now) {
      if (record.count >= MAX_VERIFY_ATTEMPTS_PER_WINDOW) {
        res.status(429).json({
          ok: false,
          error: 'Too many password attempts. Please wait a minute before trying again.',
        });
        return;
      }
      record.count += 1;
    } else {
      verifyAttempts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyChatPassword(password)) {
      res.status(401).json({
        ok: false,
        error: 'Incorrect access password. Please try again.',
      });
      return;
    }

    pruneExpiredTokens();
    const token = crypto.randomBytes(24).toString('hex');
    activeTokens.set(token, { expiresAt: now + TOKEN_TTL_MS });

    res.json({
      ok: true,
      token,
      onlineCount: clientMetaMap.size,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (url.pathname !== '/ws/open-chat') {
      // Leave other upgrade paths (e.g., Vite) unhandled here so they aren't hijacked.
      return;
    }

    const token = url.searchParams.get('token') || '';
    pruneExpiredTokens();
    const tokenInfo = activeTokens.get(token);
    if (!token || !tokenInfo || tokenInfo.expiresAt <= Date.now()) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    // Consume single-use handshake token
    activeTokens.delete(token);

    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });

  wss.on('connection', (ws: WebSocket) => {
    const visitorId = crypto.randomBytes(4).toString('hex');
    const visitorLabel = `Visitor #${visitorId.slice(0, 4).toUpperCase()}`;
    const meta: ClientMeta = {
      id: visitorId,
      label: visitorLabel,
      token: visitorId,
      lastMsgAt: 0,
    };
    clientMetaMap.set(ws, meta);

    const joinMessage: EphemeralChatMessage = {
      id: `sys_${Date.now()}_${visitorId}`,
      senderId: 'system',
      senderLabel: 'System',
      text: `${visitorLabel} joined OPEN`,
      timestamp: Date.now(),
      kind: 'system',
    };
    appendEphemeralMessage(joinMessage);

    // Send initial ephemeral state to newly connected visitor
    ws.send(
      JSON.stringify({
        type: 'init',
        selfId: visitorId,
        selfLabel: visitorLabel,
        onlineCount: clientMetaMap.size,
        messages: ephemeralMessages,
      }),
    );

    // Notify other active visitors
    broadcastJson(
      {
        type: 'presence',
        onlineCount: clientMetaMap.size,
        systemMessage: joinMessage,
      },
      ws,
    );

    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(raw.toString()) as { type?: string; text?: string };
        if (parsed.type !== 'chat' || typeof parsed.text !== 'string') return;

        const now = Date.now();
        if (now - meta.lastMsgAt < 250) {
          ws.send(
            JSON.stringify({
              type: 'error',
              error: 'Please wait a moment between messages.',
            }),
          );
          return;
        }

        const cleaned = parsed.text.replace(/\s+/g, ' ').trim();
        if (!cleaned || cleaned.length > 400) return;

        // Disallow pasting base64/image payloads into chat
        if (cleaned.startsWith('data:image/')) {
          ws.send(
            JSON.stringify({
              type: 'error',
              error: 'Screenshots and image data cannot be sent in OPEN chat.',
            }),
          );
          return;
        }

        meta.lastMsgAt = now;
        const chatMsg: EphemeralChatMessage = {
          id: `msg_${now}_${crypto.randomBytes(3).toString('hex')}`,
          senderId: meta.id,
          senderLabel: meta.label,
          text: cleaned,
          timestamp: now,
          kind: 'user',
        };
        appendEphemeralMessage(chatMsg);
        broadcastJson({ type: 'message', message: chatMsg });
      } catch {
        // Ignore malformed JSON frames
      }
    });

    const handleDisconnect = () => {
      const removed = clientMetaMap.get(ws);
      if (!removed) return;
      clientMetaMap.delete(ws);

      if (clientMetaMap.size === 0) {
        // Clear all temporary messages immediately when the room becomes empty
        ephemeralMessages = [];
        return;
      }

      const leaveMessage: EphemeralChatMessage = {
        id: `sys_${Date.now()}_${removed.id}`,
        senderId: 'system',
        senderLabel: 'System',
        text: `${removed.label} left OPEN`,
        timestamp: Date.now(),
        kind: 'system',
      };
      appendEphemeralMessage(leaveMessage);
      broadcastJson({
        type: 'presence',
        onlineCount: clientMetaMap.size,
        systemMessage: leaveMessage,
      });
    };

    ws.on('close', handleDisconnect);
    ws.on('error', handleDisconnect);
  });

  if (!IS_PRODUCTION && fs.existsSync(path.join(__dirname, 'index.html'))) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Screenshot Doctor server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
