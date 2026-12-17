# Youmee

Plateforme de location de voitures : catalogue, réservation en ligne, paiement Stripe et back-office d'administration.
Projet du module Développement Web Full-Stack, HESTIM.

## Structure (monorepo)

| Dossier | Contenu |
|---|---|
| `api/` | Backend NestJS 11, TypeORM, PostgreSQL, Redis (BullMQ), Stripe |
| `frontend/` | Application Angular 21 (site public + admin) |
| `docker-compose.yml` | Postgres et Redis pour le développement |

## Démarrage

```bash
pnpm install:all          # dépendances des deux projets
cp api/.env.example api/.env   # puis renseigner les secrets
pnpm db:up                # Postgres + Redis
pnpm migrate              # migrations TypeORM
pnpm dev:api              # http://localhost:3000 (Swagger : /api/docs)
pnpm dev:front            # http://localhost:4200
```

Les deux projets gardent leur propre `package.json` et leur `pnpm-lock.yaml`.
