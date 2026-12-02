# HU-001: Consultar Ejercicios (CU1)

| Campo | Valor |
|---|---|
| Caso de uso | CU1 Consultar ejercicios |
| Contexto | Ejercicios |
| Responsable | Bianca (Persona 3) |
| Prioridad | Media |
| Puntos de historia | A definir en Planning Poker |
| Estado | En progreso |
| Rama | `feature/CU-01-consultar-ejercicios` |

## Historia

Como **entrenador** quiero **consultar el catálogo de ejercicios con su nombre, descripción e imagen, y filtrarlo por nombre**, para **elegir rápido los ejercicios al armar un plan de entrenamiento**.

## Reglas y escenarios que cubre

- Escenarios: E15.
- Permisos: acceso exclusivo para entrenadores (Paso 6).

## Criterios de aceptación (EARS)

- **CA-001.1** Cuando un entrenador autenticado consulta el catálogo de ejercicios sin filtro, entonces el sistema debe listar todos los ejercicios con su identificador, nombre, descripción e imagen (CU1).
- **CA-001.2** Cuando el entrenador escribe un texto en el filtro por nombre, entonces el sistema debe mostrar únicamente los ejercicios cuyo nombre contiene ese texto, sin distinguir mayúsculas, minúsculas ni acentos (CU1).
- **CA-001.3** Si el catálogo se encuentra vacío o ningún ejercicio coincide con el filtro ingresado, entonces el sistema debe devolver una lista vacía y mostrar en la interfaz un mensaje claro sin generar errores.
- **CA-001.4** Si una persona sin sesión iniciada intenta consultar el catálogo de ejercicios, entonces el sistema debe rechazar la solicitud con código de error 401 y solicitar el inicio de sesión (E15).
- **CA-001.5** Si un usuario autenticado con rol cliente intenta acceder al catálogo completo de ejercicios, entonces la interfaz no debe mostrarle esta sección y, ante cualquier petición directa, el sistema debe rechazar la solicitud con código de error 403 informando que el catálogo es exclusivo para entrenadores (Paso 6).
- **CA-001.6** El sistema debe resolver la consulta sobre un modelo de lectura sin modificar el estado de ninguna entidad ni disparar eventos de dominio (Paso 4 y Paso 6).

## Pruebas de usuario

### Escenario 1: Consulta completa del catálogo de ejercicios (CA-001.1)
- **Dado** que existen cargados en el sistema los ejercicios Sentadilla, Press de banca, Peso muerto, Remo con barra y Press militar (todos con imagen y descripción)
- **Cuando** el entrenador Martín accede al catálogo de ejercicios sin aplicar filtros
- **Entonces** el sistema muestra los cinco ejercicios con su nombre, descripción e imagen

### Escenario 2: Filtrado por nombre sin distinguir mayúsculas ni acentos (CA-001.2)
- **Dado** el mismo catálogo de ejercicios cargado en el sistema
- **Cuando** el entrenador Martín escribe "press" en el buscador
- **Entonces** el sistema actualiza el listado mostrando únicamente Press de banca y Press militar

### Escenario 3: Búsqueda sin coincidencias (CA-001.3)
- **Dado** el catálogo de ejercicios cargado
- **Cuando** el entrenador Martín ingresa "dominadas" en el filtro por nombre
- **Entonces** el sistema mantiene la vista sin errores y muestra un mensaje claro indicando que no se encontraron ejercicios para ese criterio

### Escenario 4: Intento de consulta sin sesión iniciada (CA-001.4, E15)
- **Dado** que una persona no inició sesión en el sistema
- **Cuando** intenta consultar el catálogo de ejercicios
- **Entonces** el sistema rechaza la solicitud con código 401 y le pide iniciar sesión antes de validar permisos

### Escenario 5: Rechazo de consulta del catálogo por rol cliente (CA-001.5)
- **Dado** que el cliente Tomás inicia sesión en el sistema con rol cliente
- **Cuando** intenta acceder al catálogo completo de ejercicios
- **Entonces** el sistema rechaza la solicitud con código 403 informando que el catálogo es de acceso exclusivo para entrenadores (Tomás solo visualiza los ejercicios incluidos en su plan vigente)

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-001.1 | `feature/CU-01-consultar-ejercicios` (`0cf16c8`, `2ac0322`, `9ca8070`, `422e49d`) | `listar-catalogo-ejercicios.spec.ts`, `ejercicios-cu1.e2e-spec.ts`, `ejercicio.service.spec.ts`, `ejercicios-list.spec.ts`, `crear-ejercicios.spec.ts` |
| CA-001.2 | `feature/CU-01-consultar-ejercicios` (`0cf16c8`, `2ac0322`, `9ca8070`, `e766c5a`, `422e49d`) | `listar-catalogo-ejercicios.spec.ts`, `ejercicios-cu1.e2e-spec.ts` (tildes, `%`, `_`, mayúsculas acentuadas y `ñ`), `ejercicio.service.spec.ts`, `ejercicios-list.spec.ts`, `crear-ejercicios.spec.ts` |
| CA-001.3 | `feature/CU-01-consultar-ejercicios` (`0cf16c8`, `2ac0322`, `9ca8070`, `422e49d`) | `listar-catalogo-ejercicios.spec.ts`, `ejercicios-cu1.e2e-spec.ts`, `ejercicios-list.spec.ts`, `crear-ejercicios.spec.ts` |
| CA-001.4 (E15) | `feature/CU-01-consultar-ejercicios` (`0cf16c8`, `2ac0322`) | `ejercicios-cu1.e2e-spec.ts` (401 sin token) + `authGuard` en `/crear-ejercicios` |
| CA-001.5 | `feature/CU-01-consultar-ejercicios` (`0cf16c8`, `2ac0322`, `e766c5a`) | `ejercicios-cu1.e2e-spec.ts` (403 rol cliente con mensaje explícito) + `data: { role: 'ADMIN' }` en `/crear-ejercicios` |
| CA-001.6 | `feature/CU-01-consultar-ejercicios` (`0cf16c8`, `2ac0322`, `e766c5a`) | `listar-catalogo-ejercicios.spec.ts` (solo lectura, no invoca `guardar`/`eliminar`), `ejercicio.spec.ts` |

## Notas de alcance

- La columna `descripcion` se agrega y expone en `GET /ejercicios` en esta historia; su carga por API queda cubierta en **HU-002 (CU2 Registrar ejercicio)**.
- El endpoint legado `/plan-entrenamiento/grupos-musculares/:id/ejercicios` se mantiene temporalmente sin cambios de permisos para no afectar pantallas existentes del cliente (como `mi-plan`); el catálogo completo `GET /ejercicios` queda restringido exclusivamente a entrenadores (`CA-001.5`).
