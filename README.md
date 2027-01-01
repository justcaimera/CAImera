<h1><img src="img/logo.svg" alt="Just cAImera" width="520"></h1>

**[Jugar ahora](https://justcaimera.github.io/CAImera/)**

Videojuego para el navegador, de 1 a 4 jugadores, que usa la cámara web como mando: baile, ocho deportes, aventuras, juegos de reflejos, retos con vídeo, entrenamiento y estiramientos. En Baile grabas una coreografía, tu personaje 3D la aprende y quien juega la imita para ganar puntos y estrellas.

## Jugar en local

Necesitas [Node.js](https://nodejs.org) y un navegador con cámara web.

```bash
node server.mjs
```

Después abre <http://localhost:8080>. No hay que instalar dependencias ni compilar nada.

Antes de publicar cambios, ejecuta `node tools/version.mjs`: marca los archivos con su versión para que los navegadores no mezclen los antiguos con los nuevos.

La cámara solo funciona en `localhost` o en páginas `https`, no abriendo `index.html` directamente.

## Estructura

| Archivo | Contenido |
| --- | --- |
| `js/main.js` | Pantallas, grabación, repaso y partida |
| `js/tracker.js`, `js/detector.js` | Cámara y detección de pose, en un hilo aparte para no frenar el dibujo |
| `js/body.js` | Esqueleto común y cinemática |
| `js/choreo.js` | Limpieza de la grabación, detección de pasos y puntuación |
| `js/dances.js` | Bailes incluidos |
| `js/race.js`, `js/party.js` | Carrera y Fiesta |
| `js/walls.js` | Muros: adoptar la postura del hueco antes de que llegue |
| `js/tennis.js`, `js/swing.js` | Deportes: tenis y reconocimiento de golpes |
| `js/walk.js` | Desplazamiento por la habitación: a los lados, adelante y atrás |
| `js/games.js` | Catálogo de actividades y categorías |
| `js/arena.js` | Base común de los juegos nuevos: partida, robots, público y pelotas |
| `js/sports.js` | Boxeo, Portero, Béisbol y Baloncesto |
| `js/turns.js` | Bolos y Golf, por turnos |
| `js/adventure.js` | Aventura: persecución por cuatro mundos |
| `js/glide.js` | Esquí, surf y Vuela |
| `js/reflex.js`, `js/drums.js` | Corta la fruta, Simón dice y Batería |
| `js/finder.js` | Buscador de canciones de YouTube para Batería y Estatuas |
| `js/boss.js` | Jefe final, en equipo |
| `js/swat.js` | Ninjas, Topos y Limpiacristales |
| `js/crew.js` | Rápidos y Tapa las fugas, en equipo |
| `js/floor.js` | El suelo es lava y Relevos locos |
| `js/statues.js` | Estatuas: detecta quién se mueve cuando calla la música |
| `js/mimic.js` | Posturas locas: catálogo de 52 posturas y su comparación |
| `js/volley.js` | Voleibol |
| `js/mirror.js` | Espejo loco. Dibuja la cámara en un lienzo de la página: la imagen no se guarda ni se envía |
| `js/magic.js` | Espejo mágico: Pinta el cielo, Globos de colores, Pompas con la boca y Atrapa luciérnagas, sobre la imagen de la cámara, que tampoco se guarda ni se envía |
| `js/dodge.js` | Esquiva las X: cajas que vienen hacia quien juega, que se ve en pantalla |
| `js/wonder.js` | Más Espejo mágico: monstruo comilón, orquesta, caras, nieve y pintacaras |
| `js/family.js` | Pasa la bomba, Sombras chinescas y El escondite inglés |
| `js/castle.js`, `js/castle2.js` | Castillo: ocho pruebas de barro y bolas, la tropa y el asalto final |
| `js/mud.js` | Barro, caídas, repetición a cámara lenta y comentarista |
| `js/trials.js` | Pruebas: Puente de cristal, La comba gigante, Las puertas y Tira y afloja |
| `js/skill.js` | Pruebas: La galleta y Canicas. «Luz roja, luz verde» está en `js/family.js` y La Gran Prueba, en `js/club.js` |
| `js/adapt.js`, `js/watch.js`, `js/report.js` | Dificultad automática, avisos de cámara e informe de partida |
| `js/howto.js`, `js/plan.js`, `js/photo.js`, `js/cheer.js` | Demostración, plan semanal, foto del podio y celebraciones |
| `js/wellness.js` | Entrenamiento funcional y Estiramientos |
| `js/challenge.js` | Retos con vídeo de YouTube y su editor |
| `js/motion.js`, `js/moves.js` | Zancadas, saltos, agacharse, pasos a los lados, golpes y lanzamientos |
| `js/calib.js`, `js/hand.js` | Calibración y manejo con la mano |
| `js/prizes.js`, `js/backup.js` | Premios y copia de seguridad |
| `js/gfx.js` | Materiales realistas y procesado final |
| `js/ytsearch.js`, `js/config.js` | Buscador de YouTube y su clave |
| `js/picto.js` | Figuras del siguiente paso |
| `js/avatar.js` | Personajes 3D |
| `js/anim.js` | Personajes de estilo Animación |
| `js/club.js` | Torneo, reto del día y perfiles |
| `js/probe.js` | Prueba de movimientos y guía inicial |
| `js/voice.js` | Voz que avisa y anima |
| `js/edit.js` | Corrección de pasos grabados |
| `js/install.js`, `sw.js` | Instalación y juego sin conexión |
| `js/rig.js`, `models/` | Personas realistas: esqueleto y modelos |
| `js/stage.js`, `js/scenes.js` | Escenario, luces y fondos |
| `js/music.js` | Ritmos sintetizados y reloj de audio |
| `js/youtube.js` | Música con el reproductor de YouTube |
| `js/store.js` | Guardado en el navegador |

## Estado

- [x] Baile, de 1 a 4 jugadores
- [x] Carrera, de 1 a 4 jugadores (en solitario, contra dos rivales)
- [x] Fiesta, de 1 a 4 jugadores: Globos, Estatuas, Posturas, Comba y Esquiva
- [x] Deportes: Tenis, Boxeo, Bolos, Portero, Béisbol, Baloncesto y Golf
- [x] Aventura, Muros y Retos con vídeo
- [x] Esquí y surf, y Vuela, para 1 o 2 jugadores
- [x] Corta la fruta, Batería (también con YouTube) y Simón dice, de 1 a 4 jugadores
- [x] Jefe final, de 1 a 4 jugadores en equipo
- [x] Rápidos, Tapa las fugas, Ninjas, Topos, Limpiacristales, El suelo es lava, Voleibol, Espejo loco y Relevos locos
- [x] Estatuas y Posturas locas
- [x] Pinta el cielo, Globos de colores, Pompas con la boca y Atrapa luciérnagas
- [x] 2 contra 2 con cuatro jugadores
- [x] Dificultad automática, avisos de cámara e informe de partida sin imágenes
- [x] Demostración de cada juego, favoritos, listas recomendadas y plan semanal
- [x] Retos por enlace, foto del podio, celebraciones y música propia para cada juego
- [x] Entrenamiento funcional y Estiramientos, de pie o en silla
- [x] Torneo, reto del día y progreso de cada jugador
- [x] Envío de coreografías en un archivo, sin vídeo ni imágenes
- [x] Personajes realistas, de animación e infantiles

## Créditos y aviso legal

Creado por Ignacio Gómez del Agua. Si te gusta, puedes [invitarle a un café](https://buymeacoffee.com/edustick).

Es un proyecto independiente, libre y gratuito, hecho por afición. No pretende copiar ni sustituir a ningún juego original y no está afiliado, patrocinado ni aprobado por ninguna empresa de videojuegos. Las marcas y los nombres de otros productos pertenecen a sus dueños.

## Privacidad

Las imágenes de la cámara no se guardan ni se envían: se analizan al momento en el propio equipo. De cada coreografía solo se guardan los movimientos, los pasos y la música, en el navegador de cada persona. Si se crea a partir de un vídeo, se conservan los movimientos y el sonido, nunca las imágenes. Si eliges música de YouTube, se carga su reproductor y YouTube sabe qué vídeo se pone, pero no recibe nada de la cámara.

## Software de terceros

En `models/`: personas de [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT), convertidas a un formato más ligero.

En `moves/`: tres bailes grabados a personas reales, preparados con `tools/mocap.py`. *The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.* Conversión a BVH de Bruce Hahne ([cgspeed.com](https://github.com/una-dinosauria/cmu-mocap)).

`js/refine.js` repasa cada grabación al terminar, solo con números: quita saltos sueltos, reconstruye lo tapado, mantiene el largo de brazos y piernas y une las manos y la cara. `js/replay.js` enseña los mejores pasos desde varios ángulos con los movimientos de la partida, que se olvidan al salir. `js/show.js` mueve focos, público y cámara, y `js/outfit.js` tiñe la ropa de las personas realistas.

`js/places.js` son los lugares reales: fotos de 360° de [Poly Haven](https://polyhaven.com) (CC0) proyectadas sobre suelo y paredes en 3D, que además iluminan a los personajes, con objetos animados que siguen la música. `tools/places.py` prepara los archivos de `places/` a partir de los originales. Cada baile ocurre en su lugar (`HOME`), salvo que se elija «Siempre mi fondo».

`js/venues.js` hace lo mismo con los deportes y los demás juegos: `WHERE` dice dónde ocurre cada uno y `venue()` monta la foto con su luz. En los juegos que avanzan, el suelo, los árboles y las rocas son objetos 3D que se mueven delante de la foto.

Los bailes de personas reales se descargan después de abrir el menú. En móviles se usa el detector pequeño (`pose_landmarker_lite.task`). Three.js va minificado con esbuild.

`js/life.js` da peso a los personajes (pies fijos, cadera, caídas, respiración y mirada), `js/sway.js` mueve el pelo y las faldas, y `js/detail.js` lee las manos y la cara si se activa en Ajustes. Nada de eso cambia la puntuación.

En `vendor/`: [Three.js](https://threejs.org) (MIT) y [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) con su modelo Pose Landmarker (Apache 2.0).
