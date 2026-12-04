# HU-002: Registrar Ejercicio (CU2)

| Campo | Valor |
|---|---|
| Caso de uso | CU2 Registrar ejercicio |
| Contexto | Ejercicios |
| Responsable | Bianca (Persona 3) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | En progreso |
| Rama | `feature/CU-02-registrar-ejercicio` |

## Historia

Como **entrenador** quiero **registrar ejercicios en el catálogo con nombre, descripción e imagen obligatoria, y gestionar el catálogo sin eliminar ejercicios que estén en uso**, para **disponer de ejercicios claros y seguros al armar los planes de entrenamiento de mis clientes**.

## Reglas y escenarios que cubre

- Restricciones: imagen obligatoria en formato JPG, PNG o WEBP de hasta 5 MB en Supabase Storage; nombre único sin distinguir mayúsculas ni espacios sobrantes; no se elimina un ejercicio en uso (Paso 12).
- Escenarios: E14, E15.
- Permisos: acceso exclusivo para entrenadores (`ROLES_GESTION_EJERCICIOS`).

## Criterios de aceptación (EARS)

- **CA-002.1** Cuando un entrenador autenticado registra un ejercicio ingresando nombre no vacío, descripción e imagen válida (formato JPG, PNG o WEBP de hasta 5 MB enviada por `multipart/form-data`), entonces el sistema debe almacenar la imagen en Supabase Storage, persistir el ejercicio con su URL, devolver código 201 con su identificador y dejarlo disponible en el catálogo para armar planes (CU2).
- **CA-002.2** Si el entrenador intenta guardar un ejercicio sin adjuntar una imagen, entonces el sistema debe rechazar la operación sin persistir datos e informar `"El ejercicio necesita una imagen"` (E14).
- **CA-002.3** Si el archivo adjuntado tiene un formato distinto a JPG, PNG o WEBP o supera el tamaño máximo de 5 MB, entonces el sistema debe rechazar la carga sin guardar el ejercicio e informar los formatos y el tamaño máximo permitido (Paso 12).
- **CA-002.4** Si el nombre del ejercicio está vacío o ya existe otro ejercicio registrado con el mismo nombre (sin distinguir mayúsculas ni espacios sobrantes), entonces el sistema debe rechazar el registro sin guardar duplicados y mostrar el motivo legible del error devuelto por el backend (Paso 12).
- **CA-002.5** Si el entrenador intenta eliminar un ejercicio que se encuentra referenciado en algún plan de entrenamiento o en alguna sesión registrada, entonces el sistema debe rechazar la eliminación e informar que el ejercicio está en uso, manteniendo intacto el registro (Paso 12).
- **CA-002.6** Si una persona sin sesión iniciada intenta ingresar a la gestión de ejercicios o enviar una petición para registrar, modificar o eliminar un ejercicio, entonces la interfaz debe impedir el acceso redirigiendo al inicio de sesión y el servidor debe rechazar cualquier petición directa con código de error 401 (E15).
- **CA-002.7** Si un usuario autenticado que no tiene rol de entrenador (por ejemplo, un cliente) intenta registrar, modificar o eliminar un ejercicio, entonces el sistema debe rechazar la operación con código de error 403 e informar que no posee permisos.

## Pruebas de usuario

### Escenario 1: Registro exitoso de ejercicio con imagen válida (CA-002.1)
- **Dado** que el entrenador Martín ha iniciado sesión en el sistema
- **Cuando** accede al formulario de alta de ejercicios, ingresa el nombre "Remo con barra", una descripción, adjunta una imagen JPG de 2,5 MB y confirma
- **Entonces** el sistema guarda la imagen en Supabase Storage, persiste el ejercicio devolviendo código 201 y lo muestra disponible en el catálogo para asignar en planes

### Escenario 2: Rechazo por falta de imagen obligatoria (CA-002.2, E14)
- **Dado** que el entrenador Martín está cargando un ejercicio nuevo
- **Cuando** intenta guardarlo sin adjuntar ninguna imagen
- **Entonces** el sistema rechaza la operación informando "El ejercicio necesita una imagen" y no guarda ningún registro

### Escenario 3: Rechazo por formato o tamaño de imagen inválido (CA-002.3)
- **Dado** que el entrenador Martín está cargando el ejercicio "Zancadas"
- **Cuando** intenta adjuntar un archivo PDF o una imagen que pesa 7 MB (superando el límite de 5 MB)
- **Entonces** el sistema rechaza la carga informando que solo se admiten imágenes JPG, PNG o WEBP de hasta 5 MB, sin crear el ejercicio

