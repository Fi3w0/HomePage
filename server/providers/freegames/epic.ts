import type { FreeGame } from "../../../shared/feeds.ts";
import { getJson, type ProviderContext } from "../types.ts";

// Epic's weekly free games, now and next. The plain host didn't resolve from
// every network, so this uses Epic's IPv4 host for the same backend.

const URL =
  "https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US";

interface Offer {
  startDate?: string;
  endDate?: string;
  discountSetting?: { discountPercentage?: number };
}

interface Element {
  id?: string;
  title?: string;
  productSlug?: string | null;
  urlSlug?: string;
  offerMappings?: { pageSlug?: string; pageType?: string }[] | null;
  catalogNs?: { mappings?: { pageSlug?: string; pageType?: string }[] | null };
  keyImages?: { type?: string; url?: string }[];
  price?: { totalPrice?: { fmtPrice?: { originalPrice?: string } } };
  promotions?: {
    promotionalOffers?: { promotionalOffers?: Offer[] }[];
    upcomingPromotionalOffers?: { promotionalOffers?: Offer[] }[];
  } | null;
}

export interface EpicAnswer {
  data?: { Catalog?: { searchStore?: { elements?: Element[] } } };
}

// Free means the offer takes the price to 0% of itself.
const freeOffer = (groups?: { promotionalOffers?: Offer[] }[]) =>
  (groups ?? [])
    .flatMap((g) => g.promotionalOffers ?? [])
    .find((o) => o.discountSetting?.discountPercentage === 0);

const time = (iso?: string) => {
  const t = iso ? Date.parse(iso) : Number.NaN;
  return Number.isFinite(t) ? t : null;
};

function slugOf(e: Element): string | undefined {
  const page = [...(e.offerMappings ?? []), ...(e.catalogNs?.mappings ?? [])].find(
    (m) => m.pageType === "productHome" && m.pageSlug,
  );
  return page?.pageSlug ?? e.productSlug?.replace(/\/home$/, "") ?? undefined;
}

const IMAGE_ORDER = ["OfferImageWide", "DieselStoreFrontWide", "Thumbnail", "OfferImageTall"];

export function parseEpic(answer: EpicAnswer, now = Date.now()): FreeGame[] {
  const games: FreeGame[] = [];
  for (const e of answer.data?.Catalog?.searchStore?.elements ?? []) {
    const current = freeOffer(e.promotions?.promotionalOffers);
    const later = freeOffer(e.promotions?.upcomingPromotionalOffers);
    const offer = current ?? later;
    if (!offer || !e.title) continue;
    const end = time(offer.endDate);
    if (end !== null && end <= now) continue;
    const image = IMAGE_ORDER.map((t) => e.keyImages?.find((k) => k.type === t)?.url).find(Boolean);
    const slug = slugOf(e);
    const worth = e.price?.totalPrice?.fmtPrice?.originalPrice;
    games.push({
      store: "epic",
      id: e.id ?? e.title,
      name: e.title,
      cover: image?.startsWith("https://") ? image : "",
      url: slug ? `https://store.epicgames.com/p/${slug}` : "https://store.epicgames.com/free-games",
      worth: worth && worth !== "0" ? worth : null,
      start: time(offer.startDate),
      end,
      upcoming: !current,
    });
  }
  return games;
}

export async function epicFree(ctx: ProviderContext): Promise<FreeGame[]> {
  return parseEpic(await getJson<EpicAnswer>(ctx, "Epic", URL));
}
