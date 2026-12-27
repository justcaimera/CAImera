"""Prepara las fotos de places/ a partir de los originales de Poly Haven (CC0). Uso: python3 -I tools/places.py carpeta_originales [juegos [nombre…]]
La carpeta lleva j8/ID.jpg (panorámica), h1/ID.hdr (1k, para la luz) y tx/NOMBRE_d.jpg, tx/NOMBRE_n.jpg."""
import sys, os
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'places')
# nombre: (panorámica, centro de la vista de 0 a 1)
P = {'noche': ('vignaioli_night', .575), 'plaza': ('quattro_canti', .155), 'atardecer': ('venice_sunset', .605), 'selva': ('mossy_forest', .75), 'nieve': ('snowy_forest_path_01', .1), 'salon': ('dancing_hall', .885), 'avenida': ('rooftop_night', .58)}
# fondos de los juegos: además, la latitud más baja que hace falta
J = {'futbol': ('orlando_stadium', .5, -62), 'estadio': ('stadium_01', .25, -62), 'grada': ('stadium_01', .72, -62), 'cancha': ('netball_court', .5, -62), 'pabellon': ('wrestling_gym', .63, -62), 'ring': ('basement_boxing_ring', .6, -62), 'bar': ('warm_bar', .65, -62), 'golf': ('limpopo_golf_course', .6, -62), 'playa': ('spiaggia_di_mondello', .02, -62),
     'claustro': ('historic_cloister_passage', .33, -62), 'parque': ('autumn_park', .5, -62), 'coliseo': ('colosseum', .87, -62), 'cueva': ('small_cave', 0, -62), 'campo': ('hay_bales', .53, -62), 'cuarto': ('empty_play_room', .5, -62), 'pista': ('snowy_field', .6, -62), 'cabo': ('cape_hill', .55, -62), 'risco': ('neurathen_rock_castle', .5, -62),
     'calderas': ('boiler_room', .5, -62), 'merendero': ('medieval_cafe', .5, -62), 'japon': ('ninomaru_teien', .5, -62), 'pergola': ('symmetrical_garden_02', .48, -62), 'torres': ('canary_wharf', .45, -62), 'teatro': ('theater_01', .48, -62), 'circo': ('circus_arena', .5, -62), 'concierto': ('music_hall_01', .5, -62), 'gimnasio': ('gym_01', .752, -62), 'yoga': ('yoga_room', .6, -62), 'gala': ('ballroom', .47, -62), 'fauna': ('hall_of_mammals', .57, -62)}
LON, TOP, BOT = 75, 48, -62

def hdr(p):
    b = open(p, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); a = b[i:j].split(); h, w = int(a[1]), int(a[3]); d = memoryview(b)[j + 1:]; o = np.zeros((h, w, 4), np.uint8); k = 0
    for y in range(h):
        k += 4
        for c in range(4):
            x = 0; r = o[y, :, c]
            while x < w:
                n = d[k]; k += 1
                if n > 128: r[x:x + n - 128] = d[k]; k += 1; x += n - 128
                else: r[x:x + n] = np.frombuffer(d[k:k + n], np.uint8); k += n; x += n
    return o[..., :3] * np.ldexp(1.0, o[..., 3].astype(int) - 136)[..., None]

def view(a, u, n, fov, pitch):
    H, W = a.shape[:2]; f = .5 / np.tan(np.radians(fov / 2)); y, x = np.mgrid[0:n, 0:n]; X = (x / n - .5) / f; Y = (.5 - y / n) / f; p = np.radians(pitch); q = Y * np.cos(p) + np.sin(p); z = np.cos(p) - Y * np.sin(p)
    return a[np.clip(((.5 - np.arctan2(q, np.hypot(X, z)) / np.pi) * H).astype(int), 0, H - 1), (((u + np.arctan2(X, z) / 2 / np.pi) % 1) * W).astype(int) % W]

def pano(i): return np.asarray(Image.open(f'{SRC}/j8/{i}.jpg').convert('RGB').resize((8192, 4096), Image.LANCZOS))

