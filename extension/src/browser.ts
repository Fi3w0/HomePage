// The slice of the WebExtension API this extension uses, typed here so the repo
// needs no extra packages. Firefox exposes promise-based `browser`, Chrome's
// Manifest V3 `chrome` returns promises too; both have the same shape for these calls.

export interface HistoryItem {
  url?: string;
  title?: string;
  visitCount?: number;
  lastVisitTime?: number;
}

export interface MessageSender {
  url?: string;
  origin?: string;
}

interface ContentScript {
  id: string;
  matches: string[];
  js: string[];
  allFrames?: boolean;
  runAt?: "document_start" | "document_end" | "document_idle";
}

export interface WebExtension {
  runtime: {
    id: string;
    getURL(path: string): string;
    getManifest(): { version: string };
    openOptionsPage(): Promise<void>;
    sendMessage(message: unknown): Promise<unknown>;
    onMessage: {
      addListener(
        fn: (
          message: unknown,
          sender: MessageSender,
          reply: (answer: unknown) => void,
        ) => boolean | undefined,
      ): void;
    };
    onInstalled: { addListener(fn: () => void): void };
    onStartup: { addListener(fn: () => void): void };
  };
  storage: {
    sync: { get(keys: string | null): Promise<Record<string, unknown>>; set(items: object): Promise<void> };
    onChanged: { addListener(fn: () => void): void };
  };
  permissions: {
    request(p: { origins: string[] }): Promise<boolean>;
    contains(p: { origins: string[] }): Promise<boolean>;
    onAdded: { addListener(fn: () => void): void };
    onRemoved: { addListener(fn: () => void): void };
  };
  history: {
    search(q: { text: string; maxResults?: number; startTime?: number }): Promise<HistoryItem[]>;
  };
  topSites: { get(): Promise<{ url: string; title?: string }[]> };
  scripting: {
    registerContentScripts(scripts: ContentScript[]): Promise<void>;
    unregisterContentScripts(filter?: { ids: string[] }): Promise<void>;
    getRegisteredContentScripts(filter?: { ids: string[] }): Promise<ContentScript[]>;
  };
}

const scope = globalThis as unknown as { browser?: WebExtension; chrome?: WebExtension };

export const api = (scope.browser ?? scope.chrome) as WebExtension;
