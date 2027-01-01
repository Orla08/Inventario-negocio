# Inventario de la tienda

Sitio web para controlar productos, categorías y existencias de un negocio pequeño. Proyecto de la ACA de Ingeniería Web, CUN.

| Capa | Tecnología |
|---|---|
| Frontend | Angular 22 y Tailwind CSS 4, en Firebase Hosting |
| Backend | Node.js 22 y Express 5, API REST con OpenAPI |
| Datos | Cloud Firestore |
| Acceso | Firebase Authentication con dos roles: administrador y vendedor |

## Sitio publicado

- Sitio: https://inventario-tienda-f5fea.web.app
- API: https://inventario-negocio-api.onrender.com/api/salud
- Documentación de la API: https://inventario-negocio-api.onrender.com/api/docs/
- Video de sustentación: https://youtu.be/-2w1Kg7Jito

La API usa el plan gratuito de Render. Tras 15 minutos sin uso, la primera respuesta puede tardar cerca de un minuto.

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

1. **API en Render:** crea el servicio con [este enlace](https://render.com/deploy?repo=https://github.com/Orla08/Inventario-negocio). Pide una sola variable, `FIREBASE_CREDENCIALES`: el contenido del JSON que se genera en Firebase, en Configuración del proyecto, Cuentas de servicio.
2. **Sitio en Firebase:** en [Cloud Shell](https://shell.cloud.google.com), ejecuta:

```bash
git clone https://github.com/Orla08/Inventario-negocio.git && cd Inventario-negocio && bash publicar.sh
```

El script pide las claves de las dos cuentas de demostración, carga los datos de ejemplo y publica el sitio y las reglas de Firestore. La llave de la cuenta de servicio nunca se guarda en el repositorio.

Para repetir las pruebas sin publicar de nuevo: `bash probar.sh`. Ejecuta las pruebas automatizadas y la colección de Postman contra el entorno publicado.
