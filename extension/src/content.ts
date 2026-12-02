import { EXT, type ExtensionMessage, readRequest } from "../../shared/extension.ts";
import { api } from "./browser.ts";

// Runs in HomePage's pages (and its frame in embed mode). Passes well-formed
// requests from the page to the background and posts the answers back. Only
// messages from this same window count.

addEventListener("message", (e: MessageEvent) => {
  if (e.source !== window) return;
  const msg = readRequest(e.data);
  if (!msg) return;
  void api.runtime
    .sendMessage(msg.request)
    .catch(() => ({ kind: "error", message: "extension unavailable" }))
    .then((answer) => {
      const reply = { channel: EXT, id: msg.id, answer } as ExtensionMessage;
      window.postMessage(reply, location.origin);
    });
});
