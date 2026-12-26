#!/bin/sh
# Bootstrap the pinned mise toolchain in the Linux container of an Antigravity remote agent (ENG-31, U42).
# Verifies the SHA-256 digest from docs/architecture/pins.md §7.1 before extraction.
set -eu

MISE_VERSION="2026.12.6"
SHA_X64="073b574ef96a105ce36b0a7cfd714f5f2030b4da6639a5189e08cf95d32377a8"
SHA_ARM64="b9feb492d97f0005cb26c6f3be4a7f217cd14937be6d3eae1214254e1cf2a8b6"

if ! command -v mise >/dev/null 2>&1; then
  case "$(uname -m)" in
    x86_64 | amd64)
      arch="x64"
      sha="$SHA_X64"
      ;;
    aarch64 | arm64)
      arch="arm64"
      sha="$SHA_ARM64"
      ;;
    *)
      echo "Unsupported CPU architecture for mise bootstrap: $(uname -m)" >&2
      exit 1
      ;;
  esac
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  archive="$tmp/mise.tar.gz"
  url="https://github.com/jdx/mise/releases/download/v${MISE_VERSION}/mise-v${MISE_VERSION}-linux-${arch}.tar.gz"
  curl -fsSL -o "$archive" "$url"
  # macOS has shasum and no sha256sum, so the check also runs on a laptop.
  if command -v sha256sum >/dev/null 2>&1; then
    printf '%s  %s\n' "$sha" "$archive" | sha256sum -c -
  else
    printf '%s  %s\n' "$sha" "$archive" | shasum -a 256 -c -
  fi
  tar -xzf "$archive" -C "$tmp"
  mkdir -p "$HOME/.local/bin"
  install -m 0755 "$tmp/mise/bin/mise" "$HOME/.local/bin/mise"
fi

export PATH="$HOME/.local/share/mise/shims:$HOME/.local/bin:$PATH"
mise trust --yes
mise install
mise run install
(cd tools/doccheck && npm ci --silent && npx playwright install chromium)
