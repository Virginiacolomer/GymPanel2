# HU-003: Activación, baja y reactivación del cliente

| Campo | Valor |
|---|---|
| Caso de uso | Comandos Activar cliente y Dar de baja cliente (Paso 6) |
| Contexto | Usuarios (el bloqueo lo aplica Auth en cada request) |
| Responsable | Simona (Persona 2) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | En desarrollo |
| Rama | `feature/CU-03-estado-cliente` |

## Historia

Como **entrenador** quiero **activar a los clientes que se registran, dar de baja a los que dejan de venir y reactivarlos si vuelven** para **que solo los clientes habilitados puedan recibir un plan y registrar sesiones, sin perder su historial**.

## Reglas y escenarios que cubre

- Reglas: R8, R9. Decisión del Paso 12 (a): el entrenador activa y da de baja.
- Escenarios: E11, E12 (corregido), E18.

## Ciclo de estado

```
CREADO --activar--> ACTIVO --dar de baja--> BAJA
                       ^                      |
                       +------reactivar-------+
```

## Criterios de aceptación (EARS)

- **CA-003.1** Cuando el entrenador activa a un cliente en estado CREADO, entonces el sistema debe pasarlo a ACTIVO y permitirle iniciar sesión (R9).
- **CA-003.2** Cuando el entrenador da de baja a un cliente ACTIVO, entonces el sistema debe pasarlo a BAJA conservando sus datos, su plan y su historial de sesiones (R8).
- **CA-003.3** Cuando el entrenador reactiva a un cliente en BAJA, entonces el sistema debe pasarlo a ACTIVO y el cliente debe recuperar el acceso a su plan y su historial.
- **CA-003.4** Si se pide una transición distinta de las tres anteriores (por ejemplo, dar de baja a un cliente CREADO o volver un cliente a CREADO), entonces el sistema debe rechazarla e informar el motivo, sin cambiar el estado.
- **CA-003.5** Mientras un cliente esté en BAJA, el sistema debe rechazar cualquier acción suya (iniciar sesión, consultar su plan o su historial, registrar sesiones) informando que está dado de baja (R8, E11, E12).
- **CA-003.6** Si un cliente es dado de baja mientras tiene la sesión iniciada, entonces el sistema debe rechazar su siguiente acción e informarle que está dado de baja, sin esperar a que venza su sesión (R8).
- **CA-003.7** Mientras un cliente esté en CREADO, el sistema debe rechazar cualquier acción suya, incluido registrar sesiones, sin guardar nada (R9, E18).
- **CA-003.8** Si un cliente intenta activar, dar de baja o reactivar a otro usuario, entonces el sistema debe rechazarlo por falta de permisos.
- **CA-003.9** El sistema debe aplicar el ciclo de estado solo a clientes: los entrenadores y administradores no se activan ni se dan de baja desde esta funcionalidad.

## Pruebas de usuario

### Escenario 1: Activación (CA-003.1)
- **Dado** que Ana se registró y está en CREADO
- **Cuando** Martín la activa
- **Entonces** Ana pasa a ACTIVO y puede iniciar sesión

### Escenario 2: Baja que conserva el historial (CA-003.2)
- **Dado** que Carlos está ACTIVO y tiene sesiones registradas
- **Cuando** Martín lo da de baja
- **Entonces** Carlos pasa a BAJA y sus sesiones siguen guardadas (el entrenador puede consultarlas)

### Escenario 3: Cliente de baja intenta registrar una sesión (CA-003.5, E11)
- **Dado** que Carlos está dado de baja
- **Cuando** intenta registrar una sesión
- **Entonces** el sistema responde "El cliente está dado de baja" y no guarda nada

### Escenario 4: Cliente de baja intenta ver su historial (CA-003.5, E12 corregido)
- **Dado** que Carlos está dado de baja
- **Cuando** intenta consultar su historial de sesiones
- **Entonces** el sistema bloquea el acceso e informa que está dado de baja

### Escenario 5: Baja con la sesión abierta (CA-003.6)
- **Dado** que Tomás inició sesión
- **Cuando** Martín lo da de baja y Tomás intenta ver su plan
- **Entonces** el sistema le informa que está dado de baja y cierra su sesión

### Escenario 6: Cliente sin activar (CA-003.7, E18)
- **Dado** un cliente en estado CREADO
- **Cuando** intenta registrar una sesión
- **Entonces** el sistema lo rechaza y no guarda nada

### Escenario 7: Transición inválida (CA-003.4)
- **Dado** que Ana está en CREADO
- **Cuando** se intenta darla de baja
- **Entonces** el sistema lo rechaza: "No se puede pasar un cliente de creado a baja"

### Escenario 8: Reactivación (CA-003.3)
- **Dado** que Carlos está dado de baja
- **Cuando** Martín lo reactiva
- **Entonces** Carlos vuelve a ACTIVO y puede consultar su plan e historial

## Fuera de alcance

- Eliminar clientes: dar de baja reemplaza al borrado para conservar el historial.

## Dudas abiertas

- E12 original decía que un cliente de baja "ve sus sesiones anteriores", lo que contradice R8. Se corrige según la decisión (b) del Paso 12: no accede ni consulta.
- Mientras no exista el rol Entrenador (HU-002), activa y da de baja el administrador.

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-003.1, CA-003.2, CA-003.3, CA-003.4, CA-003.9 | `feature/CU-03-estado-cliente` (b2c3e1e) | `usuario.spec.ts` (ciclo de estado), `test/clientes.e2e-spec.ts` (transiciones) |
| CA-003.5, CA-003.6, CA-003.7 | `feature/CU-03-estado-cliente` (9c893e4) | `politica-de-acceso.spec.ts`, `test/clientes.e2e-spec.ts` (bloqueo R8) |
| CA-003.8 | `feature/CU-03-estado-cliente` | `test/clientes.e2e-spec.ts` (403 para un cliente) |
