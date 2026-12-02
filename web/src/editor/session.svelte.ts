import type { State } from "../../../shared/api.ts";
import { ApiError, call } from "./api.ts";
import { History } from "./history.ts";
import { applyAll, type Op, requests } from "./ops.ts";

// One editing session: changes apply to the page at once, save in order in the
// background, and can be undone. A failed save reloads the server's state and
// clears the history, since it no longer matches what is stored.

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export interface StateStore {
  get(): State | null;
  set(state: State): void;
  reload(): Promise<void>;
}

export class EditSession {
  status = $state<SaveStatus>("idle");
  error = $state("");
  canUndo = $state(false);
  canRedo = $state(false);
  undoLabel = $state("");
  redoLabel = $state("");
  #history = new History();
  #queue: Promise<void> = Promise.resolve();
  #pending = 0;
  #store: StateStore;

  constructor(store: StateStore) {
    this.#store = store;
  }

  /** Applies and saves a change. Changes with the same key in quick succession undo as one. */
  change(label: string, ops: Op[], key?: string) {
    if (!ops.length) return;
    this.#history.push({ label, ops, key, at: Date.now() });
    this.#run(ops);
  }

  undo() {
    const ops = this.#history.undo();
    if (ops) this.#run(ops);
  }

  redo() {
    const ops = this.#history.redo();
    if (ops) this.#run(ops);
  }

  #sync() {
    this.canUndo = this.#history.canUndo;
    this.canRedo = this.#history.canRedo;
    this.undoLabel = this.#history.undoLabel;
    this.redoLabel = this.#history.redoLabel;
  }

  #run(ops: Op[]) {
    this.#sync();
    const state = this.#store.get();
    if (state) this.#store.set(applyAll(state, ops));
    this.status = "saving";
    this.#pending++;
    this.#queue = this.#queue
      .then(async () => {
        for (const req of ops.flatMap(requests)) await call(req);
      })
      .then(
        () => {
          if (--this.#pending === 0 && this.status === "saving") this.status = "saved";
        },
        (e: unknown) => {
          this.#pending--;
          this.#fail(e);
        },
      );
  }

  #fail(e: unknown) {
    if (e instanceof ApiError && e.status === 401) {
      location.assign(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    this.status = "error";
    this.error = e instanceof Error ? e.message : String(e);
    this.#history.clear();
    this.#sync();
    void this.#store.reload();
  }
}
