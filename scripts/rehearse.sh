#!/bin/sh
# Runs a local copy of Base Sepolia on port 8547. Nothing here reaches the real network.
# Keep this running, then use the rehearsal commands in another terminal.
set -a; . "$(dirname "$0")/../.env"; set +a
exec anvil --fork-url "$BASE_SEPOLIA_RPC_URL" --chain-id 84532 --port 8547 --silent
