# CodeStreak · Duolingo de código

App personal para practicar programación cada día: unas 10 preguntas cortas, racha, camino de niveles, XP y una valoración de 1 a 100 por curso. Cursos: **Ruby** (desde cero, para LPP) y **C++** (mantenimiento avanzado).

> Estado: **Fase 2 (primera tanda)**. 9 tipos de ejercicio, rediseño azul tecnológico y 110 preguntas: Ruby 60 (temas 1-4 de LPP, 6 lecciones) y C++ 50 (5 lecciones avanzadas). Todas las respuestas con código se han comprobado ejecutándolas (Ruby 3.3, g++ 13 -std=c++17).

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
index.html          Página principal (las 5 pantallas)
manifest.json       Datos para instalarla como app (PWA)
sw.js               Service worker: funciona sin conexión una vez instalada
css/estilos.css     Aspecto, colores, camino de nodos, modo oscuro
js/app.js           Pantallas y navegación (inicio, camino, intro de lección, fin, progreso)
js/leccion.js       Motor de lecciones: barra, Comprobar/Continuar, feedback y teclado
js/ejercicios.js    Un renderizador por tipo de ejercicio (pintar, montar, corregir, teclado)
js/resaltado.js     Resaltado de sintaxis Ruby / C++ / shell sin librerías
js/iconos.js        Iconos SVG de la interfaz
js/progreso.js      Racha, XP, valoración 1-100 y guardado en localStorage
js/datos.js         Carga de los archivos de contenido
data/cursos.json    Lista de cursos que carga la app
data/ruby.json      Curso de Ruby: unidades, lecciones y preguntas
data/cpp.json       Curso de C++: unidades, lecciones y preguntas
assets/iconos/      Iconos de la app
```

## Añadir contenido (sin tocar el motor)

* **Una pregunta:** añádela a `preguntas` del JSON del curso con el formato del apartado 6.3 y pon su `id` en la lista `preguntas` de una lección. Sin `explicacion` la app la descarta.
* **Una lección:** añade `{ "id", "titulo", "preguntas": [ids] }` a `lecciones` de una unidad.
* **Un curso:** crea `data/<id>.json` y añade el id a `data/cursos.json`.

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
| Valoración 1-100 | Media del **mejor** % de aciertos de cada lección del curso (nunca baja, pero se reparte entre más lecciones al añadir contenido) |
| Repaso | Con todo completado, «Repasar todo» saca 10 preguntas al azar del curso |
| Nodos | Completado ✓, dominado 👑 (100 % de aciertos), actual ★, bloqueado 🔒 |
| Guardado | `localStorage`, clave `codestreak:progreso:v1` |
| Tema | Oscuro o claro según el sistema (el oscuro es el aspecto de referencia) |
