// Line icons for the settings app: 24-unit paths drawn with a 1.5 stroke.

export const ICONS = {
  overview: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  boards: "M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4",
  widgets: "M4 4h16v16H4zM4 10h16M10 10v10",
  privacy: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  you: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20",
  chevron: "M9 6l6 6-6 6",
  back: "M15 6l-6 6 6 6",
  layout: "M4 4h16v16H4zM4 12h16M12 12v8",
  look: "M12 3a9 9 0 1 0 0 18c1 0 1.6-.7 1.6-1.6 0-1.1-1-1.5-1-2.5 0-.9.7-1.5 1.6-1.5H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4zM7.5 12.5h.01M9.5 8h.01M14.5 8h.01M17 11.5h.01",
} as const;

export type IconName = keyof typeof ICONS;
