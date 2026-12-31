#!/usr/bin/env bash
# Nightly backup of the SQLite database + uploaded photos.
# Install:  chmod +x deploy/backup.sh
#   crontab -e   →   0 2 * * *  /home/ubuntu/alphavibes/deploy/backup.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_DIR="$HOME/alphavibes-backups"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

# database (SQLite). Uses the online-backup API so it's safe while running.
if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 "$APP_DIR/prisma/dev.db" ".backup '$BACKUP_DIR/db-$STAMP.sqlite'"
else
  cp "$APP_DIR/prisma/dev.db" "$BACKUP_DIR/db-$STAMP.sqlite"
fi

# uploaded product photos + brand assets
tar -czf "$BACKUP_DIR/uploads-$STAMP.tar.gz" -C "$APP_DIR/public" uploads brand 2>/dev/null || true

# keep only the last 14 backups
ls -1t "$BACKUP_DIR"/db-*.sqlite      | tail -n +15 | xargs -r rm -f
ls -1t "$BACKUP_DIR"/uploads-*.tar.gz | tail -n +15 | xargs -r rm -f
echo "Backup done: $STAMP"
