# CAImera

**¡Muévete!**

Juego de baile para el navegador que usa la cámara web como mando. Grabas una coreografía, tu personaje 3D la aprende y quien juega la imita para ganar puntos y estrellas.

## Jugar en local

Necesitas [Node.js](https://nodejs.org) y un navegador con cámara web.

```bash
node server.mjs
```

Después abre <http://localhost:8080>. No hay que instalar dependencias ni compilar nada.

La cámara solo funciona en `localhost` o en páginas `https`, no abriendo `index.html` directamente.

## Estructura

| Archivo | Contenido |
| --- | --- |
| `js/main.js` | Pantallas, grabación, repaso y partida |
| `js/tracker.js` | Cámara y detección de pose |
| `js/body.js` | Esqueleto común y cinemática |
| `js/choreo.js` | Limpieza de la grabación, detección de pasos y puntuación |
| `js/picto.js` | Figuras del siguiente paso |
| `js/avatar.js`, `js/stage.js` | Personaje y escenario 3D |
| `js/music.js` | Ritmos sintetizados y reloj de audio |
| `js/store.js` | Guardado en el navegador |

## Estado

- [x] Baile
- [ ] Carrera
- [ ] Fiesta

## Privacidad

La imagen de la cámara se analiza en el propio equipo y no se envía a ningún servidor. Las coreografías se guardan solo en el navegador.

## Software de terceros

En `vendor/`: [Three.js](https://threejs.org) (MIT) y [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) con su modelo Pose Landmarker (Apache 2.0).
