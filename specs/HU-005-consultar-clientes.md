# HU-005: Consultar clientes (CU3)

| Campo | Valor |
|---|---|
| Caso de uso | CU3 Consultar clientes |
| Contexto | Usuarios |
| Responsable | Simona (Persona 2) |
| Prioridad | Media |
| Puntos de historia | A definir en Planning Poker |
| Estado | En desarrollo |
| Rama | `feature/CU-03-estado-cliente` |

## Historia

Como **entrenador** quiero **ver la lista de clientes y filtrarla por estado** para **saber a quién tengo que activar, quiénes están entrenando y quiénes se dieron de baja**.

## Reglas y escenarios que cubre

- Consulta (modelo de lectura): no cambia nada ni genera eventos.
- Relacionada con HU-003 (las acciones de cambio de estado se hacen desde este listado).

## Criterios de aceptación (EARS)

- **CA-005.1** Cuando el entrenador consulta los clientes sin filtro, entonces el sistema debe listar todos los clientes con nombre, apellido, email, días por semana y estado (CU3).
- **CA-005.2** Cuando el entrenador elige un estado (CREADO, ACTIVO o BAJA), entonces el sistema debe listar solo los clientes en ese estado.
- **CA-005.3** Si se pide un estado que no existe, entonces el sistema debe rechazar la consulta e indicar los estados válidos.
- **CA-005.4** El sistema debe listar solo clientes: no incluye entrenadores ni administradores, y nunca devuelve contraseñas.
- **CA-005.5** Si un cliente intenta consultar la lista de clientes, entonces el sistema debe rechazarlo por falta de permisos.
- **CA-005.6** Si ningún cliente cumple el filtro, entonces el sistema debe mostrar un mensaje claro de lista vacía sin errores en la pantalla.
- **CA-005.7** Cuando el entrenador escribe un texto en el buscador, entonces el sistema debe mostrar los clientes cuyo nombre, apellido o DNI contienen ese texto, sin distinguir mayúsculas ni acentos.

## Pruebas de usuario

### Escenario 1: Lista completa (CA-005.1)
- **Dado** los clientes Tomás (activo), Ana (activa), Lucía (activa) y Carlos (baja)
- **Cuando** Martín abre la gestión de clientes
- **Entonces** ve los cuatro, cada uno con su estado

### Escenario 2: Filtro por estado (CA-005.2)
- **Dado** los mismos clientes
- **Cuando** Martín filtra por "Dados de baja"
- **Entonces** ve solo a Carlos

### Escenario 3: Cliente sin permiso (CA-005.5)
- **Dado** que Tomás inició sesión como cliente
- **Cuando** intenta abrir la lista de clientes
- **Entonces** el sistema lo rechaza por falta de permisos

## Fuera de alcance

- Paginación (el volumen de un gimnasio no la justifica en el MVP).

## Dudas abiertas

- Los días por semana se muestran cuando exista el dato (HU-001).

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-005.1 a CA-005.5 | `feature/CU-03-estado-cliente` (d800fe3) | `test/clientes.e2e-spec.ts` (GET /clientes) |
| CA-005.6, CA-005.7 | `feature/CU-03-estado-cliente` (ff2e6f7) | `gestion-usuarios.spec.ts` |
