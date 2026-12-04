# Especificaciones (historias de usuario)

Las historias de usuario de GymPanel viven acá, **una por archivo**. Son la fuente de verdad para Antigravity y para la Parte 2 del informe: el informe copia de estos archivos, no al revés.

## Cómo se trabaja (flujo Antigravity)

1. **Especificación:** el responsable escribe o ajusta su historia desde [`plantilla-historia.md`](plantilla-historia.md): historia, criterios de aceptación en EARS en español, pruebas de usuario con los datos del Paso 10 y dudas abiertas.
2. **Estimación:** la historia se estima en el Planning Poker ([`planning-poker.md`](planning-poker.md)) y se completa "Puntos de historia".
3. **Plan de implementación:** antes de codear, se le pide a Antigravity el plan (archivos a crear o modificar en back y front, tests y checklist), siguiendo `AGENTS.md`.
4. **Aprobación:** el responsable revisa y aprueba el plan.
5. **Código:** rama `feature/CU-XX-nombre`, commits `feat(CUx): ...`, PR a `develop` con revisión cruzada.
6. **Trazabilidad:** al cerrar, se completa la tabla "Trazabilidad" de la historia (rama, commit y evidencia de testing) y la matriz del informe.

## Formato EARS en español

| Tipo | Estructura | Se usa para |
|---|---|---|
| Evento | **Cuando** [condición], **entonces el sistema debe** [...] | Reacción ante una acción |
| Rechazo / error | **Si** [condición inválida], **entonces el sistema debe** [...] | Reglas que se rompen y validaciones |
| Estado | **Mientras** [estado], **el sistema debe** [...] | Comportamiento mientras dura una condición |
| Regla general | **El sistema debe** [...] | Restricciones que aplican siempre |

Cada criterio tiene un ID (`CA-XXX.n`) y termina con la regla o escenario que lo respalda (R1 a R11, E1 a E20).

## Índice

Una historia por caso de uso: HU-001 = CU1 … HU-011 = CU11 (igual que en el informe).

| HU | Historia | CU | Reglas | Escenarios | Responsable | Estado |
|---|---|---|---|---|---|---|
| [HU-001](HU-001-consultar-ejercicios.md) | Consultar ejercicios | CU1 | — | E15 | Bianca | Borrador |
| [HU-002](HU-002-registrar-ejercicio.md) | Registrar ejercicio | CU2 | Imagen obligatoria, no borrar en uso | E14 | Bianca | Borrador |
| [HU-003](HU-003-consultar-clientes-y-estado.md) | Consulta de clientes y ciclo de estado | CU3 + Activar / Dar de baja | R8, R9 | E11, E12, E18 | Simona | Implementada, en revisión |
| [HU-004](HU-004-registrar-cliente.md) | Registrar cliente | CU4 | R5, R9 | E17, E18 | Esteban | En el informe |
| [HU-005](HU-005-registrar-entrenador.md) | Registrar entrenador | CU5 | R2 | E8, E15, E17 | Esteban | En el informe |
| [HU-006](HU-006-crear-y-asignar-plan.md) | Crear y asignar plan | CU6 | R3, R4, R6, R9, R10, R11 | E1, E3, E5, E7, E16 | Virginia (back), Elbi (front) | Implementada (back + front), en revisión |
| [HU-007](HU-007-consultar-plan-vigente.md) | Consultar plan vigente | CU7 | R1, R8 | E6, E13 | Elbi | Frontend implementado, en revisión |
| [HU-008](HU-008-registrar-sesion.md) | Registrar sesión (core) | CU8 | R1, R7, R8, R9 | E2, E9, E10, E11, E13, E18 | Victoria | Implementada, en revisión |
| [HU-009](HU-009-historial-de-sesiones.md) | Historial de sesiones | CU9 | R7, R8 | E9, E12 | Lourdes | En el informe |
| [HU-010](HU-010-calculadora-1rm.md) | Calculadora de 1RM | CU10 | Epley | E19 (propuesto) | Lourdes | En el informe |
| [HU-011](HU-011-evaluaciones-mensuales.md) | Evolución física opcional | CU11 | A confirmar | E20 (propuesto) | Lourdes | Borrador |

"Borrador" significa que la escribió la dueña de specs como punto de partida y el responsable tiene que revisarla antes de estimar. "En el informe" significa que se copió de lo que el responsable ya escribió.

## Decisiones y supuestos tomados al escribir las historias

- **Numeración:** una historia por caso de uso, como en el cuerpo del informe. HU-003 suma a CU3 el ciclo de estado del cliente (activar, dar de baja, reactivar), porque se hace desde el mismo listado. La matriz de trazabilidad del informe todavía usa la numeración vieja y hay que actualizarla.
- **E12 corregido:** decía que un cliente dado de baja "ve sus sesiones anteriores", lo que contradice R8. Se aplica la decisión (b) del Paso 12: no accede ni consulta; su historial se conserva y el entrenador sí lo ve.
- **E19 y E20** se proponen para CU10 y CU11; confirmar al unificar la numeración de la Parte 1.
- **Carga** reemplaza a "Peso" para la masa movilizada en un ejercicio; **Peso corporal** es la medición de la evaluación mensual.
- **R2 actualizada:** un entrenador autenticado registra a otros entrenadores (no hay Administrador en el MVP).
- Decisiones del Paso 12 aplicadas: (a) el entrenador activa y da de baja; (b) cliente de baja no accede; (c) los planes no se editan, se reemplazan; (d) la fecha de la sesión la pone el servidor.
