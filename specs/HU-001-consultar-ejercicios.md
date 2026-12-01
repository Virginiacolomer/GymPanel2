# HU-001: Consultar ejercicios (CU1)

| Campo | Valor |
|---|---|
| Caso de uso | CU1 Consultar ejercicios |
| Contexto | Ejercicios |
| Responsable | Bianca (Persona 3) |
| Prioridad | Media |
| Puntos de historia | A definir en Planning Poker |
| Estado | Borrador para revisar con el responsable |
| Rama | `feature/CU-01-consultar-ejercicios` |

## Historia

Como **entrenador** quiero **consultar el catálogo de ejercicios con su nombre, descripción e imagen, y filtrarlo por nombre** para **elegir rápido los ejercicios al armar un plan**.

## Criterios de aceptación (EARS)

- **CA-001.1** Cuando un entrenador consulta el catálogo, entonces el sistema debe listar los ejercicios con nombre, descripción e imagen (CU1).
- **CA-001.2** Cuando el entrenador escribe un texto en el filtro, entonces el sistema debe mostrar los ejercicios cuyo nombre contiene ese texto, sin distinguir mayúsculas ni acentos.
- **CA-001.3** Si ningún ejercicio coincide con el filtro, entonces el sistema debe mostrar un mensaje claro de lista vacía.
- **CA-001.4** Si un usuario que no inició sesión intenta consultar el catálogo, entonces el sistema debe rechazarlo y pedirle que inicie sesión (E15).

## Pruebas de usuario

### Escenario 1: Catálogo completo (CA-001.1)
- **Dado** los ejercicios Sentadilla, Press de banca, Peso muerto, Remo con barra y Press militar
- **Cuando** Martín abre el catálogo
- **Entonces** ve los cinco con su imagen y descripción

### Escenario 2: Filtro por nombre (CA-001.2)
- **Dado** el mismo catálogo
- **Cuando** Martín filtra por "press"
- **Entonces** ve Press de banca y Press militar

## Dudas abiertas

- ¿El cliente también puede consultar el catálogo, o solo ve los ejercicios de su plan?

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-001.1 a CA-001.4 | [Completar] | [Completar] |
