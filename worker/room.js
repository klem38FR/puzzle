import { DurableObject } from 'cloudflare:workers';
import * as core from './room-core.js';

// Un salon = un Durable Object (adossé à SQLite, donc utilisable sur le plan gratuit).
// WebSocket Hibernation : le salon peut dormir entre deux messages sans couper les joueurs.
// L'état qui doit survivre au sommeil est rangé dans le stockage (hôte) et dans les
// « attachments » des sockets (pid, pseudo, couleur). Aucune image n'est stockée.
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ad = {
      sockets: () => this.ctx.getWebSockets(),
      att: s => { try { return s.deserializeAttachment() || null; } catch { return null; } },
      setAtt: (s, a) => { try { s.serializeAttachment(a); } catch {} },
      send: (s, str) => { try { s.send(str); } catch {} },
      close: (s, c, r) => { try { s.close(c, r); } catch {} },
      getHost: async () => (await this.ctx.storage.get('host')) ?? null,
      setHost: async pid => { if (pid) await this.ctx.storage.put('host', pid); else await this.ctx.storage.delete('host'); },
      getLocked: async () => (await this.ctx.storage.get('locked')) === true,
      setLocked: async b => { if (b) await this.ctx.storage.put('locked', true); else await this.ctx.storage.delete('locked'); },
      getMember: async pid => (await this.ctx.storage.get('m:' + pid)) ?? null,
      setMember: async (pid, m) => { if (m) await this.ctx.storage.put('m:' + pid, m); else await this.ctx.storage.delete('m:' + pid); },
      listMembers: async () => [...(await this.ctx.storage.list({ prefix: 'm:' }))].map(([k, v]) => [k.slice(2), v]),
    };
    // signal de maintien : « ping » reçoit « pong » sans réveiller le salon (et sans coût)
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return Response.json(await core.info(this.ad));
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 });

    const resume = { pid: url.searchParams.get('pid'), tok: url.searchParams.get('tok') };
    const a = await core.admit(this.ad, resume.pid && resume.tok ? resume : null);
    if (!a.ok) return new Response(a.msg, { status: a.status });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(a.att);
    await core.joined(this.ad, server, a);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    await core.onMessage(this.ad, ws, message);
  }

  async webSocketClose(ws, code, reason, wasClean) {
    // trace de chaque départ dans les journaux (Observability) : code de fermeture, raison, joueurs restants
    const me = ws.deserializeAttachment();
    console.log(JSON.stringify({ ev: 'ws-close', pid: me?.pid, code, reason, wasClean, left: this.ctx.getWebSockets().length - 1 }));
    await core.onClose(this.ad, ws, code);
    try {
      if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) ws.close(code, reason);
      else ws.close();
    } catch {}
  }

  async webSocketError(ws, error) {
    console.log(JSON.stringify({ ev: 'ws-error', pid: ws.deserializeAttachment()?.pid, error: String(error) }));
    await core.onClose(this.ad, ws, 1006);
  }
}
