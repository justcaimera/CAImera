// Catálogo de actividades: de aquí salen la portada, las categorías y las explicaciones.
export const CATS = { bailar: ['Bailar', 'Graba y sigue coreografías'], deportes: ['Deportes', '8 deportes'], accion: ['Acción', 'Aventuras y retos'], reflejos: ['Reflejos', 'Ritmo, memoria y puntería'], espejo: ['Espejo', 'Te ves en la pantalla'], forma: ['En forma', 'Entrena o estira'] };
const g = (id, cat, name, line, pace, how) => ({ id, cat, name, line, pace, how });
export const GAMES = [
  g('tenis', 'deportes', 'Tenis', 'Golpea la pelota a tiempo', 2, 'Tu personaje corre solo. Golpea con el brazo cuando el círculo se cierre sobre la pelota.'),
  g('boxeo', 'deportes', 'Boxeo', 'Pega y esquiva al robot', 3), g('bolos', 'deportes', 'Bolos', 'Apunta, balancea y lanza', 1), g('portero', 'deportes', 'Portero', 'Para los penaltis', 2),
  g('beisbol', 'deportes', 'Béisbol', 'Batea fuera del campo', 2), g('basket', 'deportes', 'Baloncesto', 'Canastas contra el reloj', 2), g('golf', 'deportes', 'Golf', 'Tres hoyos con calma', 1),
  g('aventura', 'accion', 'Aventura', 'Escapa por cuatro mundos', 3), g('muros', 'accion', 'Muros', 'Copia la forma y pasa', 2, 'Pon el cuerpo con la forma del hueco antes de que llegue el muro. Si fallas, pierdes una vida.'),
  g('race', 'accion', 'Carrera', 'Corre, salta y agáchate', 3, 'Corre en el sitio. Salta las vallas y agáchate bajo las barras.'), g('party', 'reflejos', 'Fiesta', 'Tres minijuegos al azar', 2, 'Tres minijuegos seguidos. Antes de cada uno verás qué hay que hacer.'), g('reto', 'accion', 'Retos con vídeo', 'Crea retos con YouTube', 2),
  g('jefe', 'accion', 'Jefe final', 'Todos contra el monstruo', 3),
  g('esqui', 'accion', 'Esquí y surf', 'Gira, agáchate y salta', 2, 'Inclina el cuerpo para girar y pasar por las puertas. Agáchate para ir más rápido y salta en las rampas.'),
  g('vuela', 'accion', 'Vuela', 'Bate los brazos y cruza aros', 2, 'Abre los brazos como alas para planear. Bátelos para subir, bájalos para bajar e inclínate para girar.'),
  g('fruta', 'reflejos', 'Corta la fruta', 'Córtala con las manos', 2, 'Pasa la mano deprisa por la fruta para cortarla. No toques las bombas.'),
  g('bateria', 'reflejos', 'Batería', 'Toca al ritmo, también con YouTube', 2, 'Golpea en el aire cada tambor cuando su círculo se cierre.'),
  g('simon', 'reflejos', 'Simón dice', 'Memoria y trampas', 1, 'Repite la serie de posturas. En las órdenes sueltas, muévete solo si empiezan por «Simón dice».'),
  g('voley', 'deportes', 'Voleibol', 'Balón gigante sobre la red', 2, 'Golpea el balón con las manos cuando el círculo se cierre. Salta al darle para rematar.'),
  g('rapidos', 'accion', 'Rápidos', 'Todos en la misma balsa', 3, 'Inclinaos hacia el mismo lado para girar la balsa, saltad a la vez los troncos y levantad los brazos en las cascadas.'),
  g('fugas', 'accion', 'Tapa las fugas', 'Salvad el submarino', 2, 'Pon las manos o los pies sobre cada fuga y aguanta hasta taparla. Si el agua llega arriba, se acabó.'),
  g('lava', 'accion', 'El suelo es lava', 'Pisa la piedra buena', 3, 'Da un paso a la piedra que brille antes de que suba la lava. Si viene una ola, salta.'),
  g('relevos', 'reflejos', 'Relevos locos', 'Pruebas de cinco segundos', 3, 'Haz lo que diga la pantalla antes de que se acabe el tiempo. Cada seis pruebas va más rápido.'),
  g('estatuas', 'reflejos', 'Estatuas', 'Baila y quédate quieto', 2, 'Baila mientras suene la música. Cuando se pare, no muevas ni un dedo: quien se mueva, pierde.'), g('posturas', 'reflejos', 'Posturas locas', 'Haz el flamenco, la tetera…', 2, 'El juego te dice una postura de animal o una muy rara. Ponla antes de que se acabe el tiempo y aguanta un momento.'),
  g('ninjas', 'reflejos', 'Ninjas', 'Apártalos de un manotazo', 3, 'Los ninjas saltan hacia ti desde los dos lados. Dales con las manos, y con el pie a los que van por el suelo.'),
  g('topos', 'reflejos', 'Topos', 'Toca y pisa a los que asomen', 2, 'Toca con la mano a los topos de la tabla y pisa a los del suelo. Los conejos no se tocan.'),
  g('cristales', 'reflejos', 'Limpiacristales', 'Frota a toda prisa', 2, 'Frota con las dos manos hasta dejar limpio el cristal. Cuantas más ventanas, más puntos.'),
  g('espejo', 'espejo', 'Espejo loco', 'Tú, con disfraces', 2), g('cielo', 'espejo', 'Pinta el cielo', 'Fuegos artificiales con las manos', 2), g('globos', 'espejo', 'Globos de colores', 'Explota el color que diga la voz', 2), g('pompas', 'espejo', 'Pompas con la boca', 'Hazlas y explótalas', 2), g('luciernagas', 'espejo', 'Atrapa luciérnagas', 'Júntalas con las dos manos', 1),
  g('funcional', 'forma', 'Entrenamiento funcional', 'Ejercicios al ritmo de la música', 3), g('estirar', 'forma', 'Estiramientos', 'De pie o en una silla', 1),
];
/** Minutos aproximados de una partida. */
export const MINS = { tenis: 4, boxeo: 2, bolos: 4, portero: 2, beisbol: 2, basket: 1, golf: 4, aventura: 2, muros: 2, race: 1, party: 3, reto: 3, jefe: 3, esqui: 2, vuela: 2, fruta: 2, bateria: 2, simon: 3, funcional: 5, estirar: 3, voley: 3, rapidos: 2, fugas: 2, lava: 2, relevos: 2, ninjas: 2, espejo: 2, topos: 1, cristales: 1, estatuas: 2, posturas: 2, cielo: 1, globos: 1, pompas: 1, luciernagas: 1 };
/** Listas recomendadas; los bailes llevan «b.» delante. */
export const RECO = { ninos: ['Para niños', ['globos', 'cielo', 'pompas', 'luciernagas', 'espejo', 'estatuas', 'posturas', 'fruta', 'aventura', 'simon', 'party', 'bolos', 'topos', 'lava']], cuatro: ['Para cuatro', ['estatuas', 'jefe', 'rapidos', 'voley', 'posturas', 'relevos', 'party', 'race', 'fruta', 'fugas', 'bolos', 'simon', 'boxeo', 'muros']], cinco: ['Un minuto o dos', ['race', 'basket', 'boxeo', 'fruta', 'vuela', 'portero', 'esqui', 'bateria', 'topos', 'cristales', 'ninjas']], calma: ['Con calma', ['golf', 'bolos', 'simon', 'estirar', 'vuela', 'bateria']] };
export const PACE = ['', 'Suave', 'Movido', 'Intenso'], IMG = id => `img/t-${{ race: 'carrera', party: 'fiesta' }[id] || id}.webp`;
