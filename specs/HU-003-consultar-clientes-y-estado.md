# HU-003: Consulta de clientes y ciclo de estado del cliente (CU3)

| Campo | Valor |
|---|---|
| Caso de uso | CU3 Consultar clientes + comandos Activar cliente y Dar de baja cliente (Paso 6) |
| Contexto | Usuarios (el bloqueo por estado lo aplica Auth en cada request) |
| Responsable | Simona (Persona 2) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker (historia de referencia) |
| Estado | Implementada en `feature/CU-03-estado-cliente`, falta revisión |
| Rama | `feature/CU-03-estado-cliente` |

## Historia

Como **entrenador** quiero ver la lista de clientes filtrada por estado y poder activarlos, darlos de baja o reactivarlos, para que solo los clientes habilitados puedan recibir un plan y registrar sesiones, sin perder el historial de los que dejan de venir.

## Reglas y escenarios que cubre

- Reglas: R8, R9. Decisión del Paso 12: el entrenador activa, da de baja y reactiva.
- Escenarios: E11, E12 (corregido), E18.

## Ciclo de estado

```
CREADO --activar--> ACTIVO --dar de baja--> BAJA
                       ^                      |
                       +------reactivar-------+
```

## Criterios de aceptación (EARS)

- **CA-003.1** Cuando el entrenador consulta los clientes sin filtro, entonces el sistema debe listar todos los clientes con nombre, apellido, DNI, email y estado, sin incluir entrenadores ni contraseñas (CU3).
- **CA-003.2** Cuando el entrenador elige un estado (CREADO, ACTIVO o BAJA), entonces el sistema debe listar solo los clientes en ese estado (CU3).
- **CA-003.3** Si se pide un estado que no existe, entonces el sistema debe rechazar la consulta e indicar los estados válidos.
- **CA-003.4** Cuando el entrenador activa a un cliente en estado CREADO, entonces el sistema debe pasarlo a ACTIVO y permitirle iniciar sesión (R9).
- **CA-003.5** Cuando el entrenador da de baja a un cliente ACTIVO, entonces el sistema debe pasarlo a BAJA conservando sus datos, su plan y su historial (R8).
- **CA-003.6** Cuando el entrenador reactiva a un cliente en BAJA, entonces el sistema debe pasarlo a ACTIVO y el cliente recupera el acceso.
- **CA-003.7** Si se pide cualquier otra transición (por ejemplo, dar de baja a un cliente CREADO o volver un cliente a CREADO), entonces el sistema debe rechazarla e informar el motivo sin cambiar el estado.
- **CA-003.8** Mientras un cliente esté en BAJA, el sistema debe rechazar cualquier acción suya (iniciar sesión, consultar su plan o su historial, registrar sesiones) con código 403 e informar "El cliente está dado de baja" (R8, E11, E12).
- **CA-003.9** Si un cliente es dado de baja mientras tiene la sesión iniciada, entonces el sistema debe rechazar su siguiente acción con código 403 y cerrar su sesión, sin esperar a que venza el token (R8).
- **CA-003.10** Mientras un cliente esté en estado CREADO, el sistema debe impedirle iniciar sesión y operar, sin guardar ningún cambio (R9, E18).
- **CA-003.11** Si un cliente intenta consultar la lista de clientes o cambiar el estado de un usuario, entonces el sistema debe rechazarlo con código 403.
- **CA-003.12** El sistema debe aplicar el ciclo de estado solo a clientes: los entrenadores no se activan ni se dan de baja desde esta funcionalidad.

## Pruebas de usuario

### Escenario 1: Lista completa (CA-003.1)
Dado que existen Tomás, Ana y Lucía (activos) y Carlos (dado de baja), Cuando Martín abre la gestión de clientes, Entonces ve a los cuatro, cada uno con su estado.

### Escenario 2: Filtro por estado (CA-003.2)
Dado los mismos clientes, Cuando Martín elige el filtro "Dados de baja", Entonces ve solo a Carlos.

### Escenario 3: Activación (CA-003.4)
Dado que Ana se registró y está en estado CREADO, Cuando Martín la activa, Entonces Ana pasa a ACTIVO y puede iniciar sesión.

### Escenario 4: Baja que conserva el historial (CA-003.5)
Dado que Carlos está ACTIVO y tiene sesiones registradas, Cuando Martín lo da de baja y confirma, Entonces Carlos pasa a BAJA y sus sesiones siguen guardadas.

### Escenario 5: Cliente de baja intenta registrar una sesión (CA-003.8, E11)
Dado que Carlos está dado de baja, Cuando intenta registrar una sesión, Entonces el sistema responde "El cliente está dado de baja" y no guarda nada.

### Escenario 6: Baja con la sesión abierta (CA-003.9)
Dado que Tomás inició sesión, Cuando Martín lo da de baja y Tomás intenta ver su plan, Entonces el sistema le informa que está dado de baja y cierra su sesión.

### Escenario 7: Transición inválida (CA-003.7)
Dado que Ana está en estado CREADO, Cuando se intenta darla de baja, Entonces el sistema lo rechaza con el mensaje "No se puede pasar un cliente de creado a baja".

### Escenario 8: Reactivación (CA-003.6)
Dado que Carlos está dado de baja, Cuando Martín lo reactiva, Entonces Carlos vuelve a ACTIVO y puede consultar su plan y su historial.

## Fuera de alcance

- Eliminar clientes activos: dar de baja reemplaza al borrado para conservar el historial.
- Mostrar días por semana en el listado (llega con HU-004).

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-003.1, CA-003.2, CA-003.3, CA-003.11 | `feature/CU-03-estado-cliente` (d800fe3, ff2e6f7) | `test/clientes.e2e-spec.ts` (GET /clientes), `gestion-usuarios.spec.ts` |
| CA-003.4 a CA-003.7, CA-003.12 | `feature/CU-03-estado-cliente` (b2c3e1e) | `usuario.spec.ts` (ciclo de estado), `test/clientes.e2e-spec.ts` (transiciones) |
| CA-003.8, CA-003.9, CA-003.10 | `feature/CU-03-estado-cliente` (9c893e4, ff2e6f7) | `politica-de-acceso.spec.ts`, `test/clientes.e2e-spec.ts` (bloqueo R8) |
