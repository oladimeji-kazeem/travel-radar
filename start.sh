#!/bin/bash
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
export PATH="$HOME/.nvm/versions/node/$(ls "$HOME/.nvm/versions/node" 2>/dev/null | tail -n 1)/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

LOG="$HOME/logs/radardesk.log"

# Trigger clean restart whenever htdocs/.restart exists
if [ -f "$HOME/htdocs/.restart" ]; then
  rm -f "$HOME/htdocs/.restart"
  echo "=== [$(date)] Restart requested ===" >> "$LOG"
  PIDS=$(ps aux | grep '[s]erver/index.js' | awk '{print $2}')
  if [ -n "$PIDS" ]; then
    kill -9 $PIDS 2>/dev/null || true
  fi
  sleep 2
fi

# Exit if already running and healthy on port 3001
if curl -sf http://127.0.0.1:3001/api/health > /dev/null 2>&1; then
  exit 0
fi

echo "=== [$(date)] Starting RadarDesk ===" >> "$LOG"
cd "$HOME/htdocs" || exit 1
nohup node server/index.js </dev/null >> "$LOG" 2>&1 &
