import { expect, test } from "bun:test";
import { destination } from "./search.ts";

test("bangs, with or without the !", () => {
  expect(destination("gh svelte", "duckduckgo", true).url).toBe("https://github.com/search?q=svelte");
  expect(destination("!yt lo fi", "duckduckgo", true).url).toBe(
    "https://www.youtube.com/results?search_query=lo%20fi",
  );
});

test("bangs off searches the whole text", () => {
  expect(destination("gh svelte", "brave", false).url).toBe("https://search.brave.com/search?q=gh%20svelte");
});

test("an unknown first word is a normal search", () => {
  expect(destination("how to cook", "duckduckgo", true).kind).toBe("search");
});

test("addresses open directly", () => {
  expect(destination("github.com/Fi3w0", "google", true).url).toBe("https://github.com/Fi3w0");
  expect(destination("localhost:5173", "google", true).url).toBe("http://localhost:5173");
  expect(destination("http://10.0.0.2:8080/x", "google", true).url).toBe("http://10.0.0.2:8080/x");
});
