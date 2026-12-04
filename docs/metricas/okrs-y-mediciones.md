# OKRs y mediciones de GymPanel (Parte 5)

Responsable: Virginia (Persona 4, Líder de Métricas y OKRs). Fuente para la Parte 5 del informe ("Marco de OKRs", "Cuadro de métricas" y "Metodología e instrumentación").

> **Estado:** el marco de OKRs es una **propuesta para aprobar en equipo** (sale del bloque 1 del orden del día de la llamada de alineación). Las mediciones de API y concurrencia ya están hechas; la prueba cronometrada de sesión espera a CU8.

## 1. Marco de OKRs (propuesta)

Criterio de `AGENTS.md` sección 10: el KR mide un **resultado** (outcome), no una tarea. Pregunta de control para cada KR: *¿se podría cumplir sin que ocurra el cambio buscado?* Si la respuesta es sí, el KR no sirve.

### O1 — Agilidad: el cliente registra su entrenamiento sin fricción, en la sala

| KR | Meta | Cómo se mide | Control |
|---|---|---|---|
| KR1.1 | El 100 % de los clientes de prueba registra una sesión completa en **menos de 2 minutos**, sin ayuda | Prueba cronometrada (sección 3.3), al menos 5 personas | Es resultado: mide lo que vive el cliente, no si existe la pantalla |
| KR1.2 | **p95 < 200 ms** en los endpoints del flujo del cliente (consultar plan, registrar sesión) con 50 usuarios simultáneos | `npm run load:test:*` (sección 3.1) | Resultado técnico observable por el cliente |

### O2 — Integridad: el historial y los planes son confiables

| KR | Meta | Cómo se mide | Control |
|---|---|---|---|
| KR2.1 | **0 clientes con más de un plan VIGENTE** (R10), también bajo concurrencia | Consulta de control en la base después de la prueba de carga (sección 3.2) | Resultado: la base no queda inconsistente |
| KR2.2 | **0 sesiones modificadas** después de registradas (R7) | Auditoría al cierre del sprint (cuando exista CU8) | Resultado: el historial no cambia |
| KR2.3 | **100 % de las reglas R1–R11** con al menos un test automático que la rompe a propósito | Matriz de trazabilidad (Elbi) | ⚠️ Se acerca a "output": se acepta porque la evidencia es un test que falla si la regla se rompe |

### O3 — Calidad: lo que se integra funciona

| KR | Meta | Cómo se mide | Control |
|---|---|---|---|
| KR3.1 | **0 respuestas HTTP 500** en e2e y en pruebas de carga | Salida de `test:e2e` y del script de carga | Resultado: el usuario no ve errores internos |
| KR3.2 | **100 % de los PR** a `develop` con CI en verde antes del merge | Historial de PR en GitHub | ⚠️ Es de proceso; se deja porque sostiene KR3.1 |

## 2. Cuadro de métricas

| Métrica | Fórmula / fuente | Objetivo | Valor medido | Estado |
|---|---|---|---|---|
| Latencia p95 `GET /plan-entrenamiento/mio` (50 concurrentes) | script de carga | < 200 ms | **152 ms** | ✅ |
| Latencia p95 `POST /planes` (20 concurrentes, mismo cliente) | script de carga | < 200 ms | **151 ms** | ✅ |
| Latencia p95 `POST /auth/login` (50 concurrentes) | script de carga | < 200 ms | **335 ms** | ❌ ver hallazgo 2 |
| Errores 500 en `POST /planes` concurrente | script de carga | 0 | **0** de 3364 (antes de la corrección: 3772 de 4410) | ✅ |
| Clientes con más de un VIGENTE después de la carga | consulta de control | 0 | **0** | ✅ |
| Planes creados sin asignar por fallas | consulta de control | 0 | **0** nuevos después de la corrección | ✅ |
| e2e en verde | `npm run test:e2e` | 100 % | **81 / 81** | ✅ |
| Unitarios en verde | `npm test` | 100 % | **112 / 112** | ✅ |
| Registro de sesión < 2 min | prueba cronometrada | 100 % | pendiente (CU8) | ⏳ |

## 3. Metodología e instrumentación

### 3.1 Latencia y concurrencia

