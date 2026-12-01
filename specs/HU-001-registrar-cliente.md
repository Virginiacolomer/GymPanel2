# HU-001: Registrar cliente (CU4)

| Campo | Valor |
|---|---|
| Caso de uso | CU4 Registrar cliente |
| Contexto | Usuarios |
| Responsable | Esteban (Persona 1) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Borrador para revisar con el responsable |
| Rama | `feature/CU-04-registrar-cliente` |

## Historia

Como **persona que quiere entrenar en el gimnasio** quiero **crear mi propio usuario indicando si voy 3 o 5 días por semana** para **que mi entrenador me active y me asigne un plan**.

## Reglas y escenarios que cubre

- Reglas: R5, R9. Restricción: email único en el sistema.
- Escenarios: E4, E17.

## Criterios de aceptación (EARS)

- **CA-001.1** Cuando una persona envía nombre, apellido, email, contraseña y días por semana válidos, entonces el sistema debe registrar al cliente en estado CREADO y devolver sus datos sin la contraseña (CU4, R9).
- **CA-001.2** Si los días por semana son distintos de 3 o 5, entonces el sistema debe rechazar el registro e informar que los días por semana deben ser 3 o 5, sin guardar nada (R5, E4).
- **CA-001.3** Si el email ya está registrado en el sistema, entonces el sistema debe rechazar el registro e informar que el email ya está registrado (E17).
- **CA-001.4** Si falta un dato obligatorio o el email no es válido, entonces el sistema debe rechazar el registro e informar qué dato falta o es inválido.
- **CA-001.5** El sistema debe guardar la contraseña como hash y nunca devolverla en una respuesta (Paso 12, seguridad).
- **CA-001.6** Mientras el cliente esté en estado CREADO, el sistema debe impedirle iniciar sesión e informarle que espere la activación de su entrenador (R9, E18).

## Pruebas de usuario

### Escenario 1: Registro exitoso (CA-001.1)
- **Dado** que Ana no tiene usuario
- **Cuando** se registra con email ana@mail.com y 5 días por semana
- **Entonces** queda registrada en estado CREADO y aparece en la lista de clientes pendientes de activación

### Escenario 2: Días por semana inválidos (CA-001.2, E4)
- **Dado** el alta de un cliente nuevo
- **Cuando** se cargan 4 días por semana
- **Entonces** el sistema rechaza el registro con el mensaje "Los días por semana deben ser 3 o 5"

### Escenario 3: Email repetido (CA-001.3, E17)
- **Dado** que ya existe un cliente con el email tomas@mail.com
- **Cuando** se intenta registrar otro cliente con ese email
- **Entonces** el sistema lo rechaza: "El email ya está registrado"

### Escenario 4: Cliente sin activar (CA-001.6)
- **Dado** que Ana está en estado CREADO
- **Cuando** intenta iniciar sesión
- **Entonces** el sistema no la deja entrar y le informa que espere la activación

## Fuera de alcance

- Activar o dar de baja al cliente (HU-003).
- Recuperar la contraseña (Paso 12: sin definir).

## Dudas abiertas

- ¿Los días por semana se pueden cambiar después del registro? ¿Quién los cambia?

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-001.1 a CA-001.6 | [Completar] | [Completar] |
