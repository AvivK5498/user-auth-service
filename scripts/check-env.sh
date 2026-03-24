#!/usr/bin/env bash
# check-env.sh — assert required env vars are set before a production rollout.
# Usage: source your secrets, then run this script. Exit code 1 = missing vars.

set -euo pipefail

REQUIRED_VARS=(
  "JWT_SECRET"
  "REDIS_URL"
)

missing=()
for var in "${REQUIRED_VARS[@]}"; do
  if [[ -z "${!var:-}" ]]; then
    missing+=("$var")
  fi
done

if [[ ${#missing[@]} -gt 0 ]]; then
  echo "ERROR: Missing required environment variable(s): ${missing[*]}" >&2
  echo "Aborting deploy." >&2
  exit 1
fi

echo "All required environment variables are present. Proceeding with deploy."
