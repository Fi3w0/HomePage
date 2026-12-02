import type { Link, WidgetOptions } from "./widgets.ts";

// Typed readers for stored widget options, used by providers and widgets alike.
// Each falls back when the value is missing or has the wrong type.

export function str(options: WidgetOptions, key: string, fallback = ""): string {
  const v = options[key];
  return typeof v === "string" ? v.trim() : fallback;
}

export function num(options: WidgetOptions, key: string, fallback: number): number {
  const v = options[key];
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

export function bool(options: WidgetOptions, key: string, fallback: boolean): boolean {
  const v = options[key];
  return typeof v === "boolean" ? v : fallback;
}

export function strings(options: WidgetOptions, key: string): string[] {
  const v = options[key];
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

export function links(options: WidgetOptions, key: string): Link[] {
  const v = options[key];
  if (!Array.isArray(v)) return [];
  return v.filter(
    (l): l is Link =>
      !!l && typeof l === "object" && typeof l.label === "string" && typeof l.url === "string",
  );
}
