<script lang="ts">
  import Select from "../controls/Select.svelte";
  import TextInput from "../controls/TextInput.svelte";
  import { getSettings } from "../context.ts";
  import { settingsOp } from "../edits.ts";
  import OptionForm from "../forms/OptionForm.svelte";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";
  import Row from "../shell/Row.svelte";

  const ctx = getSettings();
  const s = $derived(ctx.state);
  const clocks = $derived(s.widgets.filter((w) => w.type === "clock"));
  const boardName = (id: string) => s.boards.find((b) => b.id === id)?.name ?? id;
</script>

<Page id="identity" onRestore={() => ctx.session.change("Restore identity", [settingsOp(s, { title: "home" })])}>
  <Group title="Page">
    <Row label="Title" hint="the browser tab; other boards add their name" id="title">
      <TextInput
        id="title"
        label="Title"
        value={s.settings.title}
        maxLength={60}
        onchange={(v) => ctx.session.change("Title", [settingsOp(ctx.state, { title: v.trim() || "home" })], "title")}
      />
    </Row>
    <Row label="Start board" hint="what / opens" id="start">
      <Select
        id="start"
        label="Start board"
        value={s.settings.startBoard}
        choices={s.boards.map((b) => ({ value: b.id, label: b.name }))}
        onchange={(v) => ctx.session.change("Start board", [settingsOp(s, { startBoard: v })])}
      />
    </Row>
  </Group>

  {#each clocks as w (w.id)}
    <Group title={s.boards.length > 1 ? `Greeting · ${boardName(w.boardId)}` : "Greeting"}>
      <OptionForm widget={w} only={["name", "note", "greeting"]} />
    </Group>
  {/each}
</Page>
