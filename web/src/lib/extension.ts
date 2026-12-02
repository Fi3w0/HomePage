import {
  type Answer,
  EXT,
  type ExtensionMessage,
  type Features,
  PAGE,
  type PageMessage,
  type Request,
} from "../../../shared/extension.ts";

// The page's side of the companion extension bridge (see shared/extension.ts).
// Without the extension every call resolves to null and the board works as before.

const pending = new Map<number, (answer: Answer) => void>();
let next = 0;
let listening = false;

function listen() {
  if (listening) return;
  listening = true;
  addEventListener("message", (e: MessageEvent) => {
    if (e.source !== window || e.origin !== location.origin) return;
    const msg = e.data as Partial<ExtensionMessage> | null;
    if (msg?.channel !== EXT || typeof msg.id !== "number" || !msg.answer) return;
    pending.get(msg.id)?.(msg.answer);
    pending.delete(msg.id);
  });
}

/** Sends one request to the extension; null if it doesn't answer in time. */
export function ask(request: Request, timeoutMs = 2500): Promise<Answer | null> {
  listen();
  const id = ++next;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      resolve(null);
    }, timeoutMs);
    pending.set(id, (answer) => {
      clearTimeout(timer);
      resolve(answer.kind === "error" ? null : answer);
    });
    window.postMessage({ channel: PAGE, id, request } satisfies PageMessage, location.origin);
  });
}

export interface ExtensionInfo {
  version: string;
  features: Features;
}

let hello: Promise<ExtensionInfo | null> | undefined;

/**
 * The extension's version and features, or null when it isn't installed. Asked
 * once per page; a miss is asked again next time, since Firefox wakes the
 * extension's background on demand and the first answer can be slow.
 */
export function extension(): Promise<ExtensionInfo | null> {
  hello ??= ask({ kind: "hello" }, 2000).then((a) => {
    if (a?.kind === "hello") return { version: a.version, features: a.features };
    hello = undefined;
    return null;
  });
  return hello;
}
