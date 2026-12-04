# HU-009: Consultar historial de sesiones (CU9)

| Campo | Valor |
|---|---|
| Caso de uso | CU9 Consultar historial de sesiones |
| Contexto | Sesiones (core, lectura) |
| Responsable | Lourdes (Persona 7) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Implementada, en revisión |
| Rama | `feature/CU-09-10-11-historial-1rm-evolucion` |

## Historia

Como **cliente o entrenador** quiero **consultar el historial de sesiones de un cliente, con filtro opcional por fechas** para **analizar la evolución de las cargas y el cumplimiento del entrenamiento**.

## Reglas y escenarios que cubre

- Reglas: R7, R8.
- Escenarios: E9, E12 (corregido).

## Criterios de aceptación (EARS)

- **CA-009.1** Cuando un cliente activo o un entrenador consulta el historial de un cliente, entonces el sistema debe listar sus sesiones de la más reciente a la más antigua, con fecha, día del plan, ejercicios, series, repeticiones y carga real (CU9).
- **CA-009.2** Cuando se indica una fecha desde y una fecha hasta, entonces el sistema debe listar solo las sesiones dentro de ese rango, incluidas las de esas fechas, manteniendo el orden.
- **CA-009.3** Si no se indica rango, entonces el sistema debe devolver el historial completo.
- **CA-009.4** Si el período no tiene sesiones, entonces el sistema debe mostrar "No se encontraron sesiones de entrenamiento para el período seleccionado" sin romper la pantalla.
- **CA-009.5** Si la fecha desde es posterior a la fecha hasta, entonces el sistema debe rechazar la consulta e informar el motivo.
- **CA-009.6** El sistema debe mostrar el historial en modo solo lectura, sin opciones de edición ni borrado (R7).
- **CA-009.7** Si un cliente intenta consultar el historial de otro cliente, entonces el sistema debe negarle el acceso.
- **CA-009.8** Si un cliente dado de baja intenta consultar su historial, entonces el sistema debe bloquear el acceso e informar que está dado de baja; su historial se conserva y el entrenador puede seguir consultándolo (R8, E12 corregido).
- **CA-009.9** El sistema debe resolver la consulta sin modificar ningún dato ni generar eventos de dominio (modelo de lectura).

## Pruebas de usuario

### Escenario 1: Historial completo (CA-009.1, CA-009.3)
- **Dado** que Tomás tiene dos sesiones (Día 1: Sentadilla 4×8 con 62,5 kg; Día 2: Press de banca 4×8 con 50 kg)
- **Cuando** entra a su historial sin filtro
- **Entonces** ve las dos sesiones, la más reciente primero, con sus cargas

### Escenario 2: Filtro por fechas (CA-009.2)
- **Dado** que Martín sigue a un cliente con sesiones de todo el año
- **Cuando** filtra el último mes
- **Entonces** ve solo las sesiones de ese mes, en orden

### Escenario 3: Período sin sesiones (CA-009.4)
- **Dado** un cliente activo
- **Cuando** filtra un rango en el que no entrenó
- **Entonces** ve el mensaje de período sin sesiones y la pantalla no se rompe

### Escenario 4: Inmutabilidad (CA-009.6, E10)
- **Dado** que Sofía ve una sesión de Tomás
- **Cuando** intenta cambiar la carga de Sentadilla de 62,5 kg a 70 kg
- **Entonces** no hay campos editables y el sistema rechaza cualquier pedido de modificación

### Escenario 5: Cliente de baja (CA-009.8, E12 corregido)
- **Dado** que Carlos está dado de baja
- **Cuando** intenta ver su historial
- **Entonces** el sistema bloquea el acceso; Martín, en cambio, puede consultar las sesiones de Carlos

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-009.1 a CA-009.9 | `feature/CU-09-10-11-historial-1rm-evolucion` (`7b81faa`) | `rango-fechas.vo.spec.ts`; `consultar-historial-sesiones.spec.ts`; `historial-sesiones.e2e-spec.ts`; `lista-historial-sesiones.spec.ts`; `historial-sesiones.spec.ts`; `sesion.service.spec.ts` |
