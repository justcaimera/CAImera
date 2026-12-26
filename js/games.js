// Catálogo de actividades: de aquí salen la portada, las categorías y las explicaciones.
export const CATS = { bailar: ['Bailar', 'Graba y sigue coreografías'], deportes: ['Deportes', '7 deportes'], accion: ['Acción', 'Aventuras y retos'], forma: ['En forma', 'Entrena o estira'] };
const g = (id, cat, name, line, pace, how) => ({ id, cat, name, line, pace, how });
export const GAMES = [
  g('tenis', 'deportes', 'Tenis', 'Golpea la pelota a tiempo', 2, 'Tu personaje corre solo. Golpea con el brazo cuando el círculo se cierre sobre la pelota.'),
  g('boxeo', 'deportes', 'Boxeo', 'Pega y esquiva al robot', 3), g('bolos', 'deportes', 'Bolos', 'Apunta, balancea y lanza', 1), g('portero', 'deportes', 'Portero', 'Para los penaltis', 2),
  g('beisbol', 'deportes', 'Béisbol', 'Batea fuera del campo', 2), g('basket', 'deportes', 'Baloncesto', 'Canastas contra el reloj', 2), g('golf', 'deportes', 'Golf', 'Tres hoyos con calma', 1),
  g('aventura', 'accion', 'Aventura', 'Escapa por cuatro mundos', 3), g('muros', 'accion', 'Muros', 'Copia la forma y pasa', 2, 'Pon el cuerpo con la forma del hueco antes de que llegue el muro. Si fallas, pierdes una vida.'),
  g('race', 'accion', 'Carrera', 'Corre, salta y agáchate', 3, 'Corre en el sitio. Salta las vallas y agáchate bajo las barras.'), g('party', 'accion', 'Fiesta', 'Tres minijuegos al azar', 2, 'Tres minijuegos seguidos. Antes de cada uno verás qué hay que hacer.'), g('reto', 'accion', 'Retos con vídeo', 'Crea retos con YouTube', 2),
  g('funcional', 'forma', 'Entrenamiento funcional', 'Ejercicios al ritmo de la música', 3), g('estirar', 'forma', 'Estiramientos', 'De pie o en una silla', 1),
];
export const PACE = ['', 'Suave', 'Movido', 'Intenso'], IMG = id => `img/t-${{ race: 'carrera', party: 'fiesta' }[id] || id}.webp`;
