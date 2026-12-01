# HU-007: Consultar plan de entrenamiento vigente (CU7)

| Campo | Valor |
|---|---|
| Caso de uso | CU7 Consultar plan de entrenamiento |
| Contexto | Planes |
| Responsable | Elbi (Persona 5) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Lista para estimar (base documental de Elbi) |
| Rama | `feature/CU-07-consultar-plan` |

## Historia

Como **cliente** quiero **consultar mi plan vigente, viendo cada día con sus ejercicios planificados (nombre, imagen, descripción y prescripción), sin poder modificarlo** para **saber exactamente qué rutina tengo que hacer en cada jornada**.

## Reglas y escenarios que cubre

- Reglas: R1, R8.
- Escenarios: E6, E13.

## Criterios de aceptación (EARS)

- **CA-007.1** Cuando un cliente activo consulta su plan y tiene un plan vigente, entonces el sistema debe mostrar el plan organizado por número de día, con cada ejercicio planificado, su imagen, descripción y prescripción (series, repeticiones y carga sugerida) (CU7).
- **CA-007.2** Mientras un cliente activo no tenga plan vigente, el sistema debe informarle que todavía no tiene un plan asignado por su entrenador (CU7, E13).
- **CA-007.3** Si un cliente intenta modificar las series, repeticiones, carga o ejercicios de su plan, entonces el sistema debe rechazar el cambio e informar "No podés modificar tu plan" (R1, E6).
- **CA-007.4** Si un cliente dado de baja intenta consultar su plan, entonces el sistema debe bloquear el acceso e informar que está dado de baja (R8).
- **CA-007.5** Si un cliente intenta consultar el plan de otro cliente, entonces el sistema debe negarle el acceso.
- **CA-007.6** Cuando un entrenador consulta el plan de un cliente, entonces el sistema debe mostrarle el plan vigente de ese cliente.

## Pruebas de usuario

### Escenario 1: Consulta del plan vigente (CA-007.1)
- **Dado** que Tomás está activo con el plan "Fuerza 3 días" (Día 1: Sentadilla 4×8 con 60 kg; Día 2: Press de banca 4×8 con 50 kg; Día 3: Peso muerto 3×6 con 80 kg)
- **Cuando** entra a su plan
- **Entonces** ve los 3 días con cada ejercicio, su imagen y su prescripción, en modo solo lectura

### Escenario 2: Cliente sin plan (CA-007.2, E13)
- **Dado** que Lucía está activa pero sin plan
- **Cuando** entra a su plan
- **Entonces** ve un mensaje que le informa que todavía no tiene un plan asignado

### Escenario 3: Intento de modificación (CA-007.3, E6)
- **Dado** que Tomás ve su plan
- **Cuando** intenta cambiar Sentadilla de 4×8 a 3×10
- **Entonces** la pantalla no lo permite y ante un pedido directo el sistema responde "No podés modificar tu plan"

### Escenario 4: Cliente de baja (CA-007.4)
- **Dado** que Carlos está dado de baja
- **Cuando** intenta ver su plan
- **Entonces** el sistema bloquea el acceso e informa que está dado de baja

## Fuera de alcance

- Historial de planes reemplazados.

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-007.1 a CA-007.6 | [Completar] | [Completar] |
| CA-007.4 | `feature/CU-03-estado-cliente` (bloqueo general por baja) | `test/clientes.e2e-spec.ts` |
