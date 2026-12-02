import type { FreeGame } from "../../../shared/feeds.ts";
import { getJson, type ProviderContext } from "../types.ts";

// GOG games discounted to nothing (free to keep), from GOG's catalog API.

const URL =
  "https://catalog.gog.com/v1/catalog?limit=20&price=between:0,0&discounted=eq:true&productType=in:game&order=desc:trending&countryCode=US&currencyCode=USD&locale=en-US";

interface Product {
  id?: string;
  title?: string;
  storeLink?: string;
  coverHorizontal?: string;
  price?: { base?: string; finalMoney?: { amount?: string } } | null;
}

export interface GogAnswer {
  products?: Product[];
}

export function parseGog(answer: GogAnswer): FreeGame[] {
  return (answer.products ?? [])
    .filter((p) => p.title && Number(p.price?.finalMoney?.amount ?? "1") === 0)
    .map((p) => ({
      store: "gog" as const,
      id: p.id ?? p.title ?? "",
      name: p.title ?? "",
      cover: p.coverHorizontal?.startsWith("https://") ? p.coverHorizontal : "",
      url: p.storeLink?.startsWith("https://www.gog.com/") ? p.storeLink : "https://www.gog.com/",
      worth: p.price?.base ?? null,
      start: null,
      end: null,
      upcoming: false,
    }));
}

export async function gogFree(ctx: ProviderContext): Promise<FreeGame[]> {
  return parseGog(await getJson<GogAnswer>(ctx, "GOG", URL));
}
