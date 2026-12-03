# HU-004: Registrar cliente (CU4)

| Campo | Valor |
|---|---|
| Caso de uso | CU4 Registrar cliente |
| Contexto | Usuarios |
| Responsable | Esteban (Persona 1) |
| Prioridad | Alta |
| Puntos de historia | A definir en Planning Poker |
| Estado | Escrita en el informe (copiada de ahí) |
| Rama | `feature/CU-04-registrar-cliente` |

## Historia

Como **usuario sin privilegios** quiero **poder crearme una cuenta nueva, ingresando mi nombre, apellido, DNI, email y contraseña** para **luego poder registrar mi progreso en el gimnasio (previa aceptación por un entrenador)**.

## Reglas y escenarios que cubre

- Reglas: R5, R9. Restricción: email único.
- Escenarios: E17, E18.

## Criterios de aceptación (EARS)

- **CA-004.1** Cuando un usuario completa el registro ingresando datos válidos (nombre y apellido con letras/espacios/apóstrofes/guiones, DNI de 7 u 8 dígitos sin puntos, email con formato válido y contraseña) y confirma la operación, entonces el sistema debe crear el cliente con estado inicial CREADO, devolver código 201 con su identificador y datos (excluyendo la contraseña) e incluirlo en la lista de clientes pendientes de activación.
- **CA-004.2** Si se intenta registrar un cliente con un email que ya existe en el sistema, entonces el sistema debe rechazar la operación con error 409 sin crear el registro e informar que el email ya está registrado (E17).
- **CA-004.3** Si falta algún campo obligatorio o el formato del email, nombre, apellido o DNI es inválido, entonces el sistema debe rechazar la solicitud con error 400 y mostrar el mensaje de error devuelto por el backend.
- **CA-004.4** Mientras el cliente permanezca en estado CREADO, el sistema debe impedir el logueo y que se le asigne un plan o que registre sesiones. Si se intenta loguear, se debe mostrar: "Usuario pendiente de activación por un entrenador, consultar personalmente en el gimnasio" (R9, E18).
- **CA-004.5** El sistema debe almacenar la contraseña del cliente únicamente como hash y nunca devolverla en las respuestas de la API (Paso 11 y Paso 12).
- **CA-004.6** Si en nombre, apellido, DNI o email se ingresan caracteres no permitidos (como etiquetas HTML, scripts o sentencias SQL), entonces el sistema debe rechazar la solicitud con error 400 mediante el mensaje de validación de formato correspondiente (sin mensajes especiales ni detalles técnicos), garantizando que las consultas a la base de datos sean parametrizadas y no se ejecute código.

## Pruebas de usuario

Ver el informe (Parte 2, HU-004): registro exitoso, email duplicado, datos faltantes, cliente en estado CREADO e intento de SQL injection.

## Dudas abiertas

- R5 dice que el cliente elige 3 o 5 días por semana, pero el registro no pide ese dato. ¿Se carga al activarlo?

## Trazabilidad

| Criterio | Rama / Commit | Evidencia de testing |
|---|---|---|
| CA-004.1 a CA-004.6 | `feature/HU4-HU5` (pendiente de commit) | Back unitarios: `usuario.spec.ts`, `nombre-persona.vo.spec.ts`, `dni.vo.spec.ts`, `verificador-email-disponible.spec.ts`, `registrar-usuario.spec.ts`, `create-user.dto.spec.ts`, `politica-de-acceso.spec.ts`. Back e2e: `hu004-registrar-cliente.e2e-spec.ts` (sesiones en `CREADO` pendiente de HU-008), `auth.e2e-spec.ts`. Front unitarios: `register.spec.ts`. |
