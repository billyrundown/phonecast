#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PID_FILE="$ROOT_DIR/.phonecast.pids"
BACKGROUND=false
AIRPLAY_NAME="${AIRPLAY_NAME:-PhoneCast}"
RTP_PORT="${RTP_PORT:-5004}"

# shellcheck source=lib.sh
source "$ROOT_DIR/scripts/lib.sh"

usage() {
  echo "Usage: $0 [--background]"
  exit 1
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --background) BACKGROUND=true; shift ;;
    -h|--help) usage ;;
    *) echo "Unknown option: $1"; usage ;;
  esac
done

require_binary() {
  local name="$1"
  if ! resolve_binary "$name" "$ROOT_DIR" >/dev/null; then
    echo "Error: '$name' not found. Run: npm run setup"
    exit 1
  fi
}

GO2RTC_BIN="$(resolve_binary go2rtc "$ROOT_DIR")"
UXPLAY_BIN="$(resolve_binary uxplay "$ROOT_DIR")"

require_binary go2rtc
require_binary uxplay
require_binary ffmpeg

stop_existing() {
  if [[ -f "$PID_FILE" ]]; then
    bash "$ROOT_DIR/scripts/stop.sh"
  fi
}

start_service() {
  local name="$1"
  shift
  echo "Starting $name..."
  (
    cd "$ROOT_DIR"
    exec "$@"
  ) &
  local pid=$!
  echo "$pid $name" >> "$PID_FILE"
  echo "  pid $pid"
}

cleanup() {
  bash "$ROOT_DIR/scripts/stop.sh" >/dev/null 2>&1 || true
}

trap cleanup EXIT INT TERM

stop_existing
: > "$PID_FILE"

start_service go2rtc "$GO2RTC_BIN" -config "$ROOT_DIR/go2rtc.yaml"

sleep 1

start_service uxplay "$UXPLAY_BIN" \
  -n "$AIRPLAY_NAME" \
  -as 0 \
  -vrtp "config-interval=1 ! udpsink host=127.0.0.1 port=$RTP_PORT"

echo ""
echo "PhoneCast is ready."
echo "  AirPlay receiver: $AIRPLAY_NAME"
echo "  go2rtc UI:        http://127.0.0.1:1984"
echo "  Web app:          http://localhost:3000"
echo ""

if [[ "$BACKGROUND" == true ]]; then
  trap - EXIT INT TERM
  echo "Services running in background. Stop with: npm run stop"
  exit 0
fi

echo "Press Ctrl+C to stop services."
wait
