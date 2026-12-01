# Planning Poker: registro de estimaciones

Facilita: Simona (owner de specs). Participan los 7 integrantes.

## Cómo estimamos

- **Qué se estima:** complejidad, esfuerzo e incertidumbre de la historia completa (back, front y tests), **no horas** (AGENTS.md, sección 10).
- **Escala:** Fibonacci modificada: 1, 2, 3, 5, 8, 13, 21 y **?** (no sé). Si una historia da 21 o más, se divide.
- **Historia de referencia:** se elige al empezar una historia chica y bien entendida, y se le asigna 2 o 3 puntos. Candidata: **HU-003 Consulta de clientes y ciclo de estado** (CU3), porque ya está hecha y todos saben qué incluye. El resto se estima comparando con ella.
- **Definition of Ready** (una historia se estima solo si cumple todo):
  - [ ] Tiene historia, criterios EARS con ID y al menos una prueba de usuario por criterio.
  - [ ] Las reglas y escenarios que cubre están identificados.
  - [ ] El responsable la revisó (deja de ser "Borrador").
  - [ ] Las dudas abiertas que cambian el tamaño están resueltas o anotadas como supuesto.

## Procedimiento por historia (5 a 8 minutos)

1. El responsable lee la historia y los criterios (1 minuto).
2. Preguntas de aclaración. Lo que no se resuelve se anota como **supuesto**.
3. Ronda 1: todos muestran su carta a la vez (por ejemplo con https://planningpokeronline.com o cartas en el chat).
4. Si hay diferencia grande, explican primero el valor más alto y el más bajo.
5. Ronda 2. Si sigue sin consenso, decide el responsable de la historia, tomando el valor más alto en discusión y dejando el motivo.
6. Se anota el consenso acá y en el campo "Puntos de historia" de la historia.

## Registro

Fecha de la sesión: ____ · Historia de referencia: ____ = ____ puntos

| HU | Historia | Responsable | Ronda 1 (Esteban / Simona / Bianca / Virginia / Elbi / Victoria / Lourdes) | Ronda 2 | Consenso | Supuestos y motivos |
|---|---|---|---|---|---|---|
| HU-001 | Consultar ejercicios | Bianca | | | | |
| HU-002 | Registrar ejercicio | Bianca | | | | |
| HU-003 | Consulta de clientes y ciclo de estado | Simona | | | | |
| HU-004 | Registrar cliente | Esteban | | | | |
| HU-005 | Registrar entrenador | Esteban | | | | |
| HU-006 | Crear y asignar plan | Virginia / Elbi | | | | |
| HU-007 | Consultar plan vigente | Elbi | | | | |
| HU-008 | Registrar sesión (core) | Victoria | | | | |
| HU-009 | Historial de sesiones | Lourdes | | | | |
| HU-010 | Calculadora de 1RM | Lourdes | | | | |
| HU-011 | Evolución física opcional | Lourdes | | | | |
| **Total** | | | | | | |

## Después de estimar

- Velocidad del equipo: puntos terminados por sprint (se completa al cerrar cada sprint, para la Parte 5).
- Si una historia real tardó mucho más de lo estimado, anotarlo para la retrospectiva (no para buscar culpables).

| Sprint | Puntos comprometidos | Puntos terminados | Observaciones |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
