<script lang="ts">
  import { logout } from "../../editor/api.ts";
  import { getSettings } from "../context.ts";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";
  import Row from "../shell/Row.svelte";

  const ctx = getSettings();
  let busy = $state(false);

  async function signOut() {
    busy = true;
    await logout().catch(() => {});
    location.assign("/");
  }
</script>

<Page id="account">
  <Group title="Session">
    <Row label="Signed in" hint="on this browser, for 30 days or until you sign out">
      <button type="button" class="s-btn" disabled={busy} onclick={signOut}>Sign out</button>
    </Row>
  </Group>
  <Group title="Discord">
    <Row
      label="Sign in with Discord"
      hint={ctx.state.login.discord
        ? "on: only the Discord IDs in HOME_ADMIN_DISCORD_IDS become admin; the site reads your ID and nothing else"
        : "off: set HOME_DISCORD_CLIENT_ID, HOME_DISCORD_CLIENT_SECRET and HOME_ADMIN_DISCORD_IDS on the server"}
    >
      <span class="s-pill" class:s-pill--ok={ctx.state.login.discord} class:s-pill--warn={!ctx.state.login.discord}
        >{ctx.state.login.discord ? "on" : "off"}</span
      >
    </Row>
  </Group>
  <Group title="Recovery password">
    <Row
      label="Password sign-in"
      hint={ctx.state.login.password
        ? "on, for when Discord is down; clear HOME_ADMIN_PASSWORD_HASH to turn it off"
        : "off; to set one, run `bun run hash-password` and put the hash in HOME_ADMIN_PASSWORD_HASH"}
    >
      <span class="s-pill" class:s-pill--ok={!ctx.state.login.password} class:s-pill--warn={ctx.state.login.password}
        >{ctx.state.login.password ? "on" : "off"}</span
      >
    </Row>
    <Row label="Wrong guesses" hint="5 wrong tries from one address, or 30 in total, lock sign-in for 15 minutes" />
  </Group>
</Page>
