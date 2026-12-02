# HU-008: Registro de Sesión de Entrenamiento (CU8, core domain)

| Campo | Valor |
|---|---|
| Caso de uso | CU8 Registrar sesión de entrenamiento |
| Contexto | Sesiones (core) |
| Responsable | Victoria (Persona 6) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Implementada, en revisión |
| Rama | `feature/CU-08-registrar-sesion` |

## Historia

Como **cliente activo** quiero **registrar de forma rápida y sencilla los ejercicios, series, repeticiones y cargas reales ejecutados en un día de mi plan vigente** para **dejar constancia confiable e inmutable de mi entrenamiento diario y alimentar mi historial de evolución**.

## Reglas y escenarios que cubre

- Reglas: R1, R7, R8, R9. Decisión del Paso 12 (d): la fecha la asigna el servidor.
- Escenarios: E2, E9, E10, E11, E13, E15, E18.
- Objetivo verificable del Paso 1 y OKR 1 (KR 1.1): registrar la sesión completa en menos de 2 minutos (meta exigente: ≤ 90 s en ≥ 85% de los casos).

## Criterios de aceptación (EARS)

- **CA-008.1** El sistema debe permitir que un cliente autenticado en estado `ACTIVO` y con un `Plan Vigente` registre una nueva sesión de entrenamiento seleccionando un día válido de su plan y cargando los ejercicios realizados con sus series, repeticiones y carga efectiva en kilogramos (opcional) (CU8, E2).
- **CA-008.2** Cuando el cliente selecciona un día del plan en la interfaz, entonces el sistema debe precargar los ejercicios planificados y sus prescripciones como referencia para agilizar el registro en menos de 2 minutos (meta KR 1.1: ≤ 90 s), sin modificar nunca el plan original definido por el entrenador (R1).
- **CA-008.3** El sistema debe asignar automáticamente la fecha actual del servidor en formato ISO 8601 (no futura) al confirmar la sesión, impidiendo que el usuario manipule la fecha de ejecución (Paso 12).
- **CA-008.4** El sistema debe asociar la sesión exclusivamente al cliente autenticado en la sesión activa, denegando con código de error 403 cualquier intento de registrar una sesión para otro cliente o desde un rol distinto a cliente.
- **CA-008.5** Si el cliente intenta guardar una sesión sin ejercicios realizados, con un día inexistente en su plan vigente, con un ejercicio que no pertenezca a ese día del plan (o repetido en la misma sesión), con series o repeticiones menores o iguales a 0 (o no enteras), o con una carga negativa, entonces el sistema debe rechazar la operación sin guardar datos y mostrar el motivo legible del error (Paso 12, integridad).
- **CA-008.6** Si un cliente en estado `BAJA` intenta registrar una sesión de entrenamiento, entonces el sistema debe rechazar la operación con código 403 sin persistir datos e informar que el cliente se encuentra dado de baja (R8, E11).
- **CA-008.7** Si un cliente en estado `CREADO` (todavía no activado por un entrenador) intenta registrar una sesión, entonces el sistema debe rechazar la operación con código 403 sin guardar datos e informar que su cuenta debe estar activa (R9, E18).
- **CA-008.8** Si un cliente en estado `ACTIVO` no posee un `Plan Vigente` asignado, entonces el sistema debe impedir el registro de sesiones e informar "No tenés un plan asignado." sin guardar datos (E13).
- **CA-008.9** Si un usuario no autenticado intenta registrar una sesión, entonces el sistema debe rechazar la solicitud devolviendo un código de error 401 y solicitar el inicio de sesión (E15).
- **CA-008.10** Una vez confirmada la sesión de entrenamiento, el sistema debe almacenarla de forma estrictamente inmutable: no debe exponer acciones en la interfaz y ante cualquier petición de edición o eliminación (`PUT`/`PATCH`/`DELETE`) debe rechazarla con código 403 e informar "No podés modificar sesiones de clientes." sin alterar los registros (R7, E10).
- **CA-008.11** Cuando se completa un registro válido, entonces el sistema debe devolver la confirmación (código 201) con el identificador, fecha y detalle de la sesión, dejándola disponible de inmediato en el historial de evolución (CU9, E9).

## Pruebas de usuario

### Escenario 1: Registro exitoso de sesión de entrenamiento (CA-008.1, CA-008.3, CA-008.11, E2)
- **Dado** que el cliente Tomás está en estado `ACTIVO` y tiene asignado el `Plan Vigente` "Fuerza 3 días" (Día 1: Sentadilla 4×8 con 60 kg)
- **Cuando** selecciona el Día 1, ajusta la carga efectiva de Sentadilla a 62,5 kg manteniendo 4×8 y confirma el registro
- **Entonces** el sistema guarda la sesión con la fecha actual asignada por el servidor, confirma el registro (201), la deja disponible en su historial y mantiene intacta la prescripción original de 60 kg en su plan

