<script lang="ts">
  import { pause } from "./pause.ts";

  // A list of strings edited as lines of text: one item per line.
  let {
    value,
    onchange,
    label,
    id,
    maxItems,
    placeholder = "",
  }: {
    value: string[];
    onchange: (value: string[]) => void;
    label: string;
    id?: string;
    maxItems: number;
    placeholder?: string;
  } = $props();

  let draft = $state("");
  let focused = $state(false);
  $effect.pre(() => {
    const v = value.join("\n");
    if (!focused) draft = v;
  });

  const items = (text: string) =>
    text
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  const count = $derived(items(draft).length);

  const save = pause((text: string) => {
    const next = items(text).slice(0, maxItems);
    if (next.join("\n") !== value.join("\n")) onchange(next);
  });
</script>

<span class="s-list">
  <textarea
    class="s-input s-input--area"
    {id}
    aria-label="{label}, one per line"
    placeholder={placeholder || "one per line"}
    rows={Math.min(10, Math.max(3, count + 1))}
    value={draft}
    oninput={(e) => {
      draft = e.currentTarget.value;
      save.push(draft);
    }}
    onfocus={() => (focused = true)}
    onblur={() => {
      focused = false;
      save.flush();
    }}
  ></textarea>
  <span class="s-list__count" class:s-list__count--over={count > maxItems}>{count} / {maxItems}</span>
</span>
