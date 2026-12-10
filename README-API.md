# ComunityClean 2.0 — API Documentada
Base URL: http://localhost:8000

## Público (sin autenticación)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | /api/v1/zones | Listar todas las zonas |
| GET | /api/v1/zones/:code | Zona + horarios + institución + alertas activas |
| POST | /api/v1/reports | Crear reporte (zoneCode, description, image_url, locations, lat, lng) |
| GET | /api/v1/reports/:zoneCode | Listar reportes de una zona |
| GET | /api/v1/users | Listar usuarios |
| POST | /api/v1/users/register | Registro ciudadano |
| POST | /api/v1/users/login | Login |

## Roles (enum)
CIUDADANO · INSTITUCION · ADMIN

## Estados de reporte (enum)
PENDIENTE · EN_GESTION · ATENDIDO · RECHAZADO

## Prioridades (enum)
BAJA · MEDIA · ALTA · URGENTE

## ⚠️ Rutas ROTAS (no usar aún)
- /api/v1/admins/* → usa Mongoose (MongoDB), no Prisma. En reconstrucción.
- /api/v1/users/:id (GET/PUT/DELETE) → mezcla Mongoose. En reconstrucción.
- /api/v1/payment/* → Stripe, eliminado de la 2.0 (no aplica en Cuba).

## Modelo de datos (Prisma)
User, Request (reporte), Zone, Schedule, Alert, Institution, Group, Worker