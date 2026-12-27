# CodeStreak · Duolingo de código

App personal para practicar programación cada día: unas 10 preguntas cortas, racha, camino de niveles, XP y una valoración de 1 a 100 por curso. Cursos: **Ruby** (desde cero, para LPP), **C++** (mantenimiento avanzado) y **SQL** (Tema 3 de Bases de Datos).

> Estado: **Fase 4**. Logo oficial (monograma CS en SVG) y colores exactos de `docs/guia-de-diseno-codestreak.md`, sesión «Repasar falladas», exportar e importar el progreso, lista para GitHub Pages y 770 preguntas: Ruby 400 (banco reescrito por temas de LPP: 5 temas × 8 lecciones de 10), C++ 130 (13 lecciones de mantenimiento avanzado) y SQL 240 (6 niveles mezclados tipo examen × 4 lecciones de 10). Todas las respuestas con código se han comprobado ejecutándolas (Ruby 3.3, g++ 13 -std=c++17, PostgreSQL 16; en SQL, salvo disparadores, permisos y sintaxis que ese motor no implementa).

## Cómo abrirla

Los navegadores no dejan leer los JSON de `data/` si abres `index.html` con doble clic, así que hace falta un servidor local:

```bash
cd CodeStreak
python3 -m http.server 8000
```

Después abre <http://localhost:8000> en el navegador.

**En el móvil (misma wifi):** averigua la IP local del ordenador (por ejemplo `192.168.1.40`) y abre `http://192.168.1.40:8000` en el móvil. El progreso del móvil se guarda en el móvil, aparte del del ordenador (puedes pasarlo con Ajustes → Exportar / Importar progreso).

## Publicar en GitHub Pages (desde la rama `main`)

La app ya está preparada: todas las rutas son relativas, hay un `.nojekyll` para que GitHub sirva los archivos tal cual, y el manifest y el service worker funcionan dentro de la subcarpeta `/CodeStreak/`.

1. Asegúrate de que en `main` están estos archivos **en la raíz del repositorio** (`index.html`, `sw.js`, `manifest.json`, `.nojekyll`, `css/`, `js/`, `data/`, `assets/`). La carpeta `docs/` con la guía de diseño puede seguir ahí.
2. En GitHub abre el repositorio → **Settings** → **Pages** (menú de la izquierda, sección *Code and automation*).
3. En **Build and deployment** → **Source**, elige **Deploy from a branch**.
4. En **Branch** elige `main` y la carpeta **`/ (root)`** (no `/docs`, que tiene la guía y no la app) y pulsa **Save**.
5. Espera uno o dos minutos: en la pestaña **Actions** verás el despliegue «pages build and deployment». Cuando acabe, la app estará en:

   **https://alu0101723150.github.io/CodeStreak/**

6. En el iPhone, abre esa dirección en Safari → Compartir → **Añadir a pantalla de inicio**. En Android, Chrome ofrece **Instalar app**.

Notas:

* Con una cuenta gratuita, Pages solo funciona si el repositorio es **público**. Para usarlo con un repositorio privado hace falta GitHub Pro (gratis con el GitHub Student Developer Pack).
* **Cada vez que publiques cambios**, sube `VERSION` en `sw.js` (`v6` → `v7`…). Así los móviles que ya tienen la app instalada descartan la caché vieja.
* El progreso se guarda en el navegador de cada dispositivo y por dirección: el de `localhost` no aparece en la de GitHub Pages. Para llevarlo, usa Exportar / Importar progreso en Ajustes.

## Estructura

```
index.html            Página única: pantallas, barra inferior, fondo y pantalla de bienvenida
manifest.json, sw.js  PWA: instalable y sin conexión (caché versionada codestreak-v6)
.nojekyll             Para que GitHub Pages sirva los archivos tal cual
css/estilos.css       Sistema de diseño: tokens de los dos temas, componentes, pantallas, ejercicios y escritorio
assets/fuentes/       Nunito (títulos y números), Inter (texto) y JetBrains Mono (código), con licencia OFL
assets/logo/          Logo oficial en SVG: monograma e icono de app (normal, lleno y maskable)
assets/iconos/        Iconos PNG de la app y la PWA, generados desde assets/logo
js/resaltado.js       Resaltado de sintaxis Ruby / C++ / SQL / shell sin librerías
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
data/*.json           Cursos (cursos.json, ruby.json, cpp.json, sql.json)
```

## Pantallas y rutas

| Ruta | Pantalla |
|---|---|
| `#/inicio` | Aviso del día, racha con meta diaria y protectores, cursos y acceso al modo examen |
| `#/camino/<curso>` | Camino de nodos por unidades |
| `#/leccion/<curso>/<lección>` | Presentación y lección (`repaso` = 10 al azar; `tema-<unidad>` = repaso de un tema; `falladas` = repasar falladas) |
| `#/estadisticas` | Totales, últimos 7 días, valoración y dominio por tema de cada curso, exámenes |
| `#/logros` | 18 insignias con su progreso |
| `#/perfil` | Avatar y nombre, racha, mejor racha, protector y calendario mensual (toca un día para ver el detalle) |
| `#/ajustes` | Nombre y avatar, tema, tamaño de letra, meta diaria, hora del aviso, sonido, vibración, exportar/importar y borrar progreso |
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
| Valoración 1-100 | `mín(100, máx(1, redondeo(100 · A / M)))`. A = suma del **mejor** nº de aciertos de cada lección; M = `metaValoracion` del JSON del curso (Ruby 280, C++ 100, SQL 168). Añadir lecciones no la baja |
| Dominio por tema | Media por unidad: 1 si la última respuesta a la pregunta fue buena, 0,4 si se ha acertado alguna vez, 0 si no |
| Protector de racha | Se empieza con 1, se gana 1 cada 7 días de racha (máx. 2) y se gasta solo uno por día sin sesión |
| Meta diaria | Preguntas respondidas hoy frente a la meta de Ajustes (5-30, por defecto 10) |
| Examen LPP | Preguntas de Ruby repartidas por los temas elegidos; sin corrección hasta el final; nota = aciertos / total × 10; las no respondidas cuentan como fallo; XP = 10 por acierto |
| Repaso | Con todo completado, «Repasar todo» saca 10 preguntas al azar del curso |
| Repasar falladas | Hasta 10 preguntas falladas del curso. Prioridad = veces fallada + hasta 3 puntos por lo reciente del último fallo (se reduce a la mitad cada 5 días) − 1,5 por acierto seguido. Sale de la lista al acertarla 1 vez si solo la fallaste una vez, o 2 veces seguidas si la fallaste 2 o más. XP a la mitad |
| Copia de seguridad | Ajustes → Exportar crea `codestreak-progreso-AAAA-MM-DD.json` con progreso y ajustes. Importar valida el archivo, enseña un resumen y pide confirmación antes de sobrescribir |
| Nodos | Completado ✓, dominado 👑 (100 % de aciertos), actual ★, bloqueado 🔒 |
| Guardado | `localStorage`: `codestreak:progreso:v1` (progreso, versión 4; se migra solo desde las versiones anteriores. Al llegar el banco de 400 preguntas, las lecciones de Ruby hechas con el banco antiguo se archivan y el curso Ruby empieza de cero; racha, XP, calendario, exámenes, logros y C++ se conservan) y `codestreak:ajustes:v1` (perfil y ajustes) |
| Tema | Oscuro por defecto; claro o automático (sigue al sistema) desde Ajustes |
