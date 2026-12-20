# CodeStreak · Guía de diseño

Documento de referencia visual para cualquier agente o persona que trabaje en la app.
Acompañan a esta guía dos imágenes en la misma carpeta `docs/` del repo:

- `referencia-interfaz.jpeg` — la imagen definitiva de la interfaz: 6 pantallas que
  definen el aspecto buscado. Es la guía visual principal.
- `logo-codestreak.jpg` — el logo elegido, en dos versiones: icono de app
  (cuadrado redondeado) y monograma solo (las letras sin exterior).
  Recréalo como SVG con esa forma y colores para usarlo en la app.

## 1. Identidad

- **Nombre:** CodeStreak. En texto, «Code» en blanco (o tinta oscura en modo
  claro) y «Streak» en degradado azul eléctrico → violeta.
- **Logo:** monograma cuadriculado de trazos rectos y angulosos, como letras de
  bloque. La **C** es un corchete de código en azul vivo (`#00A9F5`
  aprox.); la **S**, también cuadriculada, es morado magenta intenso
  (`#B83DF0` aprox.), con contraste fuerte entre las dos. Una **llama
  pequeña y angulosa** en el mismo morado flota separada justo encima del
  final superior de la S, como una chispa. Plano, limpio, sin sombras, sin
  brillos, sin efectos 3D. El nombre debajo va en tipografía recta y moderna,
  «Code» en blanco y «Streak» en degradado azul → morado. Nada de cursiva.
- **Versiones:** icono de app (monograma dentro de cuadrado redondeado azul
  oscuro, para el móvil y la PWA) y monograma solo (cabecera, pantalla de
  bienvenida, perfil).
- **Lema:** «Aprende. Practica. Avanza.»

## 2. Color

### Modo oscuro (el principal, el de la referencia)
| Uso | Color |
|---|---|
| Fondo | `#050B24` azul casi negro, con formas onduladas suaves en azules algo más claros y brillo sutil en las esquinas |
| Superficie / tarjetas | `#0D1738` con borde fino `rgba(90,130,255,0.25)`, aspecto cristal |
| Azul eléctrico | `#2E7CF6` |
| Violeta | `#8B5CF6` |
| Degradado principal | `#2E7CF6 → #8B5CF6` (botones, barras de progreso, logo, acentos) |
| Texto principal | `#FFFFFF` |
| Texto secundario | `#9FB3E8` |
| Éxito | `#2ED3A6` |
| Error | `#FF5A6E` |
| Llama / racha | Degradado azul → violeta como el logo; naranja solo como acento puntual si hace falta |

### Modo claro (pareja del oscuro, misma identidad)
| Uso | Color |
|---|---|
| Fondo | `#EEF3FF` blanco azulado, con las mismas formas onduladas en azules pastel |
| Superficie / tarjetas | `#FFFFFF` con sombra suave y borde `rgba(46,124,246,0.15)` |
| Azul eléctrico / violeta / degradado | Los mismos que en oscuro |
| Texto principal | `#0B1437` |
| Texto secundario | `#5A6B9E` |
| Éxito / error | Los mismos que en oscuro |

Regla: al cambiar de tema la app se reconoce igual. Nada de colores sueltos
fuera de esta paleta.

## 3. Tipografía

- Recta, limpia y moderna, con personalidad. Nada de la fuente genérica del
  sistema sin más.
- Títulos y números grandes: peso fuerte (700-800), ligeramente redondeada o
  geométrica.
- Texto y enunciados: peso 400-600, muy legible.
- Código: fuente monoespaciada con resaltado de sintaxis (palabras clave en
  violeta, cadenas en ámbar, números en azul claro), como en la referencia.
- Escala orientativa: título de pantalla 28-32, título de tarjeta 18-20,
  texto 15-16, secundario 13-14, números de racha/valoración 24-32.

## 4. Componentes

- **Botón principal:** degradado azul → violeta, esquinas muy redondeadas
  (radio 16-20), texto blanco fuerte, sombra de color suave. En la referencia
  algunos botones tienen el borde derecho en diagonal; es un detalle opcional,
  no obligatorio.
- **Tarjetas:** superficie cristal, radio 20-24, borde fino luminoso, mucho
  aire dentro. Nada plano tipo botón de iPhone.
- **Barra de progreso / valoración:** pista oscura, relleno en degradado,
  número a la derecha (p. ej. `33 / 100`).
- **Opciones de respuesta:** tarjetas oscuras con borde; la seleccionada se
  ilumina con borde azul y punto relleno; al corregir, verde éxito o rojo error
  con la explicación debajo.
- **Barra inferior de navegación:** Inicio, Estadísticas, Logros, Perfil.
  Icono activo dentro de una pastilla en degradado; inactivos en azul apagado.
- **Iconos:** consistentes, trazo redondeado, en degradado o azul claro sobre
  fondo oscuro. Set mínimo: inicio, estadísticas, trofeo, perfil, llama,
  estrella, corona, candado, rayo (XP), engranaje (ajustes), flecha atrás.
- **Aviso de éxito:** tarjeta oscura con círculo verde de verificación,
  «¡Muy bien!» y texto secundario, como en la referencia.
- **Nodos del camino:** completado ✓, dominado 👑, actual ★ en degradado,
  bloqueado 🔒 apagado.

## 5. Pantallas (según la referencia)

1. **Bienvenida:** logo monograma grande centrado, nombre, lema y barra de
   carga en degradado sobre el fondo ondulado oscuro.
2. **Inicio:** saludo («¡Hola de nuevo! Sigue con tu racha»), pastilla de XP,
   tarjeta de racha con la llama y mini gráfica, «Tus cursos» con tarjeta por
   curso (icono, nombre, descripción, valoración x/100 con barra, botón
   Empezar/Continuar) y barra inferior.
3. **Introducción de lección:** flecha atrás, ilustración o icono del tema,
   «Lección N», título grande, descripción, tarjeta de objetivos con
   verificaciones y botón «Empezar lección» en degradado.
4. **Ejercicio:** flecha atrás, logo pequeño, contador `1/5`, enunciado,
   bloque de código resaltado, opciones y botón «Comprobar» en degradado.
   Al corregir: feedback de éxito/error con explicación y «Continuar».
5. **Perfil:** avatar con el monograma, nombre, nivel, fila de estadísticas
   (racha, puntos, lecciones), calendario mensual de actividad, gráfica
   semanal «Tu progreso» y acceso a ajustes.
6. **Estadísticas:** dominio por tema dentro de cada curso, valoración general
   y gráfica de actividad.
7. **Logros:** medallas e hitos (primera lección, 7 días de racha, curso
   dominado…).
8. **Ajustes (dentro de Perfil):** tema oscuro/claro/automático, hora del
   aviso diario, meta diaria de preguntas, tamaño de letra, sonido y vibración.
9. **Modo examen LPP:** como la pantalla de ejercicio pero con temporizador,
   sin explicaciones hasta el final y nota al terminar.

## 6. Reglas de oro

- El modo oscuro es el aspecto principal; el claro es su pareja, no otra app.
- Plano y limpio: sin sombras pesadas, sin brillos exagerados, sin 3D.
- Todo con aire: márgenes generosos, tarjetas que respiran.
- Igual de bien en móvil y en ordenador; en pantallas anchas el contenido va
  centrado con ancho máximo, no estirado.
- Si una pantalla nueva no está en la referencia, se construye con estos
  componentes y esta paleta, sin inventar estilos nuevos.
