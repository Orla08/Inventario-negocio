# Inventario de la tienda

Sitio web para controlar productos, categorías y existencias de un negocio pequeño. Proyecto de la ACA de Ingeniería Web, CUN.

| Capa | Tecnología |
|---|---|
| Frontend | Angular 22 y Tailwind CSS 4, en Firebase Hosting |
| Backend | Node.js 22 y Express 5, API REST con OpenAPI |
| Datos | Cloud Firestore |
| Acceso | Firebase Authentication con dos roles: administrador y vendedor |

## Ejecutar en local

Requiere Node.js 22.22 o superior y Java 21 (lo usa el emulador de Firestore). Abre una terminal para cada paso:

```bash
npx firebase-tools@14 emulators:start --project demo-inventario
```

```bash
cd backend && npm install && cp .env.example .env
CLAVE_ADMIN=local-admin-123 CLAVE_VENDEDOR=local-vende-123 node --env-file=.env scripts/semilla.js
npm run dev
```

```bash
cd frontend && npm install && npm start
```

El sitio queda en http://localhost:4200 y la documentación de la API en http://localhost:8080/api/docs. Las cuentas locales son `admin@tienda.test` y `vendedor@tienda.test`, y solo existen en el emulador.

## Pruebas

```bash
cd backend && npm test
cd frontend && npm test -- --watch=false
npx newman run postman/inventario.postman_collection.json -e postman/local.postman_environment.json
```

## Publicar

1. Escribe la dirección del servidor en `frontend/public/config.json`.
2. Compila con `npm run build` dentro de `frontend`.
3. Ejecuta `npx firebase-tools@14 deploy --only hosting,firestore:rules --project ID_DEL_PROYECTO`.

El servidor recibe su configuración por variables de entorno (ver `backend/.env.example`). La llave de la cuenta de servicio nunca se guarda en el repositorio.
