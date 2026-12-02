# HU-005: Registrar entrenador (CU5)

| Campo | Valor |
|---|---|
| Caso de uso | CU5 Registrar entrenador |
| Contexto | Usuarios |
| Responsable | Esteban (Persona 1) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Escrita en el informe (copiada de ahí) |
| Rama | `feature/CU-05-registrar-entrenador` |

## Historia

Como **entrenador** quiero **poder crear una cuenta nueva con ese rol para otro entrenador, ingresando su nombre, apellido, DNI, email y contraseña**, que queda directamente activa.

## Reglas y escenarios que cubre

- Reglas: R2 (solo un entrenador autenticado registra entrenadores; en el futuro podrá restringirse al Administrador). Restricción: email único.
- Escenarios: E8, E15, E17.

## Criterios de aceptación (EARS)

- **CA-005.1** Cuando un entrenador autenticado completa el registro de un nuevo entrenador con datos válidos (nombre y apellido con letras/espacios/apóstrofes/guiones, DNI de 7 u 8 dígitos sin puntos, email con formato válido y contraseña) y confirma, entonces el sistema debe crear la cuenta con rol ENTRENADOR directamente activa, devolver código 201 con sus datos (sin la contraseña) y habilitarlo para iniciar sesión (CU5).
- **CA-005.2** Si un usuario con rol cliente intenta registrar un entrenador, entonces el sistema debe rechazar la petición con código 403 e informar que no tiene permisos (R2).
- **CA-005.3** Si un usuario sin sesión iniciada intenta registrar entrenadores, entonces el sistema debe rechazar la solicitud con código 401 y pedir iniciar sesión (E15).
- **CA-005.4** Si el email ya existe en el sistema, entonces el sistema debe rechazar la operación con error 409 e informar que el email ya está registrado (E17).
- **CA-005.5** Si falta algún campo obligatorio o el formato del email, nombre, apellido o DNI es inválido, entonces el sistema debe rechazar la solicitud con error 400 y mostrar el mensaje del backend.
- **CA-005.6** El sistema debe almacenar la contraseña únicamente como hash y nunca devolverla.
- **CA-005.7** Si en nombre, apellido, DNI o email se ingresan caracteres no permitidos (como etiquetas HTML, scripts o sentencias SQL), entonces el sistema debe rechazar la solicitud con error 400 mediante el mensaje de validación de formato correspondiente (sin mensajes especiales ni detalles técnicos), garantizando que las consultas a la base de datos sean parametrizadas y no se ejecute código.

## Pruebas de usuario

Ver el informe (Parte 2, HU-005): registro exitoso, cliente sin permiso, usuario no autenticado, email duplicado, datos faltantes y SQL injection.

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-005.1 a CA-005.7 | `feature/HU4-HU5` (pendiente de commit) | Back unitarios: `usuario.spec.ts`, `nombre-persona.vo.spec.ts`, `dni.vo.spec.ts`, `verificador-email-disponible.spec.ts`, `registrar-entrenador.spec.ts`, `registrar-entrenador.dto.spec.ts`, `guards-hu005.spec.ts`. Back e2e: `hu005-registrar-entrenador.e2e-spec.ts`. Front unitarios: `auth.guard.spec.ts`, `auth-state.service.spec.ts`, `usuario.service.spec.ts`, `alta-entrenador.spec.ts`, `menu-entrenador.spec.ts`. |
