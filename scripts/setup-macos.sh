#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BIN_DIR="$ROOT_DIR/bin"
VENDOR_DIR="$ROOT_DIR/vendor"
GO2RTC_VERSION="v1.9.14"
UXPLAY_VERSION="v1.73.6"

echo "PhoneCast setup for macOS"
echo "========================="

if ! command -v brew >/dev/null 2>&1; then
  echo "Error: Homebrew is required. Install from https://brew.sh"
  exit 1
fi

install_brew_deps() {
  local packages=(cmake pkg-config libplist openssl@3 gstreamer ffmpeg git)
  for package in "${packages[@]}"; do
    if brew list "$package" >/dev/null 2>&1; then
      echo "✓ brew $package already installed"
    else
      echo "Installing $package..."
      brew install "$package"
    fi
  done
}

download_go2rtc() {
  mkdir -p "$BIN_DIR"

  if [[ -x "$BIN_DIR/go2rtc" ]]; then
    echo "✓ go2rtc already present at bin/go2rtc"
    return
  fi

  local arch asset zip_url tmp_dir
  arch="$(uname -m)"
  case "$arch" in
    arm64) asset="go2rtc_mac_arm64.zip" ;;
    x86_64) asset="go2rtc_mac_amd64.zip" ;;
    *)
      echo "Unsupported architecture: $arch"
      exit 1
      ;;
  esac

  zip_url="https://github.com/AlexxIT/go2rtc/releases/download/${GO2RTC_VERSION}/${asset}"
  tmp_dir="$(mktemp -d)"

  echo "Downloading go2rtc ${GO2RTC_VERSION}..."
  curl -fsSL "$zip_url" -o "$tmp_dir/go2rtc.zip"
  unzip -q "$tmp_dir/go2rtc.zip" -d "$tmp_dir"
  install -m 755 "$tmp_dir/go2rtc" "$BIN_DIR/go2rtc"
  rm -rf "$tmp_dir"

  echo "✓ Installed go2rtc to bin/go2rtc"
}

build_uxplay() {
  mkdir -p "$BIN_DIR" "$VENDOR_DIR"

  if [[ -x "$BIN_DIR/uxplay" ]]; then
    echo "✓ uxplay already present at bin/uxplay"
    return
  fi

  local src_dir="$VENDOR_DIR/UxPlay"
  if [[ ! -d "$src_dir/.git" ]]; then
    echo "Cloning UxPlay ${UXPLAY_VERSION}..."
    git clone --depth 1 --branch "$UXPLAY_VERSION" https://github.com/FDH2/UxPlay.git "$src_dir"
  fi

  echo "Building UxPlay (this may take a few minutes)..."
  cmake -S "$src_dir" -B "$src_dir/build" -DCMAKE_INSTALL_PREFIX="$ROOT_DIR"
  cmake --build "$src_dir/build" --parallel
  cmake --install "$src_dir/build"

  if [[ ! -x "$BIN_DIR/uxplay" ]]; then
    echo "Error: uxplay binary was not installed to bin/uxplay"
    exit 1
  fi

  echo "✓ Installed uxplay to bin/uxplay"
}

install_brew_deps
download_go2rtc
build_uxplay

echo ""
echo "Installed versions:"
"$BIN_DIR/uxplay" -h 2>&1 | head -1 || true
"$BIN_DIR/go2rtc" -version 2>&1 | head -1 || true
ffmpeg -version | head -1
gst-launch-1.0 --version | head -1

echo ""
echo "Setup complete. Run: npm run dev"
