#!/usr/bin/env bash
# Publica el sitio y las reglas en Firebase y carga los datos de ejemplo. Pensado para Cloud Shell.
# Uso: bash publicar.sh [https://direccion-de-la-api]
set -euo pipefail
cd "$(dirname "$0")"
export GOOGLE_CLOUD_PROJECT=inventario-tienda-f5fea
export GOOGLE_CLOUD_QUOTA_PROJECT=$GOOGLE_CLOUD_PROJECT
export ADMIN_EMAILS=admin@inventario.test VENDEDOR_EMAILS=vendedor@inventario.test
API="${1:-https://inventario-negocio-api.onrender.com}"

# Angular 22 necesita una versión reciente de Node.js.
if ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit((a===22&&b>=23)||(a===24&&b>=15)||a>=26?0:1)' 2>/dev/null; then
  export NVM_DIR="${NVM_DIR:-/usr/local/nvm}"
  set +u; . "$NVM_DIR/nvm.sh"; nvm install 24; nvm use 24; set -u
fi

echo "Claves para las cuentas de demostración (mínimo 8 caracteres). No se muestran al escribir."
read -rsp "Clave del administrador: " CLAVE_ADMIN; echo
read -rsp "Clave del vendedor: " CLAVE_VENDEDOR; echo
export CLAVE_ADMIN CLAVE_VENDEDOR
[[ ${#CLAVE_ADMIN} -ge 8 && ${#CLAVE_VENDEDOR} -ge 8 ]] || { echo "Cada clave debe tener al menos 8 caracteres."; exit 1; }

(cd backend && npm ci --omit=dev && node scripts/semilla.js)
printf '{ "apiUrl": "%s" }\n' "$API" > frontend/public/config.json
(cd frontend && npm ci && npm run build)
npx -y firebase-tools@14 deploy --only hosting,firestore:rules --project "$GOOGLE_CLOUD_PROJECT"
echo "Sitio: https://$GOOGLE_CLOUD_PROJECT.web.app"
curl -fsS --max-time 90 "$API/api/salud" >/dev/null || { echo "La API no responde en $API. Revisa Render."; exit 1; }

# Prueba el entorno publicado con la misma colección de Postman.
SITIO="https://$GOOGLE_CLOUD_PROJECT.web.app"
CLAVE_WEB=$(curl -fsS "$SITIO/__/firebase/init.json" | node -pe 'JSON.parse(require("fs").readFileSync(0)).apiKey')
npx -y newman@6 run postman/inventario.postman_collection.json \
  --env-var "baseUrl=$API" --env-var "authUrl=https://identitytoolkit.googleapis.com" --env-var "apiKey=$CLAVE_WEB" \
  --env-var "adminCorreo=$ADMIN_EMAILS" --env-var "adminClave=$CLAVE_ADMIN"
echo "Listo. Sitio: $SITIO"
