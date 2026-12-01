# HU-011: Registro y seguimiento opcional de evolución física (CU11)

| Campo | Valor |
|---|---|
| Caso de uso | CU11 Registrar y consultar evaluaciones mensuales (propuesto para el Paso 9) |
| Contexto | A decidir en el plan de implementación (Sesiones o contexto nuevo "Progreso") |
| Responsable | Lourdes (Persona 7) |
| Prioridad | Media |
| Puntos de historia | A definir en Planning Poker |
| Estado | Borrador: el informe solo tiene la historia; los criterios son una propuesta |
| Rama | `feature/CU-11-evaluaciones-mensuales` |

## Historia

Como **cliente** quiero **registrar de forma opcional mis propias mediciones corporales mes a mes (peso corporal, cintura y notas)** para **llevar un control personal de mi cambio físico a mi ritmo, sin que sea una obligación para entrenar**.

## Términos (lenguaje ubicuo)

- **Evaluación mensual:** registro de mediciones físicas de un cliente en una fecha. No confundir con *Sesión de entrenamiento*.
- **Peso corporal:** peso del cliente en kg. No confundir con *Carga* (kg movilizados en un ejercicio).

## Reglas y escenarios que cubre

- Reglas propuestas (a confirmar con Lourdes): registrar mediciones es opcional y nunca bloquea registrar sesiones; una medición por cliente por mes calendario; una medición registrada no se modifica.
- Escenario propuesto: E20.

## Criterios de aceptación (EARS), propuesta

- **CA-011.1** Cuando un cliente activo registra una medición del mes con al menos un dato (peso corporal, cintura o notas), entonces el sistema debe guardarla y agregarla a su evolución física (E20).
- **CA-011.2** Mientras el cliente no tenga mediciones, el sistema debe permitirle entrenar y registrar sesiones con normalidad, e informarle que todavía no cargó mediciones.
- **CA-011.3** Si ya existe una medición del cliente en el mismo mes, entonces el sistema debe rechazar la nueva e informarlo (a confirmar).
- **CA-011.4** Si el peso corporal o la cintura no son mayores que 0, o la fecha es futura, entonces el sistema debe rechazar la medición e informar el dato inválido.
- **CA-011.5** Cuando el cliente consulta su evolución, entonces el sistema debe mostrar sus mediciones en orden cronológico y la diferencia entre dos mediciones mensuales (KR 1.3).
- **CA-011.6** Si un cliente intenta ver las mediciones de otro cliente, entonces el sistema debe negarle el acceso.
- **CA-011.7** Si el cliente está dado de baja, entonces el sistema debe bloquearle el registro y la consulta (R8).

## Pruebas de usuario

### Escenario 1: Registro de medición (CA-011.1, E20)
- **Dado** que Tomás está activo
- **Cuando** registra su medición de noviembre: peso corporal 78 kg y cintura 84 cm
- **Entonces** la medición queda guardada y aparece en su evolución

### Escenario 2: Cliente que no registra mediciones (CA-011.2)
- **Dado** que Ana nunca cargó mediciones
- **Cuando** registra una sesión
- **Entonces** el sistema la guarda con normalidad

### Escenario 3: Evolución (CA-011.5)
- **Dado** que Tomás tiene mediciones de octubre y noviembre
- **Cuando** entra a su evolución
- **Entonces** ve las dos en orden y cuánto cambió su peso corporal y su cintura

## Dudas abiertas

- ¿El entrenador puede ver las mediciones de sus clientes?
- Confirmar el número E20 al unificar la numeración.

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-011.1 a CA-011.8 | [Completar] | [Completar] |
