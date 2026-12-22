// Signing in where the builder's cookie can't reach: the session link (rules-api session-link.php).
// The app gets a code, the person confirms it at the builder's Connect page, and the app keeps a
// session of its own in this origin's localStorage, sent as the X-WS-Session header by every
// platform client made with sessionClientOptions. Used by the Owlbear extension (whose windows and
// background pages share it) and the Foundry system (from the Foundry server's own address).
// Browser only (window, localStorage); no framework.
import { SESSION_LINK_HANDOFF, type PlatformClient, type PlatformClientOptions } from "./platformClient";

const KEY = "whisperspace.session.v1";
const CHANGED = "whisperspace-session-changed";
export const BUILDER_CONNECT_URL = `${SESSION_LINK_HANDOFF.builderOrigin}/connect`;

/** Opens the builder's confirm page in a tab that can ask this window for the code (not noopener). */
export function openConnectPage(): Window | null {
  try {
    return window.open(BUILDER_CONNECT_URL, "_blank");
  } catch {
    return null;
  }
}

/** Answers the confirm page's "ready" with `code` (SESSION_LINK_HANDOFF) until the returned stop is called. */
function handOverCode(code: string): () => void {
  const onMessage = (e: MessageEvent) => {
    if (e.origin !== SESSION_LINK_HANDOFF.builderOrigin || !e.source) return;
    if ((e.data as { type?: unknown } | null)?.type !== SESSION_LINK_HANDOFF.ready) return;
    (e.source as Window).postMessage({ type: SESSION_LINK_HANDOFF.code, code }, SESSION_LINK_HANDOFF.builderOrigin);
  };
  window.addEventListener("message", onMessage);
  return () => window.removeEventListener("message", onMessage);
}

export function getSessionToken(): string | null {
  try {
    return window.localStorage.getItem(KEY) || null;
  } catch {
    return null;
  }
}

export function setSessionToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(KEY, token);
    else window.localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the cookie (if any) is all there is.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/**
 * The character API sends credentials (the builder's cookie) only to our own sites; anywhere else
 * (a Foundry server at its owner's address) asking for them would fail CORS, and only the session
 * header counts there.
 */
export function characterCredentials(origin = globalThis.location?.origin ?? ""): RequestCredentials {
  return /^https:\/\/([a-z0-9-]+\.)?whisperspace\.com$/.test(origin) ? "include" : "omit";
}

/** Options every platform client in the extension is made with. */
export const sessionClientOptions: Pick<PlatformClientOptions, "sessionToken" | "credentials"> = {
  sessionToken: getSessionToken,
  credentials: characterCredentials(),
};

/** Calls back when this or another of the extension's windows signs in or out. */
export function onSessionChange(cb: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) cb();
  };
  window.addEventListener(CHANGED, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGED, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export type SessionLinkState =
  | { step: "idle" }
  | { step: "waiting"; code: string }
  | { step: "done"; email: string }
  | { step: "failed"; message: string };

/**
 * Runs the session link: opens the builder's confirm page (a window opened now, while the click
 * still counts, then sent there), hands it the code when it asks, reports progress, and stores the
 * session once the person confirms. Resolves when it ends; `cancelled()` stops polling.
 */
export async function runSessionLink(
  client: PlatformClient,
  onState: (state: SessionLinkState) => void,
  cancelled: () => boolean,
  opts: { app?: "foundry" } = {}
): Promise<void> {
  let popup: Window | null = null;
  try {
    popup = window.open("about:blank", "_blank");
  } catch {
    popup = null;
  }
  let stopHandOver = () => {};
  try {
    const start = await client.startSessionLink(opts.app ? { app: opts.app } : undefined);
    stopHandOver = handOverCode(start.code);
    if (popup && !popup.closed) {
      try {
        popup.location.href = BUILDER_CONNECT_URL;
      } catch {
        // The link stays on screen to open by hand.
      }
    }
    onState({ step: "waiting", code: start.code });
    const until = Date.parse(start.expiresAt) || Date.now() + 600_000;
    while (!cancelled() && Date.now() < until) {
      await new Promise((r) => setTimeout(r, 2000));
      if (cancelled()) return;
      const poll = await client.pollSessionLink(start.pollToken).catch(() => ({ status: "pending" as const }));
      if (poll.status === "approved") {
        setSessionToken(poll.token);
        onState({ step: "done", email: poll.user.email });
        return;
      }
      if (poll.status !== "pending") break;
    }
    if (!cancelled()) onState({ step: "failed", message: "The code expired. Press Sign in for a new one." });
  } catch (err) {
    try {
      popup?.close();
    } catch {
      // ignore
    }
    onState({ step: "failed", message: `Couldn't start signing in: ${err instanceof Error ? err.message : String(err)}` });
  } finally {
    stopHandOver();
  }
}

/** Signs this browser out here (this Owlbear or Foundry; the builder stays signed in). */
export async function signOutHere(client: PlatformClient): Promise<void> {
  if (getSessionToken()) await client.logout().catch(() => null);
  setSessionToken(null);
}
