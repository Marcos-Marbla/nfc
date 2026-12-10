"""Genera ilustraciones y vídeos de demostración propios (sin licencias de terceros).

Uso: python3 scripts/demo-media/generate.py demo-assets
Requiere Pillow y ffmpeg.
"""
import math, os, random, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter

OUT = sys.argv[1] if len(sys.argv) > 1 else 'demo-assets'
os.makedirs(OUT, exist_ok=True)

# name -> (table colors, plate color, food palette, style)
DISHES = {
    'croquetas':   (('#3b2a20', '#5a3f2e'), '#f4efe6', ['#c98a3c', '#b5702a', '#e0a95a', '#8b5a2b'], 'balls'),
    'pulpo':       (('#2b2f36', '#41464f'), '#f1ede4', ['#a33b2c', '#c9573f', '#e9d8b0', '#6b8f3a'], 'slices'),
    'ensalada':    (('#d8cdb8', '#c7b899'), '#ffffff', ['#4f8a3b', '#7fb24a', '#d94f3d', '#f2c94c', '#ffffff'], 'leaves'),
    'paella':      (('#2a2420', '#47392f'), '#2e2e2e', ['#e2a72e', '#f0c14b', '#d9542b', '#6b8f3a', '#f5e6c8'], 'rice'),
    'negro':       (('#1d1f22', '#30343a'), '#e9e4da', ['#151515', '#2a2a2a', '#f5f1e6', '#d6c08a'], 'rice'),
    'chuleton':    (('#2b1d16', '#4a3224'), '#f0ebe1', ['#7a2e1f', '#a3402b', '#5c2015', '#e7c27d'], 'steak'),
    'lubina':      (('#e5e1d8', '#cfc8ba'), '#ffffff', ['#d9d2c0', '#b7ad97', '#f1e6c9', '#6b8f3a', '#e8c547'], 'fish'),
    'tarta':       (('#eadfcf', '#d9c8ad'), '#ffffff', ['#f3e3b5', '#e9cf8a', '#c47a2c', '#7a3e1d'], 'cake'),
    'torrija':     (('#3a2b22', '#5b4434'), '#f4efe6', ['#d39b4a', '#b97a2f', '#f5e9cf', '#7d4a23'], 'block'),
    'limonada':    (('#f1ead9', '#e2d6bb'), '#dff1f3', ['#f7e36b', '#b8d86b', '#ffffff', '#9ad3c9'], 'glass'),
    'vermut':      (('#2c2220', '#46352f'), '#e6e1d6', ['#7a1f1f', '#a83232', '#e98b3a', '#2f5e2f'], 'glass'),
    'patatas':     (('#2f2620', '#4b3c31'), '#f4efe6', ['#e0a94a', '#c98a2c', '#d94f3d', '#f5f1e6'], 'cubes'),
    'tomate':      (('#e7e0d2', '#d3c8b3'), '#ffffff', ['#d23b2c', '#e8563f', '#4f8a3b', '#f5f1e6'], 'slices'),
}

def hexrgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def table(w, h, c1, c2, rnd):
    img = Image.new('RGB', (w, h), hexrgb(c1))
    d = ImageDraw.Draw(img)
    a, b = hexrgb(c1), hexrgb(c2)
    y = 0
    while y < h:
        t = rnd.random()
        col = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
        hh = rnd.randint(6, 26)
        d.rectangle([0, y, w, y + hh], fill=col)
        y += hh
    return img.filter(ImageFilter.GaussianBlur(3))

def blob(d, cx, cy, r, color, rnd, n=14, jitter=0.25):
    pts = []
    for i in range(n):
        ang = 2 * math.pi * i / n
        rr = r * (1 + rnd.uniform(-jitter, jitter))
        pts.append((cx + rr * math.cos(ang), cy + rr * math.sin(ang)))
    d.polygon(pts, fill=color)

