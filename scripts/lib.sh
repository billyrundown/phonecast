#!/usr/bin/env bash

phonecast_root() {
  cd "$(dirname "${BASH_SOURCE[1]}")/.." && pwd
}

resolve_binary() {
  local name="$1"
  local root="$2"
  local local_bin="$root/bin/$name"

  if [[ -x "$local_bin" ]]; then
    echo "$local_bin"
  elif command -v "$name" >/dev/null 2>&1; then
    command -v "$name"
  else
    return 1
  fi
}
