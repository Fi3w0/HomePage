<script lang="ts">
  import { logout } from "../../editor/api.ts";
  import Group from "../shell/Group.svelte";
  import Page from "../shell/Page.svelte";
  import Row from "../shell/Row.svelte";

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
  <Group title="Password">
    <Row label="Where it lives" hint="only its hash is stored, in HOME_ADMIN_PASSWORD_HASH in the server's environment" />
    <Row label="Change it" hint="run `bun run hash-password` on the server, put the hash in .env and restart the container" />
    <Row label="Wrong guesses" hint="5 wrong tries from one address, or 30 in total, lock sign-in for 15 minutes" />
  </Group>
</Page>
