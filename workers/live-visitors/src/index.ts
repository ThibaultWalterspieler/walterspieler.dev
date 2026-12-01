import { DurableObject } from "cloudflare:workers";

import {
  addressKey,
  type Connection,
  isAllowedOrigin,
  isConnectionLive,
  STALE_AFTER_MS,
} from "./presence";

export type Env = {
  LIVE_VISITORS: DurableObjectNamespace<LiveVisitors>;
  /** Comma-separated; the pattern syntax is `isAllowedOrigin`'s. */
  ALLOWED_ORIGINS: string;
};

// Bounds on how far one machine, or a script faking the site's origin, can
// push the count: one browser holds one connection, so neither is a limit on
// visitors. The first is generous because a mobile carrier or an office puts
// many real visitors behind one address.
const MAX_CONNECTIONS_PER_ADDRESS = 20;
const MAX_CONNECTIONS = 10_000;

// A departure waits: a visitor reloading, or handing the connection from one
// tab to another, leaves and is back within a second or two, and the others
// should not see the count dip. An arrival is told at once, a little batched
// so that a burst of connections costs one round of messages, not one each.
const ARRIVAL_SETTLES_AFTER_MS = 250;
const DEPARTURE_SETTLES_AFTER_MS = 10_000;

const SWEEP_EVERY_MS = STALE_AFTER_MS / 2;

/**
 * The live visitor count of one site (GLOSSARY.md): the browsers that hold a
 * WebSocket to this object right now. One object per origin host, so a
 * preview deployment never counts towards production.
 */
export class LiveVisitors extends DurableObject<Env> {
  private broadcastTimer: ReturnType<typeof setTimeout> | null = null;
  private broadcastDueAt = Infinity;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);

    // Answered by the runtime without waking the object, which only reads
    // when each socket last pinged (getWebSocketAutoResponseTimestamp).
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("ping", "pong"),
    );
  }

  async fetch(request: Request): Promise<Response> {
    const tag = addressKey(
      request.headers.get("CF-Connecting-IP") ?? "unknown",
    );

    if (this.ctx.getWebSockets().length >= MAX_CONNECTIONS) {
      return new Response("Too many connections", { status: 503 });
    }

    if (this.ctx.getWebSockets(tag).length >= MAX_CONNECTIONS_PER_ADDRESS) {
      return new Response("Too many connections", { status: 429 });
    }

    const { 0: client, 1: server } = new WebSocketPair();

    this.ctx.acceptWebSocket(server, [tag]);
    server.serializeAttachment({ connectedAt: Date.now() });

    server.send(this.countMessage());
    this.broadcastWithin(ARRIVAL_SETTLES_AFTER_MS);

    if ((await this.ctx.storage.getAlarm()) === null) {
      await this.ctx.storage.setAlarm(Date.now() + SWEEP_EVERY_MS);
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  // Browsers only ever send "ping", which never reaches this handler.
  webSocketMessage(socket: WebSocket) {
    socket.close(1008, "Unexpected message");
    this.broadcastWithin(DEPARTURE_SETTLES_AFTER_MS);
  }

  webSocketClose() {
    this.broadcastWithin(DEPARTURE_SETTLES_AFTER_MS);
  }

  webSocketError() {
    this.broadcastWithin(DEPARTURE_SETTLES_AFTER_MS);
  }

  // Also repeats the count to everyone: a broadcast timer does not survive
  // the object being evicted, and this puts a missed one right within 30s.
  async alarm() {
    const now = Date.now();

    this.ctx
      .getWebSockets()
      .filter((socket) => !isConnectionLive(this.connectionOf(socket), now))
      .forEach((socket) => socket.close(1001, "No ping received"));

    const live = this.broadcast();

    if (live > 0) await this.ctx.storage.setAlarm(now + SWEEP_EVERY_MS);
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

  // getWebSockets() still lists a socket for a moment after it closed.
  private liveSockets() {
    const now = Date.now();

    return this.ctx
      .getWebSockets()
      .filter(
        (socket) =>
          socket.readyState === WebSocket.OPEN &&
          isConnectionLive(this.connectionOf(socket), now),
      );
  }

  private countMessage() {
    return JSON.stringify({ count: this.liveSockets().length });
  }

  private broadcast() {
    clearTimeout(this.broadcastTimer);
    this.broadcastDueAt = Infinity;

    const live = this.liveSockets();
    const message = JSON.stringify({ count: live.length });

    live.forEach((socket) => socket.send(message));

    return live.length;
  }

  private broadcastWithin(delayMs: number) {
    const dueAt = Date.now() + delayMs;

    if (dueAt >= this.broadcastDueAt) return;

    clearTimeout(this.broadcastTimer);
    this.broadcastDueAt = dueAt;
    this.broadcastTimer = setTimeout(() => this.broadcast(), delayMs);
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

    return env.LIVE_VISITORS.getByName(new URL(origin).host).fetch(request);
  },
} satisfies ExportedHandler<Env>;
