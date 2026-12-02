import type { Feed } from "../../../shared/api.ts";

export type Connection = "connecting" | "open" | "retrying";

/**
 * The board's live stream. Holds the latest feed per widget; calls onChanged
 * when the server says the board's setup changed (the caller reloads state and
 * connects again). EventSource reconnects by itself after a dropped connection.
 */
export class LiveFeeds {
  feeds = $state<Record<string, Feed>>({});
  connection = $state<Connection>("connecting");
  /** When the last feed event arrived, ms since epoch. */
  lastEvent = $state(0);
  #source: EventSource | null = null;

  connect(boardId: string, onChanged: () => void) {
    this.close();
    this.connection = "connecting";
    const source = new EventSource(`/api/live?board=${encodeURIComponent(boardId)}`);
    this.#source = source;
    source.onopen = () => {
      this.connection = "open";
    };
    source.onerror = () => {
      this.connection = "retrying";
    };
    source.addEventListener("feed", (e) => {
      const feed = JSON.parse((e as MessageEvent<string>).data) as Feed;
      this.feeds[feed.widgetId] = feed;
      this.lastEvent = Date.now();
    });
    source.addEventListener("changed", () => {
      this.close();
      onChanged();
    });
  }

  close() {
    this.#source?.close();
    this.#source = null;
  }
}
