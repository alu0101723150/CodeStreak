# CodeStreak · Duolingo de código

App personal para practicar programación cada día: unas 10 preguntas cortas, racha, camino de niveles, XP y una valoración de 1 a 100 por curso. Cursos: **Ruby** (desde cero, para LPP) y **C++** (mantenimiento avanzado).

> Estado: **Fase 3**. Sistema de diseño cerrado (oscuro por defecto y claro), perfil con calendario, protector de racha, ajustes, aviso diario, estadísticas por tema, logros, modo examen LPP y 240 preguntas: Ruby 140 (temas 1-5 de LPP, 14 lecciones) y C++ 100 (10 lecciones avanzadas). Todas las respuestas con código se han comprobado ejecutándolas (Ruby 3.3, g++ 13 -std=c++17).

## Cómo abrirla

Los navegadores no dejan leer los JSON de `data/` si abres `index.html` con doble clic, así que hace falta un servidor local:

```bash
cd CodeStreak
python3 -m http.server 8000
```

Después abre <http://localhost:8000> en el navegador.

**En el móvil (misma wifi):** averigua la IP local del ordenador (por ejemplo `192.168.1.40`) y abre `http://192.168.1.40:8000` en el móvil. El progreso del móvil se guarda en el móvil, aparte del del ordenador.

## Estructura

```
index.html            Página única: pantallas, barra inferior, fondo y pantalla de bienvenida
manifest.json, sw.js  PWA: instalable y sin conexión (caché codestreak-v3)
css/estilos.css       Sistema de diseño: tokens de los dos temas, componentes, pantallas, ejercicios y escritorio
assets/fuentes/       Nunito (títulos y números), Inter (texto) y JetBrains Mono (código), con licencia OFL
assets/iconos/        Iconos de la app
js/resaltado.js       Resaltado de sintaxis Ruby / C++ / shell sin librerías
js/iconos.js          Iconos SVG (macizos para barra e insignias, de línea para acciones)
js/datos.js           Carga y validación de data/*.json
js/ajustes.js         Perfil y preferencias (clave codestreak:ajustes:v1)
js/progreso.js        Racha, protector, calendario, XP, valoración, estadísticas por pregunta y exámenes
js/logros.js          Lista de logros y cálculo de su progreso
js/efectos.js         Sonidos (Web Audio) y vibración
js/ejercicios.js      Un renderizador por tipo de ejercicio
js/leccion.js         Motor de sesión: modo normal y modo examen (contrarreloj)
js/ui.js              Piezas compartidas: cabecera, barras, anillo, avatar, toasts, controles
js/vistas/*.js        Una pantalla por archivo: inicio, camino (+ intro y fin), estadisticas, logros, perfil, ajustes, examen
js/app.js             Arranque, rutas y aviso diario
data/*.json           Cursos (cursos.json, ruby.json, cpp.json)
```

## Pantallas y rutas

| Ruta | Pantalla |
|---|---|
| `#/inicio` | Aviso del día, racha con meta diaria y protectores, cursos y acceso al modo examen |
| `#/camino/<curso>` | Camino de nodos por unidades |
| `#/leccion/<curso>/<lección>` | Presentación y lección (`repaso` = 10 al azar; `tema-<unidad>` = repaso de un tema) |
| `#/estadisticas` | Totales, últimos 7 días, valoración y dominio por tema de cada curso, exámenes |
| `#/logros` | 18 insignias con su progreso |
| `#/perfil` | Avatar y nombre, racha, mejor racha, protector y calendario mensual (toca un día para ver el detalle) |
| `#/ajustes` | Nombre y avatar, tema, tamaño de letra, meta diaria, hora del aviso, sonido, vibración, borrar progreso |
| `#/examen` | Modo examen LPP: formato (10/20/30 preguntas, 8/15/25 min), temas, nota y revisión |

## Añadir contenido (sin tocar el motor)

* **Una pregunta:** añádela a `preguntas` del JSON del curso con el formato del apartado 6.3 y pon su `id` en la lista `preguntas` de una lección. Sin `explicacion` la app la descarta.
* **Una lección:** añade `{ "id", "titulo", "preguntas": [ids] }` a `lecciones` de una unidad.
* **Un curso:** crea `data/<id>.json` (con `metaValoracion` = aciertos que valen 100) y añade el id a `data/cursos.json`.
* **Al añadir lecciones** la valoración no baja; si quieres que el 100 exija también el contenido nuevo, sube `metaValoracion` (entonces sí bajará, a propósito).

