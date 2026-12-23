#!/usr/bin/env bash
# Boots nothing itself: run it inside reactivecircus/android-emulator-runner (see .github/workflows/render-ad.yml).
# Installs the release APK, creates REAL network usage on the emulator (Wi-Fi and mobile, spread over the last week
# by moving the emulator clock), then walks through the real app with uiautomator and saves PNG screenshots.
#
#   bash scripts/capture-screenshots.sh <app.apk> <out-dir>
#
# Best effort by design: a step that cannot be done (a missing button, a flaky download) is logged and skipped, and the
# final check only insists on the screens the video cannot do without. Every UI dump is kept in <out-dir>/ui for debugging.
set -uo pipefail

APK="${1:?apk path}"
OUT="${2:?output dir}"
APP=com.carlos.data_usage_tracker
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
UI="python3 $HERE/ui.py"
mkdir -p "$OUT/ui" "$OUT/diag"
WIN="$OUT/ui/current.xml"
log() { echo "[capture] $*"; }

ui_dump() {
  adb shell rm -f /sdcard/w.xml >/dev/null 2>&1
  adb shell uiautomator dump /sdcard/w.xml >/dev/null 2>&1 || true
  adb exec-out cat /sdcard/w.xml > "$WIN" 2>/dev/null || true
}
has_text() { ui_dump; $UI has "$WIN" "$1"; }
wait_text() { # wait_text TEXT [tries]
  local i
  for i in $(seq 1 "${2:-20}"); do
    if has_text "$1"; then return 0; fi
    sleep 2
  done
  log "timeout waiting for text: $1"
  return 1
}
tap_text() { # tap_text TEXT [index]
  local xy
  ui_dump
  if ! xy="$($UI find "$WIN" "$1" "${2:-0}")"; then log "no node with text: $1"; return 1; fi
  adb shell input tap $xy
  sleep "${TAP_WAIT:-2}"
}
shot() { # shot NAME  -> PNG + the UI dump it was taken from
  sleep 1
  ui_dump
  cp "$WIN" "$OUT/ui/$1.xml" 2>/dev/null || true
  adb exec-out screencap -p > "$OUT/$1.png"
  log "saved $1.png ($(stat -c %s "$OUT/$1.png") bytes)"
}
back() { adb shell input keyevent KEYCODE_BACK; sleep 2; }
swipe_up() { adb shell input swipe 540 1700 540 700 450; sleep 1.5; }

# ---------------------------------------------------------------------------------------------- device preparation
adb wait-for-device
log "device: $(adb shell getprop ro.product.model | tr -d '\r') API $(adb shell getprop ro.build.version.sdk | tr -d '\r') $(adb shell wm size | tr -d '\r')"
adb shell settings put global auto_time 0
adb shell settings put global auto_time_zone 0
adb shell settings put system screen_off_timeout 1800000
adb shell svc power stayon true
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard >/dev/null 2>&1 || true
adb shell settings put secure show_ime_with_hard_keyboard 0

adb install -r -g "$APK" | tail -1
adb shell appops set "$APP" GET_USAGE_STATS allow
adb shell pm grant "$APP" android.permission.READ_PHONE_STATE >/dev/null 2>&1 || true
adb shell pm grant "$APP" android.permission.POST_NOTIFICATIONS >/dev/null 2>&1 || true

# ---------------------------------------------------------------------------------------------- real traffic
# Chrome downloads files of known size; each "day" the emulator clock is moved back so the usage lands on that day.
CHROME=com.android.chrome
chrome_open() {
  adb shell am start -a android.intent.action.VIEW -d "$1" -p "$CHROME" >/dev/null 2>&1
}
dismiss_chrome_first_run() {
  local label
  for _ in 1 2 3 4; do
    for label in "Accept & continue" "Use without an account" "No thanks" "No, thanks" "Got it" "Not now" "Skip"; do
      if has_text "$label"; then tap_text "$label" 0 || true; fi
    done
    sleep 1
  done
}
set_clock() { adb shell "cmd alarm set-time $(($1 * 1000))" >/dev/null 2>&1 || adb shell "date @$1" >/dev/null 2>&1 || true; }
poll_stats() { log "poll: $(adb shell dumpsys netstats --poll 2>&1 | head -2 | tr '\n' ' ') | $(adb shell date | tr -d '\r')"; }
net() { # net wifi|mobile
  if [ "$1" = wifi ]; then adb shell svc data disable; adb shell svc wifi enable; else adb shell svc wifi disable; adb shell svc data enable; fi
  sleep 8
}

# Mirrors for large known-size files; the first that answers is used for the whole run.
BASES=("http://ipv4.download.thinkbroadband.com" "http://speedtest.tele2.net")
pick_url() { # pick_url MB -> URL
  local mb="$1" base
  for base in "${BASES[@]}"; do
    case "$base" in
      *tele2*) echo "$base/${mb}MB.zip"; return ;;
      *) echo "$base/${mb}MB.zip"; return ;;
    esac
  done
}

