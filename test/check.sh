#!/bin/sh
# Loads test/mock.html in headless Chrome with dark.css and content.js, checks
# which parts got marked, and writes screenshots to test/out/.
set -e
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
mkdir -p out
fail=0
run() { "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1100,720 \
        --allow-file-access-from-files --virtual-time-budget=4000 "$@" 2>/dev/null; }
has()  { echo "$dom" | grep -q "$1" && echo "  ok    $2" || { echo "  FAIL  $2"; fail=1; }; }
hasnt(){ echo "$dom" | grep -q "$1" && { echo "  FAIL  $2"; fail=1; } || echo "  ok    $2"; }

for theme in dark light; do
  url="file://$PWD/mock.html?theme=$theme"
  run --screenshot="$PWD/out/$theme-before.png" "$url&off" >/dev/null
  run --screenshot="$PWD/out/$theme-after.png" "$url" >/dev/null
  dom=$(run --dump-dom "$url")
  echo "$theme theme"
  if [ "$theme" = dark ]; then
    has   'id="pane" data-gmail-dark=""'           'the white reading pane is turned dark'
    has   'id="compose" data-gmail-dark=""'        'the white compose window is turned dark'
    hasnt '<html data-gmail-dark'                  'the page as a whole is left alone'
    hasnt 'class="side" data-gmail-dark'           'the dark sidebar is left alone'
  else
    has   '<html data-gmail-dark=""'               'the whole page is turned dark'
    hasnt 'id="pane" data-gmail-dark'              'no part is turned twice'
  fi
  has   'id="designed-dark" data-gmail-dark-keep=""' 'an email designed dark stays as sent'
  hasnt 'id="plain" data-gmail-dark-keep'            'a normal email does not'
  has   'id="icon" .*data-gmail-dark-icon=""'        'a small toolbar icon is turned with its surface'
  hasnt 'id="avatar" .*data-gmail-dark-icon'         'an avatar keeps its colours'
  hasnt 'id="photo" .*data-gmail-dark-icon'          'a picture in an email keeps its colours'
done
exit $fail
