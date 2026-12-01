# HU-008: Registrar sesión de entrenamiento (CU8, core domain)

| Campo | Valor |
|---|---|
| Caso de uso | CU8 Registrar sesión de entrenamiento |
| Contexto | Sesiones (core) |
| Responsable | Victoria (Persona 6) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Borrador para revisar con el responsable |
| Rama | `feature/CU-08-registrar-sesion` |

## Historia

Como **cliente** quiero **registrar rápido lo que entrené en un día de mi plan (ejercicios, series, repeticiones y carga real)** para **llevar un seguimiento exacto de mi evolución**.

## Reglas y escenarios que cubre

- Reglas: R1, R7, R8, R9. Decisión del Paso 12 (d): la fecha la asigna el servidor.
- Escenarios: E2, E9, E10, E11, E13, E18.
- Objetivo verificable del Paso 1: registrar la sesión completa en menos de 2 minutos.

## Criterios de aceptación (EARS)

- **CA-008.1** Cuando un cliente activo con plan vigente elige un día de su plan y envía los ejercicios realizados con series, repeticiones y carga, entonces el sistema debe guardar la sesión con la fecha del servidor (ISO 8601) y agregarla a su historial (CU8, E2).
- **CA-008.2** Cuando el cliente abre el registro de un día, entonces el sistema debe precargar los ejercicios de ese día con la prescripción del plan como valores sugeridos, para que solo cambie lo que hizo distinto (objetivo < 2 min).
- **CA-008.3** Si el cliente no tiene un plan vigente, entonces el sistema debe rechazar el registro e informar "No tenés un plan asignado", sin guardar nada (E13).
- **CA-008.4** Si el cliente está dado de baja o todavía no fue activado, entonces el sistema debe rechazar el registro sin guardar nada (R8, R9, E11, E18).
- **CA-008.5** Si el día no pertenece al plan vigente del cliente, o un ejercicio no está en ese día del plan, entonces el sistema debe rechazar el registro e informar el motivo.
- **CA-008.6** Si una cantidad de series o repeticiones no es un entero mayor que 0, o una carga es negativa, entonces el sistema debe rechazar el registro e informar el dato inválido (Paso 12, integridad).
- **CA-008.7** El sistema debe conservar las sesiones registradas sin cambios: nadie (cliente, entrenador ni administrador) puede modificarlas ni eliminarlas, y cualquier intento debe ser rechazado con "No podés modificar sesiones de clientes" (R7, E10).
- **CA-008.8** Cuando el entrenador consulta las sesiones de un cliente, entonces el sistema debe mostrarle la sesión con las cargas reales registradas (R7, E9).

## Pruebas de usuario

### Escenario 1: Registro exitoso (CA-008.1, E2)
- **Dado** que Tomás tiene el plan "Fuerza 3 días"
- **Cuando** registra la sesión del Día 1: Sentadilla 4×8 con 62,5 kg
- **Entonces** la sesión queda guardada con fecha y aparece en su historial

### Escenario 2: Registro cronometrado (CA-008.2)
- **Dado** que Tomás abre el Día 1
- **Cuando** confirma la prescripción cambiando solo la carga
- **Entonces** termina el registro en menos de 2 minutos (medición del OKR O1)

### Escenario 3: Sin plan (CA-008.3, E13)
- **Dado** que Lucía no tiene plan asignado
- **Cuando** intenta registrar una sesión
- **Entonces** el sistema responde "No tenés un plan asignado"

### Escenario 4: Cliente de baja (CA-008.4, E11)
- **Dado** que Carlos está dado de baja
- **Cuando** intenta registrar una sesión
- **Entonces** el sistema responde "El cliente está dado de baja" y no guarda nada

### Escenario 5: Sesión inmutable (CA-008.7, E10)
- **Dado** la sesión de Tomás del Escenario 1
- **Cuando** Sofía intenta cambiar el peso a 70 kg
- **Entonces** el sistema responde "No podés modificar sesiones de clientes" y la sesión no cambia

### Escenario 6: Consulta del entrenador (CA-008.8, E9)
- **Dado** la sesión de Tomás del Escenario 1
- **Cuando** Sofía consulta las sesiones de Tomás
- **Entonces** ve Sentadilla 4×8 con 62,5 kg

## Fuera de alcance

- Corregir o anular una sesión (Paso 12: no se permite).
- Registrar una sesión con fecha pasada.

## Dudas abiertas

- ¿Se puede registrar más de una sesión del mismo día del plan en la misma fecha?
- ¿Se pueden omitir ejercicios del día (sesión parcial)?

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-008.1 a CA-008.8 | [Completar] | [Completar] |
| CA-008.4 | `feature/CU-03-estado-cliente` (bloqueo general por baja) | `test/clientes.e2e-spec.ts` |
