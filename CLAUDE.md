# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Team rules (DDD, SOLID, layering, what the AI may decide on its own) live in `AGENTS.md`; read it before changing code. User stories (HU-001 to HU-011, EARS acceptance criteria) live in `specs/`: read the story before implementing it.

## Repository structure

Monorepo with two independent apps, each with its own dependencies and no shared code:

- `backend/` — NestJS 11 + TypeORM 0.3 + PostgreSQL API
- `frontend/` — Angular 21 (standalone components) + SSR

Run all commands from inside the respective directory (`cd backend` / `cd frontend`), not the repo root. Package manager in the repo today is npm (`package-lock.json`).

## Commands

### Backend (`backend/`)

```bash
npm run start:dev            # dev server with watch mode
npm run build                # nest build
npm run lint                 # eslint --fix
npm run lint:check           # eslint without --fix (what CI runs; includes context-boundary rules)
npm run test                 # jest unit tests (src/**/*.spec.ts)
npm run test -- iniciar-sesion   # run a single test file (jest pattern match)
npm run test:e2e             # e2e tests (test/*.e2e-spec.ts) against DATABASE_URL
npm run migration:run        # apply pending migrations (the app also runs them on startup)
npm run migration:show
npm run migration:generate -- src/database/migrations/<Name>   # diff entities vs DB
npm run seed                 # creates the initial ENTRENADOR from SEED_ENTRENADOR_EMAIL / SEED_ENTRENADOR_PASSWORD
npm run load:test:all        # health + root + login load test (scripts/load-test.mjs)
```

Env vars are documented in `backend/.env.example`. The e2e tests run against the database in `DATABASE_URL`: each test creates its own data (`@gympanel.test` emails, unique name suffixes) and deletes only what it created. CI uses a throwaway Postgres service instead.

### Frontend (`frontend/`)

```bash
ng serve                     # dev server at localhost:4200
ng build                     # production build to dist/frontend/browser
ng test                      # vitest unit tests
ng test -- --testNamePattern="some test"   # run a single test (vitest builder)
```

## Architecture

The codebase is mid-migration to DDD bounded contexts. Out of scope for the product and already removed: memberships/payments, multi-gym, class schedules, superadmin.

### Backend layout

- `src/contexts/<ctx>/{domain,application,infrastructure,presentation}` — target structure. `auth` and `usuarios` are migrated; `auth` is the reference example. Each context exposes a public API in its `index.ts`, plus a framework-free `contrato.ts` when another context's domain needs something from it (`index.ts` also exports modules and entities, so importing it pulls in NestJS and TypeORM); ESLint (`no-restricted-imports`, generated from the folders in `src/contexts`) forbids importing another context's layers and forbids `domain/` from importing other layers or NestJS/TypeORM/Express.
- `src/modules/plan-entrenamiento` — legacy module still to be migrated. `contexts/usuarios` exposes the `UsuariosQuery` port (token `USUARIOS_QUERY`, in `contrato.ts`) that Auth uses instead of the user repository.
- `src/shared/domain` — shared kernel: `DomainError` categories (`NoEncontradoError` 404, `ConflictoError` 409, `ReglaDeNegocioError` 400, `NoAutorizadoError` 401, `ProhibidoError` 403), `Entity`, `ValueObject`, and the `HasherContrasenas` port used by login and registration (bcrypt adapter in `shared/infrastructure`; import `HasherContrasenasModule`). `src/shared/infrastructure/domain-error.filter.ts` maps errors to HTTP with the same body shape as Nest's exceptions.
- `src/app.setup.ts` — global HTTP config (CORS, ValidationPipe, DomainErrorFilter) shared by `main.ts` and the e2e tests.

### Guards and roles

`AuthGuardsModule` (JWT config + `JwtAuthGuard` + `RolesGuard`) is the only place that reads `JWT_SECRET`, and the backend refuses to start in production without it. It is separate from `AuthModule` (login) so that `usuarios` can use the guards and also provide `UsuariosQuery` to the login without a circular dependency. Import them from `contexts/auth` (index). `AuthModule` is only registered in `app.module.ts`.

Authorization is per-route: protected endpoints stack `@UseGuards(JwtAuthGuard, RolesGuard)` with `@Roles(UserRole.ADMIN | UserRole.CLIENTE)`. `JwtAuthGuard` attaches `{ sub, email, role }` to `request.user`. Client-scoped endpoints (`/plan-entrenamiento/mio`) take the user id from `request.user.sub`.

**Controller route ordering matters** — Nest matches routes in declaration order, so static segments (e.g. `ejercicios`, `grupos-musculares`, `mio`, `usuario/:userId`) must be declared *before* a catch-all `@Get(':id')`. Follow the existing ordering in `plan-entrenamiento.controller.ts`.

### Database

`synchronize` is off: every schema change goes through a migration in `src/database/migrations`, and the app runs pending migrations on startup (`migrationsRun`). Connection options are shared by the app and the TypeORM CLI (`src/database/database-options.ts`, `data-source.ts`). Keep table/column names explicit when moving entities. `schema:log` reports 3 jsonb default changes on `plan_entrenamiento` that are a known TypeORM false positive.

### User lifecycle

