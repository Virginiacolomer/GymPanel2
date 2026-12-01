# HU-002: Registrar entrenador y control de permisos por rol (CU5)

| Campo | Valor |
|---|---|
| Caso de uso | CU5 Registrar entrenador |
| Contexto | Usuarios |
| Responsable | Esteban (Persona 1) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Borrador para revisar con el responsable |
| Rama | `feature/CU-05-registrar-entrenador` |

## Historia

Como **administrador** quiero **dar de alta a los entrenadores del gimnasio** para **que puedan armar planes y seguir a sus clientes**.

## Reglas y escenarios que cubre

- Reglas: R2. Restricción: email único. No funcional: todo endpoint exige sesión iniciada.
- Escenarios: E8, E15, E17.

## Criterios de aceptación (EARS)

- **CA-002.1** Cuando el administrador envía nombre, apellido, email y contraseña válidos, entonces el sistema debe registrar al entrenador con rol Entrenador y devolver sus datos sin la contraseña (CU5).
- **CA-002.2** Si un entrenador intenta registrar a otro entrenador, entonces el sistema debe rechazar la operación por falta de permisos e informar "No tenés permiso para registrar entrenadores" (R2, E8).
- **CA-002.3** Si el email ya está registrado en el sistema, entonces el sistema debe rechazar el registro e informar que el email ya está registrado (E17).
- **CA-002.4** Si un usuario que no inició sesión intenta acceder a cualquier funcionalidad, entonces el sistema debe rechazarlo y pedirle que inicie sesión (E15).
- **CA-002.5** El sistema debe validar el rol de quien hace cada acción en el servidor y rechazar con "sin permiso" la que no le corresponde, aunque la interfaz no muestre la opción (Paso 12, seguridad).

## Pruebas de usuario

### Escenario 1: Alta de entrenador (CA-002.1)
- **Dado** que el administrador inició sesión
- **Cuando** registra a Sofía Ruiz como entrenadora
- **Entonces** Sofía queda registrada con rol Entrenador y puede iniciar sesión

### Escenario 2: Entrenador sin permiso (CA-002.2, E8)
- **Dado** que Martín (entrenador) inició sesión
- **Cuando** intenta dar de alta a otro entrenador
- **Entonces** el sistema responde "No tenés permiso para registrar entrenadores" y no guarda nada

### Escenario 3: Sin sesión iniciada (CA-002.4, E15)
- **Dado** un usuario que no inició sesión
- **Cuando** intenta entrar a la lista de clientes
- **Entonces** el sistema lo rechaza y le pide iniciar sesión

## Fuera de alcance

- Crear administradores (se cargan por seed; ver DT-12).
- Dar de baja entrenadores.

## Dudas abiertas

- Rol del administrador en el MVP (Paso 12, DT-12): ¿es un entrenador con permisos extra o un rol aparte?

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-002.1 a CA-002.5 | [Completar] | [Completar] |
