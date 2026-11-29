#!/bin/sh
# ساختن تصویرهای اینستاگرام از اسلایدهای HTML — اجرا:  sh promo/render.sh
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
DIR="$(cd "$(dirname "$0")" && pwd)"
for n in 1 2 3 4 5 6; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars \
    --user-data-dir="$(mktemp -d)" \
    --force-device-scale-factor=1 --window-size=1080,1350 \
    --virtual-time-budget=9000 \
    --screenshot="$DIR/namrooz-$n.png" "file://$DIR/s$n.html" 2>/dev/null
  echo "namrooz-$n.png  $(sips -g pixelWidth -g pixelHeight "$DIR/namrooz-$n.png" 2>/dev/null | tail -2 | tr -d ' \n')"
done
