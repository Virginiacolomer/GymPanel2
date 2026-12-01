# HU-006: Crear y asignar plan de entrenamiento (CU6)

| Campo | Valor |
|---|---|
| Caso de uso | CU6 Crear y asignar plan de entrenamiento |
| Contexto | Planes |
| Responsable | Virginia (backend, Persona 4) y Elbi (frontend, Persona 5) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Lista para estimar (base documental de Elbi) |
| Rama | `feature/CU-06-crear-asignar-plan` |

## Historia

Como **entrenador** quiero **armar un plan de entrenamiento organizado por días con sus ejercicios planificados y prescripciones (series, repeticiones y carga opcional en kg), y asignárselo a un cliente activo** para **que cuente con una rutina personalizada lista para ejecutar y registrar sus sesiones**.

## Reglas y escenarios que cubre

- Reglas: R3, R4, R6, R9, R10, R11. Decisión del Paso 12 (c): los planes no se editan, se reemplazan.
- Escenarios: E1, E3, E5, E7, E16.

## Criterios de aceptación (EARS)

- **CA-006.1** Cuando el entrenador selecciona un cliente ACTIVO, define un nombre de plan, configura una cantidad de días menor o igual a los días por semana del cliente (3 o 5) con al menos un ejercicio planificado por día y confirma, entonces el sistema debe crear el plan en estado VIGENTE y mostrarlo en el perfil del cliente (R4, E1).
- **CA-006.2** Cuando el entrenador asigna un plan nuevo a un cliente que ya tiene un plan vigente, entonces el sistema debe pasar el plan anterior a REEMPLAZADO y dejar el nuevo como único plan vigente (R10, R11, E16).
- **CA-006.3** Si el plan tiene más días que los días por semana del cliente, entonces el sistema debe rechazar la operación sin guardar nada e informar el motivo (R4, E3).
- **CA-006.4** Si el mismo ejercicio aparece más de una vez en el plan, entonces el sistema debe rechazar el plan e informar que el ejercicio ya está incluido (R6, E5).
- **CA-006.5** Si un cliente intenta crear o asignar un plan, entonces el sistema debe rechazarlo por falta de permisos e informar "No tenés permiso para crear planes" (R3, E7).
- **CA-006.6** Si el cliente está en estado CREADO o BAJA, entonces el sistema debe rechazar la asignación e informar que el cliente debe estar activo (R9).
- **CA-006.7** Si una prescripción tiene series o repeticiones que no son enteros mayores que 0, o una carga negativa, entonces el sistema debe rechazar el plan e informar el dato inválido (Paso 12, integridad).

## Pruebas de usuario

### Escenario 1: Asignación exitosa (CA-006.1, E1)
- **Dado** que Martín y Ana (ACTIVA, 5 días por semana, sin plan) existen
- **Cuando** Martín crea "Hipertrofia 5 días" con 5 días y se lo asigna a Ana
- **Entonces** el plan queda VIGENTE y Ana lo ve en su perfil

### Escenario 2: Reemplazo de plan (CA-006.2, E16)
- **Dado** que Tomás tiene el plan vigente "Fuerza 3 días"
- **Cuando** Martín le asigna un plan nuevo de 3 días
- **Entonces** el nuevo queda VIGENTE y "Fuerza 3 días" pasa a REEMPLAZADO

### Escenario 3: Más días que los del cliente (CA-006.3, E3)
- **Dado** que Tomás va 3 días por semana
- **Cuando** Martín intenta asignarle un plan de 5 días
- **Entonces** el sistema lo rechaza y no asigna nada

### Escenario 4: Ejercicio repetido (CA-006.4, E5)
- **Dado** que Martín arma un plan
- **Cuando** agrega Sentadilla en el Día 1 y otra vez en el Día 3
- **Entonces** el sistema rechaza el guardado: "El ejercicio Sentadilla ya está en el plan"

### Escenario 5: Cliente sin permiso (CA-006.5, E7)
- **Dado** que Tomás inició sesión como cliente
- **Cuando** intenta crear un plan
- **Entonces** el sistema responde "No tenés permiso para crear planes"

### Escenario 6: Cliente no activo (CA-006.6)
- **Dado** un cliente en CREADO o BAJA
- **Cuando** Martín intenta asignarle un plan
- **Entonces** el sistema lo rechaza: el cliente debe estar activo

## Fuera de alcance

- Editar un plan ya asignado (decisión c: se reemplaza).

## Dudas abiertas

- R11 (dar de baja un plan usado por varios clientes): ¿un plan puede estar asignado a más de un cliente? Hoy existen planes "predeterminados" que se copian.

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-006.1 a CA-006.7 | [Completar] | [Completar] |
