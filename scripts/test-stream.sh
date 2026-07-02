#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RTP_PORT="${RTP_PORT:-5004}"

# shellcheck source=lib.sh
source "$ROOT_DIR/scripts/lib.sh"

GO2RTC_BIN="$(resolve_binary go2rtc "$ROOT_DIR")"

echo "Testing PhoneCast RTP -> go2rtc pipeline..."
echo "Sending a synthetic H.264 RTP stream to 127.0.0.1:${RTP_PORT}"

bash "$ROOT_DIR/scripts/start.sh" --background
sleep 2

ffmpeg -hide_banner -loglevel error \
  -re -f lavfi -i "testsrc=size=640x360:rate=30" \
  -pix_fmt yuv420p -c:v libx264 -preset ultrafast -tune zerolatency -an \
  -f rtp "rtp://127.0.0.1:${RTP_PORT}?pkt_size=1200" &
FFMPEG_PID=$!

sleep 5

if curl -fsS "http://127.0.0.1:1984/api/streams" | grep -q '"phone"'; then
  echo "✓ go2rtc sees the phone stream"
else
  echo "✗ go2rtc did not register the phone stream"
  kill "$FFMPEG_PID" 2>/dev/null || true
  bash "$ROOT_DIR/scripts/stop.sh"
  exit 1
fi

kill "$FFMPEG_PID" 2>/dev/null || true
bash "$ROOT_DIR/scripts/stop.sh"

echo "Pipeline test passed."
