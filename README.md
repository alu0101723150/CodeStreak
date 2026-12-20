# CodeStreak · Duolingo de código

App personal para practicar programación cada día: unas 10 preguntas cortas, racha, camino de niveles, XP y una valoración de 1 a 100 por curso. Cursos: **Ruby** (desde cero, para LPP) y **C++** (mantenimiento avanzado).

> Estado: **Fase 1 — prototipo navegable**. Contenido inicial: los 10 ejercicios de la *Primera sesión semilla* (LPP, temas 1 y 2). C++ aún no tiene preguntas (llegan en la Fase 2).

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
js/app.js           Navegación entre pantallas (rutas #/inicio, #/camino/ruby…)
js/leccion.js       Motor de lecciones y corrección
js/progreso.js      Racha, XP, valoración 1-100 y guardado en localStorage
js/datos.js         Carga de los archivos de contenido
data/cursos.json    Lista de cursos que carga la app
data/ruby.json      Curso de Ruby: unidades, lecciones y preguntas
data/cpp.json       Curso de C++: unidades (sin preguntas todavía)
assets/iconos/      Iconos de la app
```

## Añadir contenido (sin tocar el motor)

* **Una pregunta:** añádela a `preguntas` del JSON del curso con el formato del apartado 6.3 y pon su `id` en la lista `preguntas` de una lección. Sin `explicacion` la app la descarta.
* **Una lección:** añade `{ "id", "titulo", "preguntas": [ids] }` a `lecciones` de una unidad.
* **Un curso:** crea `data/<id>.json` y añade el id a `data/cursos.json`.

## Reglas de la Fase 1

| Qué | Regla |
|---|---|
| Racha | Se activa al completar una lección; +1 si ayer también hubo sesión; vuelve a 0 si se salta un día |
| XP | 10 por acierto, +10 si la sesión es perfecta; repetir una lección completada da la mitad |
| Valoración 1-100 | Media del **mejor** % de aciertos de cada lección del curso (nunca baja) |
| Nodos | Completado ✓, dominado 👑 (100 % de aciertos), actual ★, bloqueado 🔒 |
| Guardado | `localStorage`, clave `codestreak:progreso:v1` |
| Teclado | `1`-`4` elige opción, `Enter` comprueba/continúa, `Esc` sale |
