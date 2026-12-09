#!/bin/sh
set -eu

# Railway mounts its volume as root. Give the application ownership of the
# mount directory and drop privileges before opening the database or server.
if [ "$(id -u)" = 0 ]; then
    chown node:node /data
    exec setpriv --reuid=node --regid=node --init-groups sh /app/scripts/start-container.sh
fi

node /app/scripts/init-sqlite.mjs
exec node /app/server.js