- **Herramienta:** `backend/scripts/load-test.mjs`. Cada "usuario" repite la petición durante el tiempo indicado; informa RPS, errores y latencia p50/p95/p99. Escenarios: `health`, `root`, `login` (los de siempre) y, nuevos, `plan-mio` (CU7) y `planes-crear` (CU6).
- **Entorno (1/12/2026):** backend compilado (`node dist/main.js`) y PostgreSQL 17 local en la misma máquina: Intel Core i5-1135G7, 8 GB de RAM, Windows 11, Node 22.18. **No** se midió contra Railway/Supabase: una prueba de carga contra producción afecta al servicio y a la base compartida. Los valores sirven para comparar versiones y detectar problemas; en producción se suma la latencia de red.
- **Datos:** un entrenador, un cliente activo de 5 días con plan vigente y 5 ejercicios.
- **Cómo repetirlo:**
  ```bash
  cd backend
  # backend levantado contra una base de PRUEBA
  API_URL=http://localhost:3100 LOAD_CONCURRENCY=50 LOAD_DURATION_SEC=20 npm run load:test:login
  LOAD_TOKEN_CLIENTE=... npm run load:test:plan-mio
  LOAD_TOKEN_ENTRENADOR=... LOAD_CLIENTE_ID=... LOAD_EJERCICIO_IDS=1,2,3,4,5 LOAD_CONCURRENCY=20 npm run load:test:planes-crear
  ```

**Resultados**

| Escenario | Concurrencia | Duración | Peticiones | Errores | p50 | p95 | p99 |
|---|---|---|---|---|---|---|---|
| `GET /health` | 50 | 20 s | 77 661 | 0 | 11 ms | 21 ms | 29 ms |
| `POST /auth/login` | 50 | 20 s | 3 485 | 0 | 285 ms | 335 ms | 362 ms |
| `GET /plan-entrenamiento/mio` | 50 | 20 s | 8 387 | 0 | 115 ms | 152 ms | 172 ms |
| `POST /planes` (antes de la corrección) | 20 | 20 s | 4 410 | **3 772 (500)** | 86 ms | 132 ms | 164 ms |
| `POST /planes` (después) | 20 | 20 s | 3 364 | 0 | 114 ms | 151 ms | 202 ms |
| `POST /auth/login` | 1 | 10 s | 478 | 0 | 21 ms | 24 ms | — |
| `GET /plan-entrenamiento/mio` | 1 | 10 s | 2 643 | 0 | 3 ms | 6 ms | — |
| `POST /planes` | 1 | 10 s | 1 522 | 0 | 6 ms | 10 ms | — |

### 3.2 Integridad bajo concurrencia (R10)

Después de cada prueba de `POST /planes` se consultó la base:

```sql
-- clientes con mas de un plan vigente (debe dar 0 filas)
SELECT cliente_id FROM asignacion_plan WHERE estado = 'VIGENTE'
GROUP BY cliente_id HAVING count(*) > 1;
-- planes creados para un cliente que nunca quedaron asignados
SELECT count(*) FROM plan_entrenamiento p WHERE p.tipo = 'editado'
  AND NOT EXISTS (SELECT 1 FROM asignacion_plan a WHERE a.plan_id = p.id);
```

Además queda un e2e permanente: 10 asignaciones simultáneas al mismo cliente responden 201 y dejan un solo VIGENTE (`planes-cu6.e2e-spec.ts`, "R10 con concurrencia").

### 3.3 Prueba cronometrada de registro de sesión (< 2 min) — pendiente de CU8

Se corre cuando esté CU8 (Victoria), con el front desplegado:

1. **Participantes:** al menos 5 personas que no hayan desarrollado la pantalla, con cuenta de cliente ACTIVO y un plan vigente de 3 días (datos del Paso 10, "Fuerza 3 días").
2. **Consigna:** "Registrá la sesión del Día 1 que acabás de hacer" (Sentadilla 4×8 con 62,5 kg, E2). Desde el celular, con la sesión ya iniciada.
3. **Medición:** cronómetro desde que toca "Registrar sesión" hasta que ve la confirmación. Se anotan el tiempo, si pidió ayuda y los errores que vio.
4. **Criterio:** pasa si el 100 % lo logra en menos de 120 s sin ayuda (KR1.1).
5. **Evidencia:** planilla con los tiempos y una grabación de pantalla de una corrida.

## 4. Hallazgos

1. **Asignaciones simultáneas daban error 500 y dejaban planes sueltos (corregido).** Con 20 asignaciones a la vez para el mismo cliente, el 86 % de las respuestas fue 500: dos pedidos leían el mismo plan vigente y el segundo chocaba contra el índice único. La base nunca quedó con dos VIGENTE (R10 se sostuvo), pero cada fallo dejaba un plan creado sin asignar. **Acción:** Unit of Work con bloqueo por cliente (commit `d5b538c`, DT-15 resuelta). Después del cambio: 0 errores.
2. **El login supera los 200 ms con 50 usuarios simultáneos** (p95 335 ms; con un solo usuario, 24 ms). Es el costo de bcrypt, que es intencionalmente lento para proteger las contraseñas, y en producción se usan más rondas (10 contra 8 en esta prueba), así que va a ser mayor. **Propuesta para el equipo:** dejar el login fuera de KR1.2 (se hace una vez por sesión, no en cada registro) en vez de bajar la seguridad. Lo decide el equipo.
