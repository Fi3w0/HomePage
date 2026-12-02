<script lang="ts">
  import { pause } from "./pause.ts";

  let {
    value,
    onchange,
    label,
    id,
    maxLength = 200,
    placeholder = "",
    multiline = false,
    type = "text",
  }: {
    value: string;
    onchange: (value: string) => void;
    label: string;
    id?: string;
    maxLength?: number;
    placeholder?: string;
    multiline?: boolean;
    type?: "text" | "url";
  } = $props();

  let draft = $state("");
  let focused = $state(false);
  // Outside changes (undo, another page) show up unless the field is being typed in.
  $effect.pre(() => {
    const v = value;
    if (!focused) draft = v;
  });

  const save = pause((v: string) => {
    if (v !== value) onchange(v);
  });
  const input = (e: Event) => {
    draft = (e.currentTarget as HTMLInputElement).value;
    save.push(draft);
  };
  const blur = () => {
    focused = false;
    save.flush();
  };
</script>

{#if multiline}
  <textarea
    class="s-input s-input--area"
    {id}
    aria-label={label}
    maxlength={maxLength}
    {placeholder}
    rows="4"
    value={draft}
    oninput={input}
    onfocus={() => (focused = true)}
    onblur={blur}
  ></textarea>
{:else}
  <input
    class="s-input"
    {id}
    {type}
    aria-label={label}
    maxlength={maxLength}
    {placeholder}
    value={draft}
    oninput={input}
    onfocus={() => (focused = true)}
    onblur={blur}
    onkeydown={(e) => e.key === "Enter" && save.flush()}
  />
{/if}
