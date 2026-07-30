"use client";

import Pusher, { Channel } from "pusher-js";
import Cookies from "js-cookie";
import type { ConnectionStatus } from "@/types/operations";

let pusherInstance: Pusher | null = null;
let connectionStatus: ConnectionStatus = "disconnected";
const connectionListeners = new Set<(status: ConnectionStatus) => void>();

const channelRegistry = new Map<
  string,
  { channel: Channel; refCount: number }
>();

function setConnectionStatus(status: ConnectionStatus) {
  connectionStatus = status;
  connectionListeners.forEach((listener) => listener(status));
}

function authEndpoint() {
  return `${process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "")}/broadcasting/auth`;
}

function createPusher(): Pusher {
  const scheme = process.env.NEXT_PUBLIC_REVERB_SCHEME ?? "http";
  const forceTLS = scheme === "https";

  const pusher = new Pusher(process.env.NEXT_PUBLIC_REVERB_KEY!, {
    wsHost: process.env.NEXT_PUBLIC_REVERB_HOST,
    wsPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT),
    wssPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT),
    forceTLS,
    enabledTransports: forceTLS ? ["ws", "wss"] : ["ws"],
    disableStats: true,
    cluster: "",
    authEndpoint: authEndpoint(),
    auth: {
      headers: {
        Authorization: `Bearer ${Cookies.get("infernox_token") ?? ""}`,
        Accept: "application/json",
      },
    },
  });

  setConnectionStatus("connecting");

  pusher.connection.bind("connected", () => setConnectionStatus("connected"));
  pusher.connection.bind("connecting", () => setConnectionStatus("connecting"));
  pusher.connection.bind("unavailable", () => setConnectionStatus("unavailable"));
  pusher.connection.bind("failed", () => setConnectionStatus("failed"));
  pusher.connection.bind("disconnected", () => setConnectionStatus("disconnected"));

  return pusher;
}

/** Fresh client so auth headers pick up the latest token after login. */
export function getReverb(): Pusher {
  const token = Cookies.get("infernox_token") ?? "";

  if (!pusherInstance) {
    pusherInstance = createPusher();
    return pusherInstance;
  }

  // Keep Authorization header current for private channel auth
  const config = pusherInstance.config as { auth?: { headers?: Record<string, string> } };
  if (config.auth?.headers) {
    config.auth.headers.Authorization = `Bearer ${token}`;
  }

  return pusherInstance;
}

export function disconnectReverb() {
  channelRegistry.clear();

  if (pusherInstance) {
    pusherInstance.disconnect();
    pusherInstance = null;
  }

  setConnectionStatus("disconnected");
}

export function getConnectionStatus(): ConnectionStatus {
  return connectionStatus;
}

export function subscribeConnectionStatus(
  listener: (status: ConnectionStatus) => void
) {
  connectionListeners.add(listener);
  listener(connectionStatus);
  return () => {
    connectionListeners.delete(listener);
  };
}

/**
 * Subscribe to a private channel with ref-counting so multiple hooks
 * can share `operations.dashboard` without tearing each other down.
 */
export function subscribePrivateChannel(channelName: string): Channel {
  const key = channelName.startsWith("private-")
    ? channelName
    : `private-${channelName}`;

  const existing = channelRegistry.get(key);
  if (existing) {
    existing.refCount += 1;
    return existing.channel;
  }

  const pusher = getReverb();
  const channel = pusher.subscribe(key);
  channelRegistry.set(key, { channel, refCount: 1 });
  return channel;
}

export function unsubscribePrivateChannel(channelName: string) {
  const key = channelName.startsWith("private-")
    ? channelName
    : `private-${channelName}`;

  const existing = channelRegistry.get(key);
  if (!existing) return;

  existing.refCount -= 1;
  if (existing.refCount > 0) return;

  channelRegistry.delete(key);
  pusherInstance?.unsubscribe(key);
}