T0="$(adb shell date +%s | tr -d '\r')"
log "device clock now: $T0 ($(adb shell date | tr -d '\r'))"
# day offset (days ago), network, download sizes in MB, seconds to wait
PLAN=(
  "6 wifi 20 20 50"
  "5 mobile 10 10 35"
  "4 wifi 50 20 70"
  "3 wifi 20 45"
  "2 mobile 20 10 35"
  "1 wifi 50 50 20 90"
  "0 wifi 50 20 70"
)
first=1
for row in "${PLAN[@]}"; do
  read -r days_ago network sizes_wait <<< "$row"
  set -- $sizes_wait
  wait_s="${!#}"
  sizes=("${@:1:$#-1}")
  set_clock $((T0 - days_ago * 86400 + 600))
  log "day -$days_ago over $network: ${sizes[*]} MB, clock $(adb shell date | tr -d '\r')"
  net "$network"
  for mb in "${sizes[@]}"; do
    chrome_open "$(pick_url "$mb")"
    if [ "$first" = 1 ]; then sleep 6; dismiss_chrome_first_run; first=0; fi
  done
  sleep "$wait_s"
  adb shell am force-stop "$CHROME"
  poll_stats
done
# today: also stream a video through the YouTube app if the image has it, else a web page, for a second busy app
net wifi
adb shell am start -a android.intent.action.VIEW -d "https://www.youtube.com/watch?v=aqz-KE-bpKQ" >/dev/null 2>&1
sleep 45
adb exec-out screencap -p > "$OUT/diag/after-video.png"
adb shell input keyevent KEYCODE_HOME
poll_stats
# the clock ends up at real "now" (T0 plus the day-0 step above); pin it explicitly in case a step moved it
set_clock $((T0 + 3600))
sleep 3

# No network while capturing: the app's test banner ad cannot load, so the screenshots stay clean.
adb shell svc wifi disable
adb shell svc data disable
sleep 3

# Clean status bar (demo mode)
adb shell settings put global sysui_demo_allowed 1
for c in "enter" "clock -e hhmm 0941" "battery -e level 100 -e plugged false" "network -e wifi show -e level 4 -e fully true" \
         "network -e mobile show -e datatype none -e level 4" "notifications -e visible false" "status -e bluetooth hide" "status -e volume hide"; do
  adb shell "am broadcast -a com.android.systemui.demo -e command $c" >/dev/null 2>&1
done

# ---------------------------------------------------------------------------------------------- walk through the app
adb shell cmd uimode night no >/dev/null 2>&1 || true
adb shell am force-stop "$APP"
adb shell am start -W -n "$APP/.MainActivity" >/dev/null
if wait_text 'Privacy & Data' 10; then
  shot 00-privacy
  tap_text 'Continue' || true
  sleep 3
  adb shell am force-stop "$APP"
  adb shell am start -W -n "$APP/.MainActivity" >/dev/null
fi
if ! wait_text 'Today’s usage' 25; then
  log "dashboard not reached; UI right now:"; $UI list "$WIN" | head -40
fi
sleep 4
shot 01-dashboard

TAP_WAIT=4 tap_text 'Analyze Wi-Fi' && { sleep 3; shot 02-wifi-details; swipe_up; shot 03-wifi-apps; swipe_up; shot 03b-wifi-apps-more; adb shell input swipe 540 700 540 1900 300; adb shell input swipe 540 700 540 1900 300; sleep 1
  if tap_text 'Monthly'; then sleep 3; shot 04-wifi-monthly; tap_text 'Weekly' || true; fi
  # open the first app row for its history page (pin / daily upload and download)
  for name in Chrome YouTube 'Google Play services' 'Android System'; do
    if tap_text "$name" 0; then sleep 3; if has_text 'Pin app'; then shot 05-app-history; back; break; else back; fi; fi
  done
  back; }

