import { describe, expect, test } from "bun:test";
import type { FreeGame } from "../../shared/feeds.ts";
import { readEnv } from "../env.ts";
import { parseEpic } from "./freegames/epic.ts";
import { parseGog } from "./freegames/gog.ts";
import { parseSteam } from "./freegames/steam.ts";
import { freegames, orderGames } from "./freegames.ts";
import type { ProviderContext } from "./types.ts";

// Trimmed from real store search rows (2026-12-02): one free, one only discounted.
const STEAM_ROW = (appid: number, title: string, final: number, discount: number) => `
  <a href="https://store.steampowered.com/app/${appid}/Some_Game/?snr=1_7_7"
   data-ds-appid="${appid}" class="search_result_row">
    <div class="search_capsule"><img src="https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}/capsule_231x87.jpg?t=1" ></div>
    <span class="title">${title}</span>
    <div class="search_price_discount_combined" data-price-final="${final}">
      <div class="discount_block" data-price-final="${final}" data-discount="${discount}">
        <div class="discount_prices"><div class="discount_original_price">$13.99</div><div class="discount_final_price">Free</div></div>
      </div>
    </div>
  </a>`;

// Shape of Epic's freeGamesPromotions answer (2026-12-02), trimmed.
const offer = (start: string, end: string, pct = 0) => ({
  promotionalOffers: [{ startDate: start, endDate: end, discountSetting: { discountPercentage: pct } }],
});
const EPIC = {
  data: {
    Catalog: {
      searchStore: {
        elements: [
          {
            id: "a",
            title: "Bread and Fred",
            offerMappings: [{ pageSlug: "bread-and-fred", pageType: "productHome" }],
            keyImages: [
              { type: "Thumbnail", url: "https://cdn1.epicgames.com/thumb.jpg" },
              { type: "OfferImageWide", url: "https://cdn1.epicgames.com/wide.jpg" },
            ],
            price: { totalPrice: { fmtPrice: { originalPrice: "$14.99" } } },
            promotions: {
              promotionalOffers: [offer("2026-11-26T16:00:00.000Z", "2026-12-03T16:00:00.000Z")],
              upcomingPromotionalOffers: [],
            },
          },
          {
            id: "b",
            title: "Strange Antiquities",
            productSlug: "strange-antiquities",
            keyImages: [],
            promotions: {
              promotionalOffers: [],
              upcomingPromotionalOffers: [offer("2026-12-03T16:00:00.000Z", "2026-12-10T16:00:00.000Z")],
            },
          },
          {
            id: "c",
            title: "Only on sale",
            promotions: {
              promotionalOffers: [offer("2026-11-26T16:00:00.000Z", "2026-12-03T16:00:00.000Z", 50)],
            },
          },
          { id: "d", title: "No promotion", promotions: null },
        ],
      },
    },
  },
};

const NOW = Date.parse("2026-12-02T12:00:00Z");

describe("free games", () => {
  test("steam: only rows discounted all the way to nothing", () => {
    const html = `<!-- List Items -->${STEAM_ROW(1, "Free &amp; Clear", 0, 100)}${STEAM_ROW(2, "Cheap", 279, 80)}`;
    expect(parseSteam(html)).toEqual([
      {
        store: "steam",
        id: "1",
        name: "Free & Clear",
        cover: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1/capsule_231x87.jpg?t=1",
        url: "https://store.steampowered.com/app/1",
        worth: "$13.99",
        start: null,
        end: null,
        upcoming: false,
      },
    ]);
    expect(parseSteam("")).toEqual([]);
  });

  test("epic: free now and announced, not plain sales", () => {
    const games = parseEpic(EPIC, NOW);
    expect(games.map((g) => [g.name, g.upcoming, g.url, g.cover, g.worth])).toEqual([
      [
        "Bread and Fred",
        false,
        "https://store.epicgames.com/p/bread-and-fred",
        "https://cdn1.epicgames.com/wide.jpg",
        "$14.99",
      ],
      ["Strange Antiquities", true, "https://store.epicgames.com/p/strange-antiquities", "", null],
    ]);
    expect(games[0]?.end).toBe(Date.parse("2026-12-03T16:00:00.000Z"));
    // Once the window closes, it's gone.
    expect(parseEpic(EPIC, Date.parse("2026-12-11T00:00:00Z"))).toEqual([]);
  });

  test("gog: only products that cost nothing now", () => {
    const games = parseGog({
      products: [
        {
          id: "1",
          title: "Free One",
          storeLink: "https://www.gog.com/en/game/free_one",
          coverHorizontal: "https://images.gog-statics.com/x.png",
          price: { base: "$9.99", finalMoney: { amount: "0.00" } },
        },
        { id: "2", title: "Sale", price: { base: "$9.99", finalMoney: { amount: "1.49" } } },
      ],
    });
    expect(games.map((g) => [g.name, g.worth, g.url])).toEqual([
      ["Free One", "$9.99", "https://www.gog.com/en/game/free_one"],
    ]);
  });

  test("free now first, ending soonest; then what's next", () => {
    const g = (name: string, upcoming: boolean, start: number | null, end: number | null): FreeGame => ({
      store: "epic",
      id: name,
      name,
      cover: "",
      url: "",
      worth: null,
      start,
      end,
      upcoming,
    });
    const order = orderGames([
      g("later", true, 5, 9),
      g("no end", false, null, null),
      g("soon", false, 1, 2),
    ]);
    expect(order.map((x) => x.name)).toEqual(["soon", "no end", "later"]);
  });

  test("stores follow the settings, and one failing store doesn't empty the card", async () => {
    const calls: string[] = [];
    const fakeFetch = (async (input: string | URL | Request) => {
      const url = String(input);
      calls.push(new URL(url).host);
      if (url.includes("gog.com")) return new Response("down", { status: 503 });
      if (url.includes("epicgames")) return Response.json(EPIC);
      return Response.json({ results_html: STEAM_ROW(1, "Free", 0, 100) });
    }) as typeof fetch;
    const ctx: ProviderContext = { env: readEnv({}), signal: new AbortController().signal, fetch: fakeFetch };

    const all = await freegames.fetch({}, ctx);
    expect(all.games.map((x) => x.store).sort()).toEqual(["epic", "epic", "steam"]);

    calls.length = 0;
    const steamOnly = await freegames.fetch({ epic: false, gog: false }, ctx);
    expect(steamOnly.games.map((x) => x.name)).toEqual(["Free"]);
    expect(calls).toEqual(["store.steampowered.com"]);

    const noNext = await freegames.fetch({ steam: false, gog: false, upcoming: false }, ctx);
    expect(noNext.games.every((x) => !x.upcoming)).toBe(true);

    await expect(freegames.fetch({ steam: false, epic: false }, ctx)).rejects.toThrow("GOG");
    await expect(freegames.fetch({ steam: false, epic: false, gog: false }, ctx)).rejects.toThrow(
      "Pick at least one store",
    );
  });
});
