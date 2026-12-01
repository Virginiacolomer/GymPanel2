# HU-004: Catálogo de ejercicios (CU1 y CU2)

| Campo | Valor |
|---|---|
| Caso de uso | CU1 Consultar ejercicios, CU2 Registrar ejercicio |
| Contexto | Ejercicios |
| Responsable | Bianca (Persona 3) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Borrador para revisar con el responsable |
| Rama | `feature/CU-02-catalogo-ejercicios` |

## Historia

Como **entrenador** quiero **cargar ejercicios con nombre, descripción e imagen y consultarlos** para **poder elegirlos al armar los planes de mis clientes**.

## Reglas y escenarios que cubre

- Restricciones: imagen obligatoria; no se elimina un ejercicio en uso (Paso 12).
- Escenarios: E14.

## Criterios de aceptación (EARS)

- **CA-004.1** Cuando el entrenador registra un ejercicio con nombre, descripción e imagen válidos, entonces el sistema debe guardarlo y dejarlo disponible para armar planes (CU2).
- **CA-004.2** Si el ejercicio se envía sin imagen, entonces el sistema debe rechazarlo e informar "El ejercicio necesita una imagen", sin guardar nada (E14).
- **CA-004.3** Si la imagen no tiene un formato o tamaño permitido, entonces el sistema debe rechazarla e informar los formatos y el tamaño aceptados.
- **CA-004.4** Si el nombre está vacío o ya existe otro ejercicio con el mismo nombre, entonces el sistema debe rechazar el registro e informar el motivo.
- **CA-004.5** Cuando un entrenador consulta el catálogo, entonces el sistema debe listar los ejercicios con nombre, descripción e imagen, con filtro opcional por nombre (CU1).
- **CA-004.6** Si se intenta eliminar un ejercicio que está en un plan o en una sesión registrada, entonces el sistema debe rechazar la eliminación e informar que el ejercicio está en uso.
- **CA-004.7** Si un cliente intenta registrar, modificar o eliminar un ejercicio, entonces el sistema debe rechazarlo por falta de permisos.

## Pruebas de usuario

### Escenario 1: Alta con imagen (CA-004.1)
- **Dado** que Martín inició sesión
- **Cuando** registra "Remo con barra" con descripción e imagen
- **Entonces** el ejercicio aparece en el catálogo

### Escenario 2: Alta sin imagen (CA-004.2, E14)
- **Dado** que Martín carga un ejercicio
- **Cuando** lo guarda sin imagen
- **Entonces** el sistema responde "El ejercicio necesita una imagen" y no lo guarda

### Escenario 3: Filtro por nombre (CA-004.5)
- **Dado** el catálogo con Sentadilla, Press de banca, Peso muerto, Remo con barra y Press militar
- **Cuando** Martín filtra por "press"
- **Entonces** ve Press de banca y Press militar

### Escenario 4: Ejercicio en uso (CA-004.6)
- **Dado** que Sentadilla está en el plan "Fuerza 3 días" de Tomás
- **Cuando** Martín intenta eliminarla
- **Entonces** el sistema lo rechaza porque el ejercicio está en uso

## Fuera de alcance

- Grupos musculares como regla de negocio (solo se usan para ordenar el catálogo).

## Dudas abiertas

- Formatos, tamaño máximo de imagen y dónde se guardan (Paso 12: sin definir; hoy JPG, PNG o WEBP hasta 5 MB en Supabase Storage).
- ¿El filtro por nombre es "contiene" o "comienza con"? (se propone "contiene", sin distinguir mayúsculas ni acentos).

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-004.1 a CA-004.7 | [Completar] | [Completar] |
