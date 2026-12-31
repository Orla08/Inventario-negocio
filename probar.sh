#!/usr/bin/env bash
# Ejecuta las pruebas automatizadas y la colección de Postman contra el entorno publicado.
# Uso: bash probar.sh   (en Cloud Shell; no modifica el sitio ni necesita publicar de nuevo)
set -euo pipefail
cd "$(dirname "$0")"
API="${API:-https://inventario-negocio-api.onrender.com}"
SITIO="${SITIO:-https://inventario-tienda-f5fea.web.app}"
AUTH_URL="${AUTH_URL:-https://identitytoolkit.googleapis.com}"
CORREO="${CORREO:-admin@inventario.test}"
CLAVE_WEB="${CLAVE_WEB:-$(curl -fsS "$SITIO/__/firebase/init.json" | node -pe 'JSON.parse(require("fs").readFileSync(0)).apiKey')}"
if [[ -z "${CLAVE_ADMIN:-}" ]]; then
  read -rsp "Clave del administrador (no se muestra): " CLAVE_ADMIN; echo
fi
curl -fsS --max-time 90 "$API/api/salud" >/dev/null || { echo "La API no responde en $API. Revisa Render."; exit 1; }

(cd backend && npm ci --silent && npm test)
npx -y newman@6 run postman/inventario.postman_collection.json \
  --env-var "baseUrl=$API" --env-var "authUrl=$AUTH_URL" --env-var "apiKey=$CLAVE_WEB" \
  --env-var "adminCorreo=$CORREO" --env-var "adminClave=$CLAVE_ADMIN"
