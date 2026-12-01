# HU-011: Evaluaciones mensuales (CU11)

| Campo | Valor |
|---|---|
| Caso de uso | CU11 Registrar y consultar evaluaciones mensuales (propuesto para el Paso 9) |
| Contexto | A decidir en el plan de implementación (Sesiones o contexto nuevo "Progreso") |
| Responsable | Lourdes (Persona 7) |
| Prioridad | Media |
| Puntos de historia | A definir en Planning Poker |
| Estado | Borrador para revisar con el responsable |
| Rama | `feature/CU-11-evaluaciones-mensuales` |

## Historia

Como **entrenador** quiero **registrar una evaluación física mensual de cada cliente** y, como **cliente**, quiero **ver la evolución de mis evaluaciones** para **medir el progreso más allá de las cargas de cada sesión**.

## Términos (lenguaje ubicuo)

- **Evaluación mensual:** registro de mediciones físicas de un cliente en una fecha. No confundir con *Sesión de entrenamiento*.
- **Peso corporal:** peso del cliente en kg. No confundir con *Carga* (kg movilizados en un ejercicio).

## Reglas y escenarios que cubre

- Reglas propuestas (a confirmar por el equipo): una evaluación por cliente por mes calendario; una evaluación registrada no se modifica (igual que las sesiones).
- Escenario propuesto: E20.

## Criterios de aceptación (EARS)

- **CA-011.1** Cuando el entrenador registra una evaluación de un cliente activo con fecha y al menos una medición (peso corporal, altura, medidas corporales, resistencia o fuerza), entonces el sistema debe guardarla y agregarla a la evolución del cliente (E20).
- **CA-011.2** Si ya existe una evaluación de ese cliente en el mismo mes, entonces el sistema debe rechazar la nueva e informar que ya hay una evaluación ese mes (a confirmar).
- **CA-011.3** Si una medición es negativa, cero cuando no corresponde, o está fuera de un rango posible, entonces el sistema debe rechazar la evaluación e informar el dato inválido.
- **CA-011.4** Si la fecha de la evaluación es futura, entonces el sistema debe rechazarla.
- **CA-011.5** Cuando un cliente o su entrenador consulta las evaluaciones, entonces el sistema debe mostrarlas en orden cronológico con un gráfico de evolución por medición.
- **CA-011.6** Si un cliente intenta registrar una evaluación o ver las de otro cliente, entonces el sistema debe rechazarlo por falta de permisos.
- **CA-011.7** Si el cliente está dado de baja, entonces el sistema debe rechazar el registro de evaluaciones y bloquearle la consulta (R8).
- **CA-011.8** Mientras el cliente no tenga evaluaciones, el sistema debe informarle que todavía no tiene evaluaciones registradas.

## Pruebas de usuario

### Escenario 1: Registro de evaluación (CA-011.1, E20)
- **Dado** que Tomás está activo
- **Cuando** Martín registra su evaluación de noviembre: peso corporal 78 kg y altura 1,75 m
- **Entonces** la evaluación queda guardada y aparece en la evolución de Tomás

### Escenario 2: Segunda evaluación en el mes (CA-011.2)
- **Dado** que Tomás ya tiene la evaluación de noviembre
- **Cuando** Martín intenta registrar otra en noviembre
- **Entonces** el sistema la rechaza

### Escenario 3: Evolución (CA-011.5)
- **Dado** que Tomás tiene evaluaciones de septiembre, octubre y noviembre
- **Cuando** entra a sus evaluaciones
- **Entonces** ve las tres en orden y un gráfico de su peso corporal

## Fuera de alcance

- Interpretar los resultados o generar recomendaciones automáticas.

## Dudas abiertas

- Qué mediciones son obligatorias y en qué unidades (medidas en cm, resistencia y fuerza: ¿con qué prueba?).
- ¿Quién registra: solo el entrenador o también el cliente?
- Confirmar el número E20 al unificar la numeración.

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-011.1 a CA-011.8 | [Completar] | [Completar] |
