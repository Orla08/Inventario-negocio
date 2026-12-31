// Toda la configuración llega por variables de entorno (ver .env.example).
const lista = (v) => (v || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

module.exports = {
  puerto: Number(process.env.PORT) || 8080,
  proyecto: process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT,
  origenes: lista(process.env.ORIGENES_PERMITIDOS || 'http://localhost:4200'),
  administradores: lista(process.env.ADMIN_EMAILS),
  vendedores: lista(process.env.VENDEDOR_EMAILS),
};
