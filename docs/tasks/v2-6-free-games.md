# Free games widget

Status: done locally, waiting for Fiw's OK to deploy
Updated: 2026-12-02

Goal: a "free games" card listing games that are free to keep right now on Steam, Epic and GOG, each store switchable in the widget's settings (all on by default), plus Epic's next free games.
Where: `server/providers/freegames.ts` and `server/providers/freegames/` (one parser per store), `shared/feeds.ts`, `shared/widgets.ts`, `web/src/widgets/FreeGames.svelte`, `web/src/fronts/base/widgets/lists.css`, demo fixture.
Check: parsers tested on real response shapes; DEMO screenshot; live data once deployed.
Out: GamerPower and other third-party key giveaways (Fiw picked Steam, Epic, GOG only); itch.io.

## Decisions (Fiw, 2026-12-02)

- Stores: Steam, Epic, GOG, each a setting. Fiw mostly cares about Steam, but visitors may want the others.
- Look: compact rows (small cover, name, store, time left), like the wishlist.

## Sources (checked 2026-12-02)

- Steam: store search `search/results/?maxprice=free&specials=1&category1=998&infinite=1` (JSON with `results_html`). Rows carry appid, title, capsule image, original price and `data-price-final`. Steam's `IStoreQueryService/Query` ignored the discount filter, so it's not used. No end date in the search.
- Epic: `store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions` (the non-ipv4 host didn't resolve from the Mac). Offers with `discountPercentage: 0` are free; current and upcoming windows have start and end dates.
- GOG: `catalog.gog.com/v1/catalog?price=between:0,0&discounted=eq:true&productType=in:game`.

## Result

- Provider `freegames` (`server/providers/freegames.ts`, parsers in `server/providers/freegames/`), 30 min cache; one store failing leaves the others on the card.
- Widget "Free games": compact rows (cover, name, usual price struck, store, "ends 1d" / "in 23h" / "free"); announced games greyed. Switches: Steam, Epic Games, GOG, Show what's next (all on).
- Verified: parser and provider tests (`server/providers/freegames.test.ts`), live run against the real stores (Epic: Bread and Fred, Firestone now, Strange Antiquities next; Steam and GOG had none on 2026-12-02), DEMO screenshot.
- Not verified: Epic store links open in a browser (curl gets Epic's bot check, 403); the slugs come from Epic's own page mappings.
- The widget isn't on the live board: add it from settings (widgets) or the layout editor.