def light(k, i, u):
        e = hdr(f'{SRC}/h1/{i}.hdr'); w = e.shape[1]; e = np.roll(e, w // 4 - int(u * w), 1); e = e[:512].reshape(64, 8, 128, 8, 3).mean((1, 3)); e *= .5 / np.median(e.mean(-1)); e = np.minimum(e, 60)
        m = e.max(-1); x = np.ceil(np.log2(np.maximum(m, 1e-6))); o = np.zeros((64, 128, 4), np.uint8); o[..., :3] = np.clip(e / 2.0 ** x[..., None] * 255, 0, 255); o[..., 3] = np.clip(x + 128, 0, 255); open(f'{OUT}/{k}.luz', 'wb').write(o[::-1].tobytes())
        y, x = np.unravel_index(m.argmax(), m.shape); print(k, 'luz más fuerte: azimut', round((x / 128 - .25) * 360), 'altura', round((.5 - y / 64) * 180))

def game(t):
    k, (i, u, bot) = t; a = pano(i); W, H = 8192, 4096
    if k == 'ring': # pósters con caras y rótulos
        im = Image.fromarray(a); q = [int(v) for v in (.505 * W, .43 * H, .70 * W, .57 * H)]; top, end = [np.asarray(im.crop((q[0], y, q[2], y + 24)).resize((14, 1), Image.BOX).resize((q[2] - q[0], 1), Image.BICUBIC)).astype(float) for y in (q[1] - 40, q[3] + 10)]; t = np.linspace(0, 1, q[3] - q[1])[:, None, None]; a = a.copy(); a[q[1]:q[3], q[0]:q[2]] = np.clip(top * (1 - t) + end * t + np.random.default_rng(1).normal(0, 2, (q[3] - q[1], q[2] - q[0], 1)), 0, 255)
    c = np.roll(a, W // 2 - int(u * W), 1)[int((90 - TOP) / 180 * H):int((90 - bot) / 180 * H), int(W / 2 - LON / 360 * W):int(W / 2 + LON / 360 * W)]; im = Image.fromarray(c)
    im.resize((2730, round(2730 * im.height / im.width)), Image.LANCZOS).save(f'{OUT}/{k}.webp', quality=64, method=6); im.resize((1280, round(1280 * im.height / im.width)), Image.LANCZOS).save(f'{OUT}/{k}-s.webp', quality=62, method=6); light(k, i, u)

def surfaces():
    for t, s in {'leafy_grass': 'cesped', 'clay_floor_001': 'arcilla', 'coast_sand_01': 'arena', 'snow_02': 'nevado', 'dirt': 'tierra', 'wood_floor': 'parque-suelo', 'laminate_floor_02': 'laminado', 'rock_boulder_dry': 'roca', 'volcanic_rock_tiles': 'volcan', 'burned_ground_01': 'quemado', 'rubberized_track': 'goma', 'grass_path_2': 'sendero', 'withered_grass': 'pasto'}.items():
        for m, f in (('d', 'diff'), ('n', 'nor_gl')): Image.open(f'{SRC}/tx/{t}_{f}.jpg').convert('RGB').resize((512 if m == 'n' else 768,) * 2, Image.LANCZOS).save(f'{OUT}/{s}-{m}.webp', quality=66 if m == 'd' else 74, method=6)
    for f in ('abeto0', 'abeto1', 'arbol0', 'arbol1'): # imágenes de modelos de Poly Haven sobre fondo transparente
        im = Image.open(f'{SRC}/../bake/out/{f}.png').convert('RGBA'); im = im.crop(im.getbbox()); h = 1024 if f[1] == 'b' else 720; w = round(im.width * h / im.height); im = im.resize((w, h), Image.LANCZOS); a = np.asarray(im).astype(float).copy(); a[..., :3] = 255 * (a[..., :3] / 255) ** .72
        def save(v, n): Image.fromarray(np.clip(v, 0, 255).astype(np.uint8), 'RGBA').save(f'{OUT}/{n}.webp', quality=72, alpha_quality=70, method=6)
        save(a, f)
        if f[1] == 'b': # versión nevada: blanco donde hay cielo justo encima
            al = a[..., 3]; up = np.maximum.reduce([np.roll(al, k, 0) for k in (5, 9)]); n = np.random.default_rng(4).random(al.shape); s = np.clip(1 - up / 255 + n * .25, 0, 1)[..., None] * .92; a[..., :3] = a[..., :3] * (1 - s) + np.array([244, 248, 255.]) * s; save(a, f + 'n')
        print(f, w, h)

if __name__ == '__main__':
    if sys.argv[2:3] == ['juegos']:
        from concurrent.futures import ProcessPoolExecutor
        if len(sys.argv) < 4: surfaces()
        with ProcessPoolExecutor(4) as e: list(e.map(game, [q for q in J.items() if len(sys.argv) < 4 or q[0] in sys.argv[3:]]))
        sys.exit()
    keep = {}
    for k, (i, u) in P.items():
        a = pano(i); keep[i] = a; W, H = 8192, 4096; sky = k == 'avenida'
        c = np.roll(a, W // 2 - int(u * W), 1)[int((90 - TOP) / 180 * H):int((90 - (0 if sky else BOT)) / 180 * H), int(W / 2 - LON / 360 * W):int(W / 2 + LON / 360 * W)]
        im = Image.fromarray(c); im.save(f'{OUT}/{k}.webp', quality=62 if k == 'selva' else 70, method=6); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{OUT}/{k}-s.webp', quality=66, method=6)
        light(k, i, u)
    keep['hansaplatz'] = pano('hansaplatz'); n = 1980
    for k, (i, u, fov, pt, q) in enumerate([('hansaplatz', .52, 55, 16, [325, 22, 478, 22, 480, 472, 325, 472]), ('hansaplatz', .81, 45, 12, [222, 32, 474, 66, 474, 226, 222, 206]), ('hansaplatz', .81, 45, 12, [482, 74, 655, 106, 655, 236, 482, 222]), ('vignaioli_night', .6, 50, 14, [396, 84, 556, 78, 570, 500, 402, 512])]):
        v = Image.fromarray(view(keep[i], u, n, fov, pt)); x0, y0, x1, y1, x2, y2, x3, y3 = [t * 3 for t in q]; w, h = [(384, 1024), (768, 512), (512, 400), (384, 1024)][k]
        v.transform((w, h), Image.QUAD, (x0, y0, x3, y3, x2, y2, x1, y1), Image.BICUBIC).save(f'{OUT}/casa{k}.webp', quality=74, method=6)
    for t, s in (('asphalt_02', 'asfalto'), ('wood_planks', 'tablas'), ('metal_plate', 'chapa')):
        for m in 'dn': Image.open(f'{SRC}/tx/{t}_{m}.jpg').convert('RGB').resize((512 if m == 'n' else 768,) * 2, Image.LANCZOS).save(f'{OUT}/{s}-{m}.webp', quality=72 if m == 'd' else 80, method=6)
