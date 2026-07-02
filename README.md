# PhoneCast

AirPlay your iPhone screen to a live browser mirror on your Mac.

PhoneCast runs a native AirPlay receiver (UxPlay) on your Mac, relays the video through go2rtc, and displays it in a simple Next.js web app.

## How it works

```text
iPhone --AirPlay--> UxPlay (macOS) --RTP--> go2rtc --WebRTC--> Browser
```

Browsers cannot receive AirPlay directly, so PhoneCast uses native tools on your Mac as the receiver and shows the stream in your browser.

## Requirements

- macOS (Apple Silicon or Intel)
- [Homebrew](https://brew.sh)
- iPhone and Mac on the **same Wi‑Fi network**
- Xcode Command Line Tools (`xcode-select --install`)

## Quick start

```bash
npm install
npm run setup   # first time only — installs deps, downloads go2rtc, builds UxPlay
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) on your Mac.

On your iPhone:

1. Open Control Center
2. Tap **Screen Mirroring**
3. Choose **PhoneCast**

Your phone screen should appear in the browser within a few seconds.

## Commands

| Command | Description |
|---|---|
| `npm run setup` | Install Homebrew deps, download go2rtc, build UxPlay |
| `npm run dev` | Start go2rtc + UxPlay + Next.js dev server |
| `npm run stop` | Stop background go2rtc and UxPlay processes |
| `npm run phonecast` | Production build + start all services |
| `npm run build` | Build the Next.js app only |

## Configuration

Environment variables for `scripts/start.sh`:

| Variable | Default | Description |
|---|---|---|
| `AIRPLAY_NAME` | `PhoneCast` | Name shown in iPhone Screen Mirroring list |
| `RTP_PORT` | `5004` | Local UDP port for UxPlay → go2rtc video relay |

Example:

```bash
AIRPLAY_NAME="My Demo" npm run dev
```

## Troubleshooting

### PhoneCast does not appear in Screen Mirroring

- Confirm your iPhone and Mac are on the same Wi‑Fi network
- Restart services: `npm run stop && npm run dev`
- Allow incoming connections if macOS Firewall prompts you
- Check UxPlay is running: `ps aux | grep uxplay`

### Web app shows "Services offline"

- Run `npm run setup` if you have not already
- Ensure `bin/go2rtc` and `bin/uxplay` exist after setup
- Check go2rtc is reachable: `curl http://127.0.0.1:1984/api/streams`

### Web app shows "Waiting for AirPlay" but mirroring is active

- Wait a few seconds for the RTP stream to connect
- Verify go2rtc sees the stream: open [http://127.0.0.1:1984](http://127.0.0.1:1984)
- Restart: `npm run stop && npm run dev`

### Setup fails building UxPlay

- Install Xcode Command Line Tools: `xcode-select --install`
- Ensure GStreamer installed: `brew install gstreamer`
- Delete and retry: `rm -rf vendor/UxPlay bin/uxplay && npm run setup`

### Video is choppy or delayed

- Use a strong Wi‑Fi connection; wired ethernet on the Mac helps
- Expect ~200–500 ms latency (WebRTC relay, not HDMI-fast)
- Close other heavy network apps during mirroring

## Architecture

| Component | Role |
|---|---|
| [UxPlay](https://github.com/FDH2/UxPlay) | AirPlay receiver — appears as "PhoneCast" on your network |
| [go2rtc](https://github.com/AlexxIT/go2rtc) | Relays H.264 video to the browser via WebRTC |
| Next.js app | Viewer UI with connection status and instructions |

Video-only in v1 (no audio). UxPlay is GPL-3.0 — fine for local demos.

## Project structure

```text
├── bin/                  # go2rtc + uxplay binaries (created by setup)
├── config/phone.sdp      # RTP descriptor for go2rtc ingest
├── go2rtc.yaml           # Stream relay configuration
├── scripts/
│   ├── setup-macos.sh    # First-time dependency setup
│   ├── start.sh          # Start go2rtc + UxPlay
│   └── stop.sh           # Stop background services
└── src/
    ├── app/              # Next.js pages and API routes
    └── components/       # Viewer UI and WebRTC player
```

## Limitations

- Local network only — not a hosted/cloud service
- macOS-focused setup script
- AirPlay compatibility depends on UxPlay + iOS version
- No audio in v1
