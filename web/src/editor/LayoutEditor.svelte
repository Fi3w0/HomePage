<script lang="ts">
  import type { Board, Feed, Widget } from "../../../shared/api.ts";
  import { defaultOptions, WIDGET_BY_TYPE, type WidgetType } from "../../../shared/widgets.ts";
  import WidgetFrame from "../board/WidgetFrame.svelte";
  import { tile } from "../../../shared/tile.ts";
  import EditBar from "./EditBar.svelte";
  import "./editor.css";
  import { type Metrics, place, spotFor, steps } from "./grid.ts";
  import { isTyping, undoKeys } from "./keys.ts";
  import { type Box, layoutOp, newId, type Op } from "./ops.ts";
  import { EditSession, type StateStore } from "./session.svelte.ts";

  // The board in edit mode: every widget at its stored position (private ones
  // included, no hole closing) with a handle to drag, resize, hide or remove it.
  let {
    board,
    widgets,
    feeds,
    columns,
    store,
    onDone,
  }: {
    board: Board;
    widgets: Widget[];
    feeds: Record<string, Feed>;
    columns: number;
    store: StateStore;
    onDone: () => void;
  } = $props();

  // The store object never changes; going through it keeps the latest state.
  const session = new EditSession({
    get: () => store.get(),
    set: (s) => store.set(s),
    reload: () => store.reload(),
  });
  let grid = $state<HTMLElement>();

  interface Drag {
    id: string;
    mode: "move" | "resize";
    x: number;
    y: number;
    from: Box;
    metrics: Metrics;
    preview: Box[];
  }
  let drag = $state<Drag | null>(null);

  const box = ({ id, x, y, w, h }: Box): Box => ({ id, x, y, w, h });
  const typeOf = (w: Widget) => WIDGET_BY_TYPE.get(w.type);
  const labelOf = (w: Widget) => typeOf(w)?.label ?? w.type;

  const shown = $derived.by(() => {
    const preview = drag?.preview;
    if (!preview) return widgets;
    const at = new Map(preview.map((b) => [b.id, b]));
    return widgets.map((w) => ({ ...w, ...at.get(w.id) }));
  });

  const area = (w: Box) => `grid-column: ${w.x + 1} / span ${w.w}; grid-row: ${w.y + 1} / span ${w.h}`;

  function metrics(el: HTMLElement): Metrics {
    const r = el.getBoundingClientRect();
    const css = getComputedStyle(el);
    return {
      left: r.left,
      top: r.top,
      width: r.width,
      columns,
      rowHeight: Number.parseFloat(css.gridAutoRows) || 40,
      gap: Number.parseFloat(css.columnGap) || 0,
    };
  }

  function target(from: Box, mode: Drag["mode"], cols: number, rows: number): Box {
    return mode === "move"
      ? { ...from, x: from.x + cols, y: from.y + rows }
      : { ...from, w: from.w + cols, h: from.h + rows };
  }

  function layoutFor(w: Widget, to: Box): Box[] {
    return place(widgets.map(box), to, columns, typeOf(w)?.minSize ?? { w: 1, h: 1 });
  }

  function commit(w: Widget, mode: Drag["mode"], after: Box[]) {
    const op = layoutOp(board.id, widgets, after);
    if (op) session.change(`${mode === "move" ? "Move" : "Resize"} ${labelOf(w)}`, [op]);
  }

  function start(e: PointerEvent, w: Widget, mode: Drag["mode"]) {
    if (e.button !== 0 || !grid) return;
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag = { id: w.id, mode, x: e.clientX, y: e.clientY, from: box(w), metrics: metrics(grid), preview: widgets.map(box) };
  }

  function move(e: PointerEvent, w: Widget) {
    if (!drag || drag.id !== w.id) return;
    const s = steps(drag.metrics, e.clientX - drag.x, e.clientY - drag.y);
    drag.preview = layoutFor(w, target(drag.from, drag.mode, s.cols, s.rows));
  }

  function end(w: Widget) {
    if (!drag || drag.id !== w.id) return;
    const { mode, preview } = drag;
    drag = null;
    commit(w, mode, preview);
  }

  const ARROWS: Record<string, [number, number]> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };

  function nudge(e: KeyboardEvent, w: Widget, resize = e.shiftKey) {
    const dir = ARROWS[e.key];
    if (!dir) return;
    e.preventDefault();
    const mode = resize ? "resize" : "move";
    commit(w, mode, layoutFor(w, target(box(w), mode, dir[0], dir[1])));
  }

  function add(type: WidgetType) {
    const widget: Widget = {
      id: newId(),
      boardId: board.id,
      type: type.type,
      ...spotFor(widgets, type.size, columns),
      options: defaultOptions(type),
      tokens: {},
      private: !!type.privateByDefault,
    };
    session.change(`Add ${type.label}`, [{ kind: "add", widget }]);
    requestAnimationFrame(() =>
      document.querySelector(`[data-edit="${widget.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }

  function remove(w: Widget) {
    const rest = widgets.filter((o) => o.id !== w.id);
    const ops: Op[] = [{ kind: "remove", widget: w }];
    // The others re-tile into its space, like closing a window in a tiling WM.
    const closed = layoutOp(board.id, rest, tile(widgets.map(box), new Set([w.id]), columns));
    if (closed) ops.push(closed);
    session.change(`Remove ${labelOf(w)}`, ops);
  }

  function togglePrivate(w: Widget) {
    session.change(`${w.private ? "Show" : "Hide"} ${labelOf(w)}`, [
      { kind: "widget", id: w.id, before: { private: w.private }, after: { private: !w.private } },
    ]);
  }

  function onKey(e: KeyboardEvent) {
    if (isTyping(e)) return;
    const undo = undoKeys(e);
    if (undo) {
      e.preventDefault();
      if (undo === "undo") session.undo();
      else session.redo();
    } else if (e.key === "Escape" && !drag) onDone();
  }
</script>

<svelte:window onkeydown={onKey} />

<EditBar {board} {session} onAdd={add} {onDone} />
<div class="grid grid--editing" bind:this={grid}>
  {#each shown as widget (widget.id)}
    <WidgetFrame {widget} feed={feeds[widget.id]} />
    <div
      class="edit"
      class:edit--active={drag?.id === widget.id}
      class:edit--private={widget.private}
      style={area(widget)}
      data-edit={widget.id}
      role="group"
      aria-label="{labelOf(widget)}, {widget.w} by {widget.h}"
    >
      <button
        type="button"
        class="edit__move"
        aria-label="Move {labelOf(widget)}: drag, or arrow keys (Shift+arrows resizes)"
        onpointerdown={(e) => start(e, widget, "move")}
        onpointermove={(e) => move(e, widget)}
        onpointerup={() => end(widget)}
        onpointercancel={() => end(widget)}
        onkeydown={(e) => nudge(e, widget)}
      ></button>
      <span class="edit__name">
        {labelOf(widget)}
        <span class="edit__size">{widget.w}×{widget.h}</span>
        {#if widget.private}<span class="edit__flag">private</span>{/if}
      </span>
      <span class="edit__tools">
        <button type="button" class="edit__tool" onclick={() => togglePrivate(widget)}
          >{widget.private ? "make public" : "make private"}</button
        >
        <a class="edit__tool" href="/settings/widget/{encodeURIComponent(widget.id)}">settings</a>
        <button type="button" class="edit__tool edit__tool--danger" onclick={() => remove(widget)}>remove</button>
      </span>
      <button
        type="button"
        class="edit__resize"
        aria-label="Resize {labelOf(widget)}"
        onpointerdown={(e) => start(e, widget, "resize")}
        onpointermove={(e) => move(e, widget)}
        onpointerup={() => end(widget)}
        onpointercancel={() => end(widget)}
        onkeydown={(e) => nudge(e, widget, true)}
      ></button>
    </div>
  {:else}
    <p class="board__empty">This board has no widgets yet. Add one from the bar above.</p>
  {/each}
</div>