sleep 2
TAP_WAIT=4 tap_text 'Analyze mobile data' && { sleep 3; shot 06-mobile-details; back; }
sleep 2
if tap_text 'Usage reports'; then sleep 4; shot 07-reports; swipe_up; shot 07b-reports-apps; back; fi
sleep 2
# Data plan + alerts: set a 5 GB plan, film the editor (alerts switch on) and the saved plan page.
if tap_text 'Mobile data plan'; then
  sleep 3
  if tap_text 'Set your allowance' || tap_text 'left'; then
    sleep 2
    tap_first_edit() { # the plan-size field has no label in the accessibility tree: tap the first EditText of the dialog
      ui_dump
      local xy
      xy=$(python3 -I - "$WIN" <<'PYEOF'
import re, sys
import xml.etree.ElementTree as ET
for n in ET.parse(sys.argv[1]).getroot().iter('node'):
    if n.get('class') == 'android.widget.EditText':
        l, t, r, b = map(int, re.findall(r'\d+', n.get('bounds')))
        print((l + r) // 2, (t + b) // 2)
        break
PYEOF
)
      [ -n "$xy" ] && adb shell input tap $xy
    }
    typed() { ui_dump; $UI list "$WIN" | grep -qE ' 5$'; }
    for attempt in 1 2 3; do
      tap_first_edit || break
      sleep 2
      adb shell input keyevent KEYCODE_5; sleep 1
      if typed; then break; fi
      adb shell input text 5; sleep 1
      if typed; then break; fi
    done
    log "plan size typed: $(typed && echo yes || echo no)"; $UI list "$WIN" | head -20
    if adb shell dumpsys input_method | grep -q 'mInputShown=true'; then adb shell input keyevent KEYCODE_BACK; sleep 1.5; fi   # hide the keyboard (never the dialog)
    # the alerts switch is off by default: turn it on so the editor shows "Alerts at 50%, 80% and 100%" enabled
    tap_text 'Alerts at 50%' || true
    sleep 1
    shot 08-plan-editor
    adb exec-out screencap -p > "$OUT/dbg-plan-editor.png"
    tap_text 'Save' || true
    sleep 4
    shot 08-plan
  else
    shot 08-plan
  fi
  back
fi
sleep 2
# Real home-screen widgets: use the app's own "Add widget" picker, confirm the launcher's pin dialog, repeat for all three, then film the home screen.
pin_widget() { # pin_widget SUBTITLE_TEXT INDEX NAME
  tap_text 'Add widget' || return 1
  sleep 2
  tap_text "$1" "$2" || { log "widget picker item not found: $1 #$2"; $UI list "$WIN" | head -30; back; return 1; }
  sleep 3
  ui_dump; log "pin dialog UI for $3:"; $UI list "$WIN" | head -30
  adb exec-out screencap -p > "$OUT/dbg-pin-$3.png"
  local t i
  for t in 'Add to home screen' 'Add automatically' 'Add'; do
    for i in 0 1 2; do
      if ! has_text 'Cancel'; then break 2; fi
      tap_text "$t" "$i" || break
      sleep 2
    done
  done
  sleep 3
  log "pinned $3 (dialog still open: $(has_text 'Cancel' && echo yes || echo no))"
  adb shell am start -W -n "$APP/.MainActivity" >/dev/null
  wait_text 'Today’s usage' 20 || true
  sleep 2
}
pin_widget '3 × 1' 0 both || true
pin_widget '2 × 1' 0 wifi || true
pin_widget '2 × 1' 1 mobile || true
adb shell input keyevent KEYCODE_HOME
sleep 6
shot 14-home-widgets
adb shell am start -W -n "$APP/.MainActivity" >/dev/null
wait_text 'Today’s usage' 20 || true
sleep 2
if tap_text 'Settings'; then sleep 3; shot 10-settings; back; fi

# ------------------------------------------------------------------------------------------------ dark appearance
adb shell cmd uimode night yes >/dev/null 2>&1 || true
sleep 4
adb shell am force-stop "$APP"
adb shell am start -W -n "$APP/.MainActivity" >/dev/null
wait_text 'Today’s usage' 20 || true
sleep 3
shot 11-dashboard-dark
TAP_WAIT=4 tap_text 'Analyze Wi-Fi' && { sleep 3; shot 12-wifi-details-dark; back; }

# ------------------------------------------------------------------------------------------------ Arabic
adb shell cmd uimode night no >/dev/null 2>&1 || true
adb shell am force-stop "$APP"
adb shell am start -W -n "$APP/.MainActivity" >/dev/null
wait_text 'Today’s usage' 20 || true
if tap_text 'Settings'; then
  sleep 2
  if tap_text 'Language'; then
    sleep 2
    shot 10b-language
    if tap_text 'العربية'; then
      sleep 3
      wait_text 'النهارده' 10 || true
      sleep 2
      shot 13-dashboard-arabic
    fi
  fi
fi

# diagnostics: how Android recorded the usage (kept in the artifact / branch for debugging)
adb shell dumpsys netstats > "$OUT/diag/netstats.txt" 2>&1 || true

# ------------------------------------------------------------------------------------------------ result
ls -la "$OUT" | tee "$OUT/listing.txt"
ok=1
for f in 01-dashboard 02-wifi-details; do
  if [ ! -s "$OUT/$f.png" ] || [ "$(stat -c %s "$OUT/$f.png")" -lt 30000 ]; then log "MISSING REQUIRED SCREENSHOT: $f"; ok=0; fi
done
[ "$ok" = 1 ] && log "required screenshots present" || exit 1
