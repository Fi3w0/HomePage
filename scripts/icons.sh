#!/bin/sh
# Builds the raster icons from web/public/favicon.svg (needs rsvg-convert and ImageMagick):
# the site's favicon.ico and touch icon, and the extension's icons.
# The Apple touch icon is full-bleed: iOS rounds the corners itself.
set -eu
cd "$(dirname "$0")/../web/public"
tmp=$(mktemp -d)
sed 's/rx="14" //' favicon.svg >"$tmp/square.svg"
rsvg-convert -w 180 -h 180 "$tmp/square.svg" -o apple-touch-icon.png
for s in 16 32 48; do rsvg-convert -w "$s" -h "$s" favicon.svg -o "$tmp/$s.png"; done
magick "$tmp/16.png" "$tmp/32.png" "$tmp/48.png" favicon.ico
# The companion extension's icons: the same tile.
mkdir -p ../../extension/icons
for s in 16 32 48 128; do rsvg-convert -w "$s" -h "$s" favicon.svg -o "../../extension/icons/icon-$s.png"; done
rm -rf "$tmp"