def food(img, cx, cy, R, pal, style, rnd):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    P = [hexrgb(p) + (255,) for p in pal]
    if style == 'rice':
        for _ in range(2600):
            a = rnd.random() * 2 * math.pi; r = R * math.sqrt(rnd.random())
            x, y = cx + r * math.cos(a), cy + r * math.sin(a)
            c = P[0] if rnd.random() < .6 else P[1]
            d.ellipse([x - 7, y - 4, x + 7, y + 4], fill=c)
        for _ in range(9):
            a = rnd.random() * 2 * math.pi; r = R * .7 * math.sqrt(rnd.random())
            blob(d, cx + r * math.cos(a), cy + r * math.sin(a), R * .11, P[2], rnd)
        for _ in range(30):
            a = rnd.random() * 2 * math.pi; r = R * .9 * math.sqrt(rnd.random())
            blob(d, cx + r * math.cos(a), cy + r * math.sin(a), R * .03, P[3], rnd, 8)
        for _ in range(4):
            a = rnd.random() * 2 * math.pi; r = R * .6
            blob(d, cx + r * math.cos(a), cy + r * math.sin(a), R * .09, P[min(4, len(P)-1)], rnd, 10, .1)
    elif style == 'balls':
        for i in range(7):
            a = 2 * math.pi * i / 7; r = R * .55
            x, y = cx + r * math.cos(a), cy + r * math.sin(a)
            d.ellipse([x - R*.24, y - R*.18, x + R*.24, y + R*.18], fill=P[1])
            d.ellipse([x - R*.21, y - R*.17, x + R*.19, y + R*.13], fill=P[0])
            for _ in range(40):
                d.point((x + rnd.uniform(-R*.18, R*.18), y + rnd.uniform(-R*.13, R*.1)), fill=P[2])
        blob(d, cx, cy, R * .2, (240, 230, 200, 255), rnd)
    elif style == 'slices':
        for i in range(9):
            a = 2 * math.pi * i / 9; r = R * .55
            blob(d, cx + r*math.cos(a), cy + r*math.sin(a), R*.2, P[0 if i % 2 else 1], rnd, 12, .12)
            blob(d, cx + r*math.cos(a), cy + r*math.sin(a), R*.1, P[2], rnd, 10, .2)
        for _ in range(60):
            a = rnd.random()*2*math.pi; r = R*math.sqrt(rnd.random())
            d.ellipse([cx + r*math.cos(a) - 4, cy + r*math.sin(a) - 4, cx + r*math.cos(a) + 4, cy + r*math.sin(a) + 4], fill=P[3])
    elif style == 'leaves':
        for _ in range(55):
            a = rnd.random()*2*math.pi; r = R*.85*math.sqrt(rnd.random())
            x, y = cx + r*math.cos(a), cy + r*math.sin(a)
            ang = rnd.random()*math.pi
            L = R*rnd.uniform(.15, .3)
            pts = [(x + L*math.cos(ang), y + L*math.sin(ang)), (x + L*.35*math.cos(ang+1.6), y + L*.35*math.sin(ang+1.6)),
                   (x - L*math.cos(ang), y - L*math.sin(ang)), (x + L*.35*math.cos(ang-1.6), y + L*.35*math.sin(ang-1.6))]
            d.polygon(pts, fill=P[rnd.randint(0, 1)])
        for _ in range(10):
            a = rnd.random()*2*math.pi; r = R*.7*math.sqrt(rnd.random())
            blob(d, cx + r*math.cos(a), cy + r*math.sin(a), R*.08, P[2], rnd)
        for _ in range(14):
            a = rnd.random()*2*math.pi; r = R*.7*math.sqrt(rnd.random())
            blob(d, cx + r*math.cos(a), cy + r*math.sin(a), R*.05, P[3], rnd)
    elif style == 'steak':
        blob(d, cx - R*.1, cy, R*.62, P[2], rnd, 18, .12)
        blob(d, cx - R*.1, cy, R*.56, P[0], rnd, 18, .1)
        for i in range(6):
            x = cx - R*.5 + i*R*.18
            d.line([x, cy - R*.45, x + R*.2, cy + R*.45], fill=(40, 20, 12, 255), width=10)
        for _ in range(12):
            blob(d, cx + R*.55 + rnd.uniform(-R*.15, R*.15), cy + rnd.uniform(-R*.5, R*.5), R*.07, P[3], rnd)
    elif style == 'fish':
        pts = [(cx - R*.8, cy), (cx - R*.2, cy - R*.32), (cx + R*.5, cy - R*.2), (cx + R*.85, cy - R*.35),
               (cx + R*.75, cy), (cx + R*.85, cy + R*.35), (cx + R*.5, cy + R*.2), (cx - R*.2, cy + R*.32)]
        d.polygon(pts, fill=P[1]); 
        inner = [(x*0.9 + cx*0.1, y*0.85 + cy*0.15) for x, y in pts]
        d.polygon(inner, fill=P[0])
        for i in range(7):
            x = cx - R*.45 + i*R*.13
            d.arc([x - R*.1, cy - R*.25, x + R*.1, cy + R*.25], 300, 60, fill=P[1] , width=5)
        for _ in range(8):
            blob(d, cx + rnd.uniform(-R*.6, R*.6), cy + R*.55 + rnd.uniform(-R*.1, R*.1), R*.06, P[3], rnd)
        blob(d, cx - R*.55, cy - R*.5, R*.14, P[min(4, len(P)-1)], rnd, 10, .05)
    elif style == 'cake':
        d.pieslice([cx - R*.75, cy - R*.75, cx + R*.75, cy + R*.75], -20, 300, fill=P[1])
        d.pieslice([cx - R*.68, cy - R*.68, cx + R*.68, cy + R*.68], -20, 300, fill=P[0])
        for _ in range(40):
            a = rnd.random()*2*math.pi; r = R*.6*math.sqrt(rnd.random())
            d.point((cx + r*math.cos(a), cy + r*math.sin(a)), fill=P[2])
        for i in range(5):
            blob(d, cx + R*.5 + rnd.uniform(-.1, .1)*R, cy - R*.45 + i*R*.12, R*.05, P[3], rnd)
    elif style == 'block':
        for i in range(2):
            x = cx - R*.3 + i*R*.45; y = cy - R*.15 + i*R*.25
            d.rounded_rectangle([x - R*.35, y - R*.25, x + R*.35, y + R*.25], radius=int(R*.08), fill=P[1])
            d.rounded_rectangle([x - R*.31, y - R*.22, x + R*.31, y + R*.2], radius=int(R*.07), fill=P[0])
        blob(d, cx + R*.45, cy - R*.45, R*.18, P[2], rnd, 16, .1)
        for _ in range(80):
            d.point((cx + rnd.uniform(-R*.6, R*.6), cy + rnd.uniform(-R*.4, R*.5)), fill=P[3])
    elif style == 'cubes':
        for _ in range(26):
            x = cx + rnd.uniform(-R*.6, R*.6); y = cy + rnd.uniform(-R*.6, R*.6)
            if (x-cx)**2 + (y-cy)**2 > (R*.7)**2: continue
            s = R*rnd.uniform(.09, .14)
            d.rounded_rectangle([x - s, y - s, x + s, y + s], radius=int(s*.4), fill=P[rnd.randint(0, 1)])
        for _ in range(12):
            a = rnd.random()*2*math.pi; r = R*.5*math.sqrt(rnd.random())
            blob(d, cx + r*math.cos(a), cy + r*math.sin(a), R*.07, P[2 + rnd.randint(0, 1)], rnd)
    elif style == 'glass':
        d.ellipse([cx - R*.75, cy - R*.75, cx + R*.75, cy + R*.75], fill=P[3][:3] + (150,))
        d.ellipse([cx - R*.62, cy - R*.62, cx + R*.62, cy + R*.62], fill=P[0][:3] + (220,))
        blob(d, cx + R*.2, cy - R*.1, R*.28, P[1], rnd, 20, .05)
        blob(d, cx + R*.2, cy - R*.1, R*.22, P[0], rnd, 20, .05)
        for _ in range(9):
            x = cx + rnd.uniform(-R*.45, R*.45); y = cy + rnd.uniform(-R*.45, R*.45)
            d.rounded_rectangle([x - 22, y - 22, x + 22, y + 22], radius=8, fill=(255, 255, 255, 140))
        for _ in range(3):
            blob(d, cx - R*.3 + rnd.uniform(-20, 20), cy + R*.3, R*.07, P[2], rnd)
    layer = layer.filter(ImageFilter.GaussianBlur(1.2))
    img.paste(layer, (0, 0), layer)

