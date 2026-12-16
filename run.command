#!/bin/zsh

cd "$(dirname "$0")" || exit 1

PORT=8765
while lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; do
  PORT=$((PORT + 1))
done

echo ""
echo "  THE LOOP"
echo "  Starting local server..."
echo ""

if command -v ruby >/dev/null 2>&1; then
  ruby -run -e httpd -- --bind-address=127.0.0.1 --port=$PORT . >/dev/null 2>&1 &
else
  python3 -m http.server $PORT --bind 127.0.0.1 >/dev/null 2>&1 &
fi
SERVER_PID=$!

sleep 1
open "http://localhost:$PORT"

echo "  Running at http://localhost:$PORT"
echo ""
echo "  Close this window or press Ctrl+C to stop the game."
echo ""

trap 'kill $SERVER_PID 2>/dev/null' EXIT
wait $SERVER_PID
