import type { Component } from "svelte";
import type { Feed, Widget } from "../../../shared/api.ts";

export interface WidgetProps {
  widget: Widget;
  feed: Feed | undefined;
}

export type WidgetComponent = Component<WidgetProps>;
