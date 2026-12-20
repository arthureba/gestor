#!/bin/bash
# reinicia a Pluggy de mentira e o servidor local, do zero
cd "$(dirname "$0")/.."
pkill -f "test/mock.mjs" 2>/dev/null; pkill -f "wrangler dev" 2>/dev/null; pkill -f workerd 2>/dev/null; sleep 1
rm -rf .wrangler/state
# config de teste: igual à de verdade, sem a IA remota (no teste a IA é de mentira)
sed '/^\[ai\]/,/^$/d' wrangler.toml > wrangler.test.toml
(node test/mock.mjs > /tmp/mock.log 2>&1 &)
(npx wrangler dev -c wrangler.test.toml --ip 127.0.0.1 --port 8787 --test-scheduled --var PLUGGY_API:http://127.0.0.1:8790 --var DEV_PUSH:1 --var DEV_AI:1 > /tmp/wr.log 2>&1 &)
for i in $(seq 1 60); do sleep 1; curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8787/ 2>/dev/null | grep -q 200 && exit 0; done
echo "servidor não subiu"; tail -30 /tmp/wr.log; exit 1
