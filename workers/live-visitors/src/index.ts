import { DurableObject } from "cloudflare:workers";

import {
  type Connection,
  isAllowedOrigin,
  isConnectionLive,
  STALE_AFTER_MS,
} from "./presence";

export type Env = {
  LIVE_VISITORS: DurableObjectNamespace<LiveVisitors>;
  /** Comma-separated origins; `*` stands for one run of hostname characters. */
  ALLOWED_ORIGINS: string;
};

// Not a limit on visitors: one browser holds one connection, so this only
// bounds how far a single machine can push the count up. Generous, because a
// mobile carrier or an office puts many real visitors behind one address.
const MAX_CONNECTIONS_PER_ADDRESS = 20;

const SWEEP_EVERY_MS = STALE_AFTER_MS / 2;

const addressTag = async (address: string) => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(address),
  );

  // A tag, not the address: the address itself is never kept.
  return `address:${[...new Uint8Array(digest).slice(0, 12)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")}`;
};

/**
 * The live visitor count of one site (GLOSSARY.md): the browsers that hold a
 * WebSocket to this object right now. One object per origin host, so a
 * preview deployment never counts towards production.
 */
export class LiveVisitors extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);

    // Answered by the runtime without waking the object, which only reads
    // when each socket last pinged (getWebSocketAutoResponseTimestamp).
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("ping", "pong"),
    );
  }

  async fetch(request: Request): Promise<Response> {
    const tag = await addressTag(
      request.headers.get("CF-Connecting-IP") ?? "unknown",
    );

    if (this.ctx.getWebSockets(tag).length >= MAX_CONNECTIONS_PER_ADDRESS) {
      return new Response("Too many connections", { status: 429 });
    }

    const { 0: client, 1: server } = new WebSocketPair();

    this.ctx.acceptWebSocket(server, [tag]);
    server.serializeAttachment({ connectedAt: Date.now() });

    this.broadcastCount();

    if ((await this.ctx.storage.getAlarm()) === null) {
      await this.ctx.storage.setAlarm(Date.now() + SWEEP_EVERY_MS);
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketClose(socket: WebSocket) {
    socket.close();
    this.broadcastCount(socket);
  }

  webSocketError(socket: WebSocket) {
    socket.close();
    this.broadcastCount(socket);
  }

  /** Closes the connections that went silent, and tells the others. */
  async alarm() {
    const now = Date.now();
    const stale = this.ctx
      .getWebSockets()
      .filter((socket) => !isConnectionLive(this.connectionOf(socket), now));

    stale.forEach((socket) => socket.close(1001, "No ping received"));

    if (stale.length > 0) this.broadcastCount();

    if (this.ctx.getWebSockets().length > stale.length) {
      await this.ctx.storage.setAlarm(now + SWEEP_EVERY_MS);
    }
  }

  private connectionOf(socket: WebSocket): Connection {
    const { connectedAt } = socket.deserializeAttachment() as {
      connectedAt: number;
    };

    return {
      connectedAt,
      lastPingAt:
        this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? null,
    };
  }

  // `leaving`: getWebSockets() can still list a socket inside its own close
  // handler, and a stale one right after close().
  private broadcastCount(leaving?: WebSocket) {
    const now = Date.now();
    const live = this.ctx
      .getWebSockets()
      .filter(
        (socket) =>
          socket !== leaving &&
          socket.readyState === WebSocket.OPEN &&
          isConnectionLive(this.connectionOf(socket), now),
      );
    const message = JSON.stringify({ count: live.length });

    live.forEach((socket) => socket.send(message));
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected a WebSocket", { status: 426 });
    }

    const origin = request.headers.get("Origin");

    if (!isAllowedOrigin(origin, env.ALLOWED_ORIGINS.split(","))) {
      return new Response("Origin not allowed", { status: 403 });
    }

    return env.LIVE_VISITORS.getByName(new URL(origin!).host).fetch(request);
  },
} satisfies ExportedHandler<Env>;