### Escenario 2: Rechazo por cliente dado de baja (CA-008.6, E11)
- **Dado** que el cliente Carlos se encuentra en estado `BAJA` en el sistema
- **Cuando** intenta registrar una nueva sesión de entrenamiento
- **Entonces** el sistema rechaza la operación con 403 informando que el cliente está dado de baja y no persiste ningún registro

### Escenario 3: Rechazo por cliente sin plan asignado (CA-008.8, E13)
- **Dado** que la cliente Lucía está en estado `ACTIVO` pero todavía no tiene ningún plan asignado por un entrenador
- **Cuando** intenta acceder al registro de sesión o enviar una solicitud de guardado
- **Entonces** el sistema impide el registro, informa "No tenés un plan asignado." y no guarda datos

### Escenario 4: Rechazo por cliente en estado CREADO (CA-008.7, E18)
- **Dado** que un cliente recién registrado se encuentra en estado `CREADO` pendiente de activación
- **Cuando** intenta registrar una sesión de entrenamiento
- **Entonces** el sistema rechaza la operación con 403 sin guardar ninguna sesión

### Escenario 5: Rechazo por datos inválidos en los ejercicios realizados (CA-008.5)
- **Dado** que Tomás está activo y con su `Plan Vigente` asignado
- **Cuando** intenta confirmar una sesión sin ejercicios cargados, con un día o ejercicio que no pertenece a su plan, con 0 repeticiones, o con una carga de -5 kg
- **Entonces** el sistema rechaza el guardado, mantiene el formulario visible sin perder los datos ingresados y muestra el motivo legible del error

### Escenario 6: Inmutabilidad de una sesión ya registrada (CA-008.10, E10)
- **Dado** que Tomás ya tiene registrada la sesión del Escenario 1 (Sentadilla 4×8 con 62,5 kg)
- **Cuando** el propio Tomás o la entrenadora Sofía intenta editar la carga a 70 kg o eliminar la sesión
- **Entonces** la interfaz no habilita opciones de modificación/borrado y el backend rechaza cualquier petición directa con 403 ("No podés modificar sesiones de clientes.") manteniendo el registro intacto

### Escenario 7: Intento de registro sin autenticación o por otro usuario (CA-008.4, CA-008.9, E15)
- **Dado** que una persona no inició sesión en el sistema (o intenta registrar a nombre de otro cliente / con rol entrenador)
- **Cuando** intenta registrar una sesión de entrenamiento
- **Entonces** el sistema rechaza la solicitud sin token con código 401, y con 403 si intenta registrar para otro cliente o con rol distinto a cliente

## Fuera de alcance

- Corregir o anular una sesión ya registrada (Paso 12: no se permite).
- Registrar una sesión con fecha elegida manualmente por el cliente.

## Decisiones de negocio cerradas

- **Múltiples sesiones por día (1A):** Se permite registrar más de una sesión del mismo día del plan en la misma fecha (doble turno o repetición de bloque); el frontend deshabilita el botón mientras guarda para evitar dobles envíos accidentales.
- **Sesión parcial (2A):** Se permite omitir ejercicios del día del plan siempre que se registre al menos 1 ejercicio perteneciente a ese día.
- **Inmutabilidad explícita (3A):** Además de no exponer métodos de modificación/borrado en el agregado `SesionEntrenamiento`, el backend rechaza explícitamente `PUT`/`PATCH`/`DELETE /sesiones/:id` con `403` y el mensaje `"No podés modificar sesiones de clientes."` (E10, R7).

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-008.1 a CA-008.11 (Backend) | `feature/CU-08-registrar-sesion` | `cantidad.vo.spec.ts`, `carga.vo.spec.ts`, `fecha-sesion.vo.spec.ts`, `sesion-entrenamiento.spec.ts`, `registrar-sesion.spec.ts`, `consultar-plan-para-sesion.spec.ts`, `test/sesiones.e2e-spec.ts` |
| CA-008.1, CA-008.2, CA-008.5, CA-008.8, CA-008.10, CA-008.11 (Frontend) | `feature/CU-08-registrar-sesion` | `sesion.service.spec.ts`, `formulario-sesion.spec.ts`, `registrar-sesion.spec.ts` |
| CA-008.6, CA-008.7 (Bloqueo por estado en `JwtAuthGuard`) | `feature/CU-03-estado-cliente` + `feature/CU-08-registrar-sesion` | `test/clientes.e2e-spec.ts`, `test/sesiones.e2e-spec.ts` |