## Tipos de ejercicio y su formato JSON

Campos comunes: `id`, `curso`, `unidad`, `nivel`, `tipo`, `enunciado`, `explicacion` (obligatoria), `dificultad`, `temas`, y `codigo` opcional.

| `tipo` | Qué hace el alumno | Campos propios |
|---|---|---|
| `concepto` | Elige la opción correcta | `opciones`, `respuesta` (índice) |
| `completa-codigo` | Elige qué va en el hueco `____` | `codigo`, `opciones`, `respuesta` |
| `salida-por-pantalla` | Elige qué imprime el código | `codigo`, `opciones`, `respuesta` |
| `verdadero-falso` | V o F (con trampa) | `respuesta`: `true`/`false` |
| `ordena-lineas` | Toca las líneas en orden (se barajan solas) | `lineas` (en el orden correcto) |
| `rellena-hueco` | Escribe el hueco; se ignoran los espacios | `codigo` con `____`, `respuesta`: lista de textos aceptados |
| `empareja` | Une concepto ↔ sintaxis | `pares`: `[[izquierda, derecha], …]` (máx. 4) |
| `comparador` | Ve código C++ y elige el equivalente Ruby | `codigoCpp`, `opciones`, `respuesta` |
| `escribe-codigo` | Escribe código corto; se revisan palabras clave y estructura | `solucion`, `comprobacion`: `[{ "regex", "mensaje" }]` |

Ejemplo (`rellena-hueco`):

```json
{ "id": "lpp-t4-03", "tipo": "rellena-hueco",
  "enunciado": "Crea lector y escritor para @nombre.",
  "codigo": "class Persona\n  ____ :nombre\nend",
  "respuesta": ["attr_accessor"],
  "explicacion": "attr_accessor genera nombre y nombre=." }
```

Las lecciones admiten además `descripcion` y `objetivos` (lista), que se ven en la pantalla de introducción.

## Teclado

| Tecla | Acción |
|---|---|
| `1`-`9` | Elige opción / añade línea / lado izquierdo al emparejar |
| `A`-`D` | Lado derecho al emparejar |
| `V` / `F` | Verdadero / falso |
| `Retroceso` | Quita la última línea al ordenar |
| `Enter` | Comprueba / continúa (en el editor de código: `Ctrl+Enter`) |
| `Tab` | Sangra en el editor de código |
| `Esc` | Sale de la lección |

## Reglas

| Qué | Regla |
|---|---|
| Racha | Se activa al completar una lección; +1 si ayer también hubo sesión; vuelve a 0 si se salta un día |
| XP | 10 por acierto, +10 si la sesión es perfecta; repetir una lección completada da la mitad |
| Valoración 1-100 | `mín(100, máx(1, redondeo(100 · A / M)))`. A = suma del **mejor** nº de aciertos de cada lección; M = `metaValoracion` del JSON del curso (Ruby 140, C++ 100). Añadir lecciones no la baja |
| Dominio por tema | Media por unidad: 1 si la última respuesta a la pregunta fue buena, 0,4 si se ha acertado alguna vez, 0 si no |
| Protector de racha | Se empieza con 1, se gana 1 cada 7 días de racha (máx. 2) y se gasta solo uno por día sin sesión |
| Meta diaria | Preguntas respondidas hoy frente a la meta de Ajustes (5-30, por defecto 10) |
| Examen LPP | Preguntas de Ruby repartidas por los temas elegidos; sin corrección hasta el final; nota = aciertos / total × 10; las no respondidas cuentan como fallo; XP = 10 por acierto |
| Repaso | Con todo completado, «Repasar todo» saca 10 preguntas al azar del curso |
| Nodos | Completado ✓, dominado 👑 (100 % de aciertos), actual ★, bloqueado 🔒 |
| Guardado | `localStorage`: `codestreak:progreso:v1` (progreso, se migra solo desde la Fase 2) y `codestreak:ajustes:v1` (perfil y ajustes) |
| Tema | Oscuro por defecto; claro o automático (sigue al sistema) desde Ajustes |
