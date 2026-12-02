import { expect, test } from "bun:test";
import { cleanUrl, matchPattern, readSettings } from "./settings.ts";

test("cleanUrl takes domains, localhost and IPs, with or without a scheme", () => {
  expect(cleanUrl("home.example.com")).toBe("https://home.example.com/");
  expect(cleanUrl("localhost:3000")).toBe("http://localhost:3000/");
  expect(cleanUrl("192.168.1.20:3000")).toBe("http://192.168.1.20:3000/");
  expect(cleanUrl("203.0.113.7")).toBe("http://203.0.113.7/");
  expect(cleanUrl("homelab:8080/b/main")).toBe("http://homelab:8080/b/main");
  expect(cleanUrl("nas.local:3000")).toBe("http://nas.local:3000/");
  expect(cleanUrl("https://203.0.113.7:8443/")).toBe("https://203.0.113.7:8443/");
  expect(cleanUrl(" https://home.example.com/#x ")).toBe("https://home.example.com/");
});

test("cleanUrl refuses other schemes and credentials", () => {
  expect(cleanUrl("")).toBeNull();
  expect(cleanUrl("javascript:alert(1)")).toBeNull();
  expect(cleanUrl("ftp://example.com")).toBeNull();
  expect(cleanUrl("https://user:pw@example.com")).toBeNull();
});

test("matchPattern drops the port, which match patterns can't hold", () => {
  expect(matchPattern("http://192.168.1.20:3000/")).toBe("http://192.168.1.20/*");
  expect(matchPattern("https://home.example.com/b/x")).toBe("https://home.example.com/*");
});

test("readSettings fills in defaults", () => {
  expect(readSettings({ url: "localhost:3000", mode: "weird", history: false })).toEqual({
    url: "http://localhost:3000/",
    mode: "open",
    suggest: true,
    history: false,
    top: true,
    searches: true,
  });
});
