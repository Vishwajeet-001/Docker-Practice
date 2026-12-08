#!/bin/sh
set -eu

mongod --bind_ip 127.0.0.1 --dbpath /data/db --logpath /var/log/mongodb.log &
mongo_pid=$!

shutdown() {
  trap - EXIT INT TERM
  kill "$app_pid" "$mongo_pid" 2>/dev/null || true
  wait "$app_pid" 2>/dev/null || true
  wait "$mongo_pid" 2>/dev/null || true
}
trap shutdown EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

node /app/backend/index.js &
app_pid=$!
wait "$app_pid"