def plate_image(key, w, h, seed):
    (c1, c2), plate, pal, style = DISHES[key]
    rnd = random.Random(seed)
    img = table(w, h, c1, c2, rnd).convert('RGBA')
    cx, cy = w / 2, h / 2
    R = min(w, h) * .42
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([cx - R + 18, cy - R + 26, cx + R + 18, cy + R + 26], fill=(0, 0, 0, 110))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(24)))
    d = ImageDraw.Draw(img)
    pc = hexrgb(plate)
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=pc + (255,))
    rim = tuple(max(0, v - 18) for v in pc)
    d.ellipse([cx - R*.78, cy - R*.78, cx + R*.78, cy + R*.78], fill=rim + (255,))
    d.ellipse([cx - R*.76, cy - R*.76, cx + R*.76, cy + R*.76], fill=pc + (255,))
    food(img, cx, cy, R * .7, pal, style, rnd)
    # luz suave
    glow = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([-w*.3, -h*.3, w*.7, h*.5], fill=(255, 240, 210, 40))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(80)))
    return img.convert('RGB')

def main():
    for i, key in enumerate(DISHES):
        sq = plate_image(key, 1200, 1200, i)
        sq.save(f'{OUT}/{key}.jpg', quality=84)
        tall = plate_image(key, 1080, 1920, i + 100)
        tall.save(f'{OUT}/{key}-poster.jpg', quality=82)
    for key in ['croquetas', 'paella', 'negro', 'chuleton', 'lubina', 'tarta', 'vermut', 'pulpo']:
        src = f'{OUT}/{key}-poster.jpg'
        # vídeo vertical 720x1280, 6 s: zoom lento + giro suave
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-i', src, '-t', '6', '-vf',
            "scale=1260:2240,rotate=0.04*sin(2*PI*t/6):ow=iw:oh=ih:c=black,zoompan=z='1+0.0016*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=720x1280:fps=30,format=yuv420p",
            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-movflags', '+faststart', '-an',
            f'{OUT}/{key}.mp4'], check=True)
    # logotipos
    for name, bg, fg, txt in [('logo-brasa', '#1f3d2b', '#e8a33d', 'B&S'), ('logo-huerta', '#f3efe2', '#5b7f2c', 'HV')]:
        img = Image.new('RGB', (512, 512), hexrgb(bg)); d = ImageDraw.Draw(img)
        d.ellipse([40, 40, 472, 472], outline=hexrgb(fg), width=18)
        from PIL import ImageFont
        try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', 150)
        except Exception: f = ImageFont.load_default()
        bb = d.textbbox((0, 0), txt, font=f); d.text(((512 - bb[2]) / 2, (512 - bb[3]) / 2 - 10), txt, fill=hexrgb(fg), font=f)
        img.save(f'{OUT}/{name}.png')

main()