### Escenario 4: Rechazo por nombre vacío o duplicado (CA-002.4)
- **Dado** que el ejercicio "Sentadilla" ya se encuentra cargado en el catálogo
- **Cuando** Martín intenta registrar otro ejercicio con nombre "sentadilla" o con el campo nombre vacío
- **Entonces** el sistema rechaza la operación sin guardar duplicados y muestra el mensaje de error correspondiente

### Escenario 5: Rechazo al intentar eliminar un ejercicio en uso (CA-002.5)
- **Dado** que el ejercicio "Sentadilla" forma parte del plan vigente "Fuerza 3 días" del cliente Tomás
- **Cuando** el entrenador Martín intenta eliminar "Sentadilla" del catálogo
- **Entonces** el sistema rechaza la eliminación informando que el ejercicio está en uso y lo conserva en el catálogo

### Escenario 6: Intento de registro sin sesión iniciada (CA-002.6, E15)
- **Dado** que una persona no inició sesión en el sistema
- **Cuando** intenta registrar un ejercicio nuevo
- **Entonces** el sistema rechaza la solicitud con código 401 y le pide iniciar sesión antes de validar permisos

### Escenario 7: Rechazo por falta de permisos de rol (CA-002.7)
- **Dado** que el cliente Tomás inició sesión en el sistema con rol cliente
- **Cuando** intenta enviar una solicitud para registrar, editar o eliminar un ejercicio
- **Entonces** el sistema rechaza la operación con código 403 informando que no posee permisos

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-002.1 | `feature/CU-02-registrar-ejercicio` (`2764c85`, `192925f`, `dee774b`) | `imagen-ejercicio.vo.spec.ts`, `registrar-ejercicio-con-imagen.spec.ts`, `ejercicio-cu2.e2e-spec.ts`, `ejercicio.service.spec.ts` |
| CA-002.2 (E14) | `feature/CU-02-registrar-ejercicio` (`2764c85`, `192925f`, `dee774b`) | `imagen-ejercicio.vo.spec.ts`, `registrar-ejercicio-con-imagen.spec.ts`, `ejercicio-cu2.e2e-spec.ts`, `ejercicio-modal.spec.ts`, `crear-ejercicios.spec.ts` |
| CA-002.3 | `feature/CU-02-registrar-ejercicio` (`2764c85`, `192925f`, `dee774b`) | `imagen-ejercicio.vo.spec.ts`, `registrar-ejercicio-con-imagen.spec.ts`, `ejercicio-cu2.e2e-spec.ts`, `ejercicio-modal.spec.ts` |
| CA-002.4 | `feature/CU-02-registrar-ejercicio` (`2764c85`, `192925f`) | `registrar-ejercicio-con-imagen.spec.ts`, `ejercicio-cu2.e2e-spec.ts` |
| CA-002.5 | `feature/CU-02-registrar-ejercicio` (`ac1e6ce`, `2764c85`, `192925f`, `dee774b`, `5001cdc`) | `eliminar-ejercicio.spec.ts`, `ejercicio-cu2.e2e-spec.ts`, `ejercicio.service.spec.ts`, `crear-ejercicios.spec.ts` |
| CA-002.6 (E15) | `feature/CU-02-registrar-ejercicio` (`2764c85`, `192925f`) | `ejercicio-cu2.e2e-spec.ts` (401 sin token) + `authGuard` en `/crear-ejercicios` |
| CA-002.7 | `feature/CU-02-registrar-ejercicio` (`2764c85`, `192925f`) | `ejercicio-cu2.e2e-spec.ts` (403 rol cliente) + `data: { role: 'ADMIN' }` en `/crear-ejercicios` |

## Notas de alcance y diseño

- Se segregó el puerto `UsoEjercicioEnPlanesQuery` (`USO_EJERCICIO_EN_PLANES_QUERY`) respecto de `PlanesQuery` (principio **I** de SOLID) para que `Ejercicios` consulte si un ejercicio está en uso sin acoplar a otros consumidores como `Sesiones`.
- Se cerró la deuda técnica **DT-03** inyectando un doble en memoria de `AlmacenamientoImagenes` en los tests unitarios y E2E de `HU-002`.
