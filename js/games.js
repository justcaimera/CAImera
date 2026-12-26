// Catálogo de actividades: de aquí salen la portada, las categorías y las explicaciones.
export const CATS = { bailar: ['Bailar', 'Graba y sigue coreografías'], deportes: ['Deportes', '7 deportes'], accion: ['Acción', 'Aventuras y retos'], reflejos: ['Reflejos', 'Ritmo, memoria y puntería'], forma: ['En forma', 'Entrena o estira'] };
const g = (id, cat, name, line, pace, how) => ({ id, cat, name, line, pace, how });
export const GAMES = [
  g('tenis', 'deportes', 'Tenis', 'Golpea la pelota a tiempo', 2, 'Tu personaje corre solo. Golpea con el brazo cuando el círculo se cierre sobre la pelota.'),
  g('boxeo', 'deportes', 'Boxeo', 'Pega y esquiva al robot', 3), g('bolos', 'deportes', 'Bolos', 'Apunta, balancea y lanza', 1), g('portero', 'deportes', 'Portero', 'Para los penaltis', 2),
  g('beisbol', 'deportes', 'Béisbol', 'Batea fuera del campo', 2), g('basket', 'deportes', 'Baloncesto', 'Canastas contra el reloj', 2), g('golf', 'deportes', 'Golf', 'Tres hoyos con calma', 1),
  g('aventura', 'accion', 'Aventura', 'Escapa por cuatro mundos', 3), g('muros', 'accion', 'Muros', 'Copia la forma y pasa', 2, 'Pon el cuerpo con la forma del hueco antes de que llegue el muro. Si fallas, pierdes una vida.'),
  g('race', 'accion', 'Carrera', 'Corre, salta y agáchate', 3, 'Corre en el sitio. Salta las vallas y agáchate bajo las barras.'), g('party', 'reflejos', 'Fiesta', 'Tres minijuegos al azar', 2, 'Tres minijuegos seguidos. Antes de cada uno verás qué hay que hacer.'), g('reto', 'accion', 'Retos con vídeo', 'Crea retos con YouTube', 2),
  g('esqui', 'accion', 'Esquí y surf', 'Gira, agáchate y salta', 2, 'Inclina el cuerpo para girar y pasar por las puertas. Agáchate para ir más rápido y salta en las rampas.'),
  g('vuela', 'accion', 'Vuela', 'Bate los brazos y cruza aros', 2, 'Abre los brazos como alas para planear. Bátelos para subir, bájalos para bajar e inclínate para girar.'),
  g('fruta', 'reflejos', 'Corta la fruta', 'Córtala con las manos', 2, 'Pasa la mano deprisa por la fruta para cortarla. No toques las bombas.'),
  g('bateria', 'reflejos', 'Batería', 'Toca al ritmo, también con YouTube', 2, 'Golpea en el aire cada tambor cuando su círculo se cierre.'),
  g('simon', 'reflejos', 'Simón dice', 'Memoria y trampas', 1, 'Repite la serie de posturas. En las órdenes sueltas, muévete solo si empiezan por «Simón dice».'),
  g('funcional', 'forma', 'Entrenamiento funcional', 'Ejercicios al ritmo de la música', 3), g('estirar', 'forma', 'Estiramientos', 'De pie o en una silla', 1),
];
export const PACE = ['', 'Suave', 'Movido', 'Intenso'], IMG = id => `img/t-${{ race: 'carrera', party: 'fiesta' }[id] || id}.webp`;
