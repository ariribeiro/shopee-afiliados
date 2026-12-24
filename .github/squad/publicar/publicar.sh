#!/usr/bin/env bash
# Publica o site já montado em .open-next: publicar.sh <nome do Worker>
set -euo pipefail

nome="$1"
registro="$RUNNER_TEMP/wrangler.ndjson"

falhar() {
  echo "motivo=$1" >> "$GITHUB_OUTPUT"
  echo "$1" >&2
  exit 1
}

if [[ -z "${CLOUDFLARE_API_TOKEN:-}" || -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]]; then
  falhar 'Faltam os segredos `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` no repositório. Veja `docs/squad.md`.'
fi

# As credenciais da Shopee são opcionais enquanto os produtos forem fictícios. Vão como segredos do Worker.
opcoes=()
if [[ -n "${SHOPEE_APP_ID:-}" && -n "${SHOPEE_APP_SECRET:-}" ]]; then
  segredos="$(mktemp)"
  trap 'rm -f "$segredos"' EXIT
  jq -n '{SHOPEE_APP_ID: env.SHOPEE_APP_ID, SHOPEE_APP_SECRET: env.SHOPEE_APP_SECRET}' > "$segredos"
  opcoes=(--secrets-file "$segredos")
elif [[ -n "${SHOPEE_APP_ID:-}${SHOPEE_APP_SECRET:-}" ]]; then
  falhar 'Só um dos segredos da Shopee está no repositório. Confira `SHOPEE_APP_ID` e `SHOPEE_APP_SECRET`.'
fi

# OPEN_NEXT_DEPLOY evita que o wrangler chame o adaptador instalado com as dependências do site.
OPEN_NEXT_DEPLOY=true WRANGLER_OUTPUT_FILE_PATH="$registro" \
  .github/squad/publicar/node_modules/.bin/wrangler deploy --config wrangler.jsonc --name "$nome" "${opcoes[@]}" \
  || falhar 'A Cloudflare recusou a publicação.'

url="$(jq -r 'select(.type == "deploy") | .targets[0] // empty' "$registro" | tail -n 1)"
[[ "$url" == https://* ]] || falhar 'A Cloudflare publicou, mas não informou o endereço do site.'

# Um endereço novo pode levar alguns instantes para responder.
curl --fail --silent --show-error --output /dev/null --retry 12 --retry-delay 5 --retry-all-errors --max-time 30 "$url" \
  || falhar "O site foi publicado em $url, mas não respondeu corretamente."

echo "url=$url" >> "$GITHUB_OUTPUT"
