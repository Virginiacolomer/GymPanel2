# HU-010: Calculadora de 1RM y cargas equivalentes (CU10)

| Campo | Valor |
|---|---|
| Caso de uso | CU10 Calcular 1RM (propuesto para el Paso 9) |
| Contexto | Sesiones (o contexto "Progreso", a decidir en el plan de implementación) |
| Responsable | Lourdes (Persona 7) |
| Prioridad | Media |
| Puntos de historia | A definir en Planning Poker |
| Estado | Borrador para revisar con el responsable |
| Rama | `feature/CU-10-calculadora-1rm` |

## Historia

Como **cliente o entrenador** quiero **estimar la carga máxima que se puede levantar en una repetición (1RM) a partir de una serie realizada, y ver la carga equivalente para otras repeticiones** para **saber con qué carga trabajar según el objetivo, sin hacer pruebas de máximo riesgosas**.

## Términos (lenguaje ubicuo)

- **1RM (una repetición máxima):** carga teórica, en kg, que se podría levantar una sola vez en un ejercicio. Es una estimación, no una carga realizada.
- **Carga equivalente:** carga estimada para hacer un número de repeticiones objetivo, calculada desde el 1RM.

## Reglas y escenarios que cubre

- Regla propuesta: fórmula de Epley, `1RM = carga × (1 + repeticiones / 30)`, válida hasta 10 repeticiones; resultados redondeados hacia abajo al múltiplo de 2,5 kg.
- Escenario propuesto: E19.
- Las sugerencias son orientativas y no reemplazan al entrenador.

## Criterios de aceptación (EARS)

- **CA-010.1** Cuando el usuario ingresa una carga mayor que 0 kg y una cantidad de repeticiones entre 1 y 10, entonces el sistema debe mostrar el 1RM estimado con la fórmula de Epley, redondeado hacia abajo al múltiplo de 2,5 kg (E19).
- **CA-010.2** Cuando el usuario indica un número de repeticiones objetivo, entonces el sistema debe mostrar la carga equivalente para ese objetivo, redondeada hacia abajo al múltiplo de 2,5 kg.
- **CA-010.3** Si las repeticiones son más de 10, entonces el sistema debe informar que la estimación no es confiable por encima de 10 repeticiones y no mostrar un resultado.
- **CA-010.4** Si la carga no es mayor que 0 o las repeticiones no son un entero mayor que 0, entonces el sistema debe rechazar el cálculo e informar el dato inválido.
- **CA-010.5** Cuando el cliente calcula desde un ejercicio de su historial, entonces el sistema debe tomar la mejor serie registrada (mayor 1RM estimado) de ese ejercicio como dato de entrada.
- **CA-010.6** El sistema debe mostrar junto al resultado que es una estimación orientativa y que la carga de trabajo la define el entrenador.
- **CA-010.7** El sistema debe calcular sin guardar ni modificar ningún dato (consulta).

## Pruebas de usuario

### Escenario 1: Cálculo desde una serie (CA-010.1, E19)
- **Dado** que Tomás hizo Sentadilla 8 repeticiones con 62,5 kg
- **Cuando** calcula su 1RM
- **Entonces** el sistema muestra 77,5 kg (62,5 × (1 + 8/30) = 79,17, redondeado hacia abajo)

### Escenario 2: Carga equivalente (CA-010.2)
- **Dado** el 1RM de 77,5 kg del Escenario 1
- **Cuando** Tomás pide la carga para 5 repeticiones
- **Entonces** el sistema muestra 65 kg (77,5 / (1 + 5/30) = 66,43, redondeado hacia abajo)

### Escenario 3: Demasiadas repeticiones (CA-010.3)
- **Dado** una serie de 15 repeticiones
- **Cuando** se calcula el 1RM
- **Entonces** el sistema informa que la estimación no es confiable por encima de 10 repeticiones

## Dudas abiertas

- ¿El cálculo se hace en el backend (reutilizable y testeable en el dominio) o en el frontend? Decidir en el plan de implementación.
- Confirmar con el equipo el número E19 al unificar la numeración (E1 a E20).

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-010.1 a CA-010.7 | [Completar] | [Completar] |