`User.estado` follows the client lifecycle `creado` → `activo` → `baja` (and `baja` → `activo` to reactivate). The transitions are validated in the domain entity `Usuario` (`activar()`, `darDeBaja()`, `reactivar()`); only clients change state. New registrations (`POST /users`) always land as `role: CLIENTE`, `estado: CREADO`; an admin changes the state with `PATCH /users/:id/estado`, and lists clients with `GET /clientes?estado=` (CU3). Which roles can manage clients lives in `ROLES_GESTION_CLIENTES` (add the trainer role there when it exists). Only `activo` users can log in, and `JwtAuthGuard` re-checks the current state on every request through `UsuariosQuery.buscarEstadoPorId`, so a client set to `baja` gets 403 right away (rules in `contexts/auth/domain/politica-de-acceso.ts`). Clients have `dias_semana` (3 or 5, R5, VO `DiasPorSemana`, column `user.dias_semana`, nullable): `POST /users` accepts it as optional until the register form sends it (DT-16) and `GET /clientes` returns it. Emails are unique system-wide. There is no endpoint to create admins: use `npm run seed`.

### Training plans

`PlanEntrenamiento` does not use child rows per day. A week is modeled as fixed-length (7) `jsonb` array columns on the plan itself: `ejercicios` (`number[] | null` per day), `repeticiones` (`string[] | null` per day, free text kept for the current screens), `prescripciones` (`{ series, repeticiones, carga_kg } | null` per exercise, aligned with `ejercicios`; `null` where an old free-text value could not be parsed), `descripcionesDias` (`string | null` per day). `tipo` distinguishes `predeterminado` (template) vs `editado` (customized plan for one user). A plan never repeats an exercise (R6, whole plan, not per day).

Assignments live in `asignacion_plan` (cliente, plan, `estado` `VIGENTE`/`REEMPLAZADO`, `desde`, `hasta`): one `VIGENTE` per client, enforced by a partial unique index. Assigning a new plan moves the previous one to `REEMPLAZADO` in the same transaction (R10, E16); use cases that change assignments go through `UnidadDeTrabajoPlanes.paraCliente`, which saves the plan and the assignment atomically and serializes changes per client with a Postgres advisory lock and it stays as history: replaced plans are no longer deleted, and a plan in someone's history cannot be deleted. Only `activo` clients can receive a plan (checked through `UsuariosQuery.buscarEstadoPorId`). `User.planEntrenamientoId` is still kept in sync with the vigente plan because Usuarios and the frontend read it (DT-13).

CU6 is `POST /planes` (snake_case body: `cliente_id`, `nombre`, `dias[].numero_dia`, `dias[].ejercicios[]` with `ejercicio_id`, `series`, `repeticiones`, `carga_kg`): creates the client's plan and assigns it. R4 (plan days <= the client's days per week) is checked before saving in `POST /planes`, when assigning a template and when editing a user's plan (`PlanEntrenamiento.verificarDiasDelCliente`). Clients without `dias_semana` are not checked (DT-16).

Other contexts read the client's vigente plan through the `PlanesQuery` port (token `PLANES_QUERY`, framework-free types in `contexts/planes/contrato.ts`, exported by `PlanesModule`): `buscarPlanVigente(clienteId)` returns `{ planId, nombre, cantidadDias, dias[{ numeroDia, ejercicios[{ ejercicioId, series, repeticiones, cargaKg }] }] }` or `null` (E13). It does not check the client's state; that is `UsuariosQuery.buscarEstadoPorId`.

### Frontend: routing, auth state, HTTP

Routes (`app.routes.ts`) are gated by two guards: `authGuard` (`data: { role: 'ADMIN' | 'CLIENTE' }`) blocks unauthenticated/wrong-role access with a `window.alert` + redirect; `publicGuard` on public routes force-logs-out a logged-in user only when navigating home *from* `/menu-admin` or `/menu-cliente` (or with `?fromMenu=1`) — otherwise it redirects a logged-in user to their role's menu. Session (`accessToken` + `currentUser`) lives in `AuthStateService`, backed by `localStorage` (wrapped in try/catch since SSR has no `localStorage`).

`auth.interceptor.ts` attaches the bearer token to every request and centrally handles `401`/`403`: logout + redirect to `/login` on 401, redirect to the role menu on 403, except for login requests, which are left to the login component.

`ver-plan` still has hardcoded "predefined plans" filtered by a frequency that came from the removed memberships; that section no longer shows (pending decision for the Planes frontend owner).

`environment.apiBaseUrl` is swapped at build time via `angular.json` `fileReplacements` (`environment.ts` for dev, `environment.prod.ts` for the `production` config, which is also `ng build`'s default configuration).

## CI and deployment

- CI: `.github/workflows/ci.yml` runs backend lint/build/unit/e2e (with a Postgres service) and frontend build/tests on every PR and on pushes to `develop` and `main`.
- Branches: feature branches start from `develop` and merge into it by PR; `main` only receives merges from `develop` and is what gets deployed.
- Backend → Railway, root directory `backend`, config in `backend/railway.json`, healthcheck at `/health`. Env vars: see `backend/.env.example`.
- Frontend → Vercel, root directory `frontend`, config in `frontend/vercel.json`, build output `dist/frontend/browser`.
- If the Railway backend URL changes, update `frontend/src/environments/environment.prod.ts` and redeploy the frontend — it is not read from an env var at runtime.
