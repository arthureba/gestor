#!/bin/bash
# reinicia a Pluggy de mentira e o servidor local, do zero
cd "$(dirname "$0")/.."
pkill -f "test/mock.mjs" 2>/dev/null; pkill -f "wrangler dev" 2>/dev/null; pkill -f workerd 2>/dev/null; sleep 1
# MANTEM=1 guarda os dados da rodada anterior (pra testar o que acontece quando o servidor volta com outra configuração)
[ "$MANTEM" = "1" ] || rm -rf .wrangler/state
# config de teste: igual à de verdade, sem a IA remota (no teste a IA é de mentira)
sed '/^\[ai\]/,/^$/d' wrangler.toml > wrangler.test.toml
(node test/mock.mjs > /tmp/mock.log 2>&1 &)
# com "cf", a IA de mentira é a da versão de teste (Workers AI) em vez da de sempre: ./test/run.sh cf
IA="--var DEV_AI:1"; [ "$IA_CHAVE" = "1" ] && IA="--var ANTHROPIC_API_KEY:chave-de-mentira --var DEV_API:${IA_API:-http://127.0.0.1:8791} ${IA_VARS}"; [ "$1" = "cf" ] && IA="--var DEV_CF:1"
# o segredo que tranca o acesso ao banco: nos testes vai um de mentira. BANK_KEY= (vazio) sobe sem ele; BANK_KEY=outro troca
CHAVE="${BANK_KEY-segredo-do-banco-so-de-teste-0123456789}"; BK=""; [ -n "$CHAVE" ] && BK="--var BANK_KEY:$CHAVE"
(npx wrangler dev -c wrangler.test.toml --ip 127.0.0.1 --port 8787 --test-scheduled --var PLUGGY_API:http://127.0.0.1:8790 --var DEV_PUSH:1 $IA $BK > /tmp/wr.log 2>&1 &)
for i in $(seq 1 60); do sleep 1; curl -s -m 8 -o /dev/null -w '%{http_code}' http://127.0.0.1:8787/ 2>/dev/null | grep -q 200 && exit 0; done
echo "servidor não subiu"; tail -30 /tmp/wr.log; exit 1
