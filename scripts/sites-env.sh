#!/usr/bin/env bash
# Gives build tools project-local cache and temporary folders in restricted hosts.
set -euo pipefail
# -e exits on failure; -u rejects unknown variables; pipefail checks pipelines.

# Gives build and install commands a project-local writable home, cache, and temp directory.
project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
runtime_root="${SITES_RUNTIME_ROOT:-${project_root}/.sites-runtime}"

# These ignored folders keep tool files outside the source and source ZIP.
mkdir -p \
  "${runtime_root}/home" \
  "${runtime_root}/npm-cache" \
  "${runtime_root}/xdg-config" \
  "${runtime_root}/tmp" \
  "${runtime_root}/wrangler/logs"

# The flag prevents the caller from repeatedly wrapping this same script.
export SITES_ENV_READY=1
export SITES_PROJECT_ROOT="${project_root}"
# HOME here is the child process's writable home, never a deletion target.
export HOME="${runtime_root}/home"
export XDG_CONFIG_HOME="${runtime_root}/xdg-config"
export TMPDIR="${runtime_root}/tmp"
export WRANGLER_WRITE_LOGS=false
export WRANGLER_LOG_PATH="${runtime_root}/wrangler/logs"
export MINIFLARE_REGISTRY_PATH="${runtime_root}/wrangler/registry"

# The runtime may provide a global npm cache. Keep the image's read-only Sites
# seed separate and make this project's writable cache authoritative.
unset NPM_CONFIG_CACHE npm_config_cache || true
export npm_config_cache="${runtime_root}/npm-cache"
export npm_config_audit=false
export npm_config_fund=false
export npm_config_update_notifier=false

# The runtime already supplies the standard HTTP(S)_PROXY variables. Remove
# npm-specific aliases so npm 11 does not reinterpret or warn about them.
unset \
  npm_config_proxy \
  npm_config_http_proxy \
  npm_config_https_proxy \
  NPM_CONFIG_PROXY \
  NPM_CONFIG_HTTP_PROXY \
  NPM_CONFIG_HTTPS_PROXY \
  || true

# `--` separates this wrapper's options from the command it must execute.
if [[ "${1:-}" == "--" ]]; then
  shift
fi

# A missing command is a usage error, not a successful no-op.
if [[ "$#" -eq 0 ]]; then
  echo "usage: scripts/sites-env.sh -- command [args...]" >&2
  exit 64
fi

# Run in the project root and replace this shell with the requested command.
cd "${project_root}"
exec "$@"
