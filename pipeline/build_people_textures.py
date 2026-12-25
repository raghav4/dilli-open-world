# Packs each person's skin, clothes and hair pictures into one sheet, plus a map of what can be
# recoloured (red = skin, green = main garment, blue = second garment). Run after build_people.mjs:
#   python3 pipeline/build_people_textures.py
import glob, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC, TMP, OUT = 'assets-src/rocketbox/Avatars/Adults', 'assets-src/people-tmp', 'public/people'
# hair: how much to darken it; arms: short sleeves; feet: sandals; suit: one colour head to toe, scarf uses the second colour
CFG = {'m02': dict(hair=.5), 'm03': dict(hair=.95), 'm08': dict(hair=.30, arms=1), 'm10': dict(hair=.8), 'm12': dict(hair=.8), 'm14': dict(hair=.5), 'm15': dict(hair=.8, suit=1),
       'f03': dict(hair=.9, arms=1, chest=1, feet=1), 'f05': dict(hair=.6, feet=1), 'f06': dict(hair=1, feet=1, suit=1, scarf=1), 'f07': dict(hair=.32), 'f16': dict(hair=1, suit=1)}
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
arr = lambda im: np.asarray(im, np.float32) / 255
blur = lambda a, r: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
chroma = lambda c: c / (c.sum(-1, keepdims=True) + .02)
def fill(img, cov):  # spread colour into the unused background so edges never pick up black
    lev = [(img * cov[..., None], cov)]
    while lev[-1][1].shape[0] > 1:
        a, w = lev[-1]; h = a.shape[0] // 2; lev.append((a.reshape(h, 2, h, 2, 3).mean((1, 3)), w.reshape(h, 2, h, 2).mean((1, 3))))
    out = lev[-1][0] / max(lev[-1][1].item(), 1e-4)
    for a, w in reversed(lev[:-1]): up = out.repeat(2, 0).repeat(2, 1); out = a + up * (1 - w)[..., None] if a.shape[0] == img.shape[0] else np.where(w[..., None] > .01, a / np.maximum(w, 1e-4)[..., None], up)
    return out
load = lambda f, s=(1024, 1024), m='RGB': Image.open(f).convert(m).resize(s, Image.LANCZOS)
meta = {}
for pid, cfg in CFG.items():
    j = json.load(open(f'{TMP}/{pid}.json')); T = f'{SRC}/{j["name"]}/Textures/'; find = lambda part, kind: next((f for f in sorted(glob.glob(T + f'*{part}{kind}.tga')) if ' - ' not in f), None); one = pid == 'f16'
    body = arr(load(find('_' if one else 'body_', 'color'))); K = Image.new('L', (1024, 1024), 0); d = ImageDraw.Draw(K)
    for t in j['tri']: d.polygon([(t[i] % 1.0001 * 1024, (1 - t[i + 1] % 1.0001) * 1024) for i in (0, 2, 4)], fill=t[6] + 1, outline=t[6] + 1)
    K = np.asarray(K).astype(int) - 1; cov = (K >= 0).astype(np.float32); c = chroma(body); lum = body.mean(-1)
    skin = np.zeros((1024, 1024), np.float32); ref = None
    if not one:
        hand = (K == 3) & (lum > .3) & (c[..., 0] > c[..., 2] + .06); ref = np.median(c[hand], 0) if hand.sum() > 500 else None
        if ref is not None:
            near = (1 - ss(.045, .085, np.linalg.norm(c - ref, axis=-1))) * ss(.18, .3, lum); ok = (K == 3) | ((K == 4) if cfg.get('arms') else False) | ((K == 1) if cfg.get('chest') else False) | ((K == 5) if cfg.get('feet') else False); skin = np.where(ok, near, 0)
    # Each garment is found by its own colour, so hems and cuffs follow the cloth and not the triangles
    def look(ks):
        m = np.isin(K, ks) & (skin < .3) & (lum > .03); return (np.median(c[m], 0), np.median(lum[m])) if m.sum() > 3000 else None
    away = lambda g: np.linalg.norm(c - g[0], axis=-1) + .10 * abs(np.log((lum + .01) / (g[1] + .01)))
    def garment(g, ks): r = lum / g[1]; return np.where(np.isin(K, ks), (1 - ss(.05, .11, np.linalg.norm(c - g[0], axis=-1))) * ss(.12, .3, r) * (1 - ss(2.4, 3.6, r)), 0)
    if cfg.get('suit'): g = look([0, 1, 2, 4]); cuff = (K == 3) & (away(g) < np.linalg.norm(c - (ref if ref is not None else 9), axis=-1)); skin = np.where(cuff, 0, skin); top = garment(g, [0, 1, 2, 3, 4, 5]) * (1 - skin); bot = np.zeros_like(top)
    else:
        g, g2 = look([1, 4]), look([2]); cuff = (K == 3) & (away(g) < np.linalg.norm(c - ref, axis=-1) + .02); skin = np.where(cuff, 0, skin); hem = (K == 2) & (away(g) < away(g2)); top = garment(g, [1, 2, 3, 4]) * ((K == 1) | (K == 4) | hem | cuff) * (1 - skin); bot = garment(g2, [2]) * ~hem
    head = np.zeros((1024, 1024, 3), np.float32); hs = np.zeros((1024, 1024), np.float32); hb = hs.copy(); hc = np.ones_like(hs)
    if not one:
        head = arr(load(find('head_', 'color'))); hl = head.mean(-1); hc = (blur((hl > .035).astype(np.float32), 1) > .6).astype(np.float32); q = chroma(head); y, x = np.mgrid[0:1024, 0:1024] / 1024; cheek = (abs(x - .5) < .09) & (y > .36) & (y < .43); hr = np.median(q[cheek], 0); hlm = np.median(hl[cheek]); eye = (x < .36) & (y > .58)
        hs = (1 - ss(.07, .13, np.linalg.norm(q - hr, axis=-1))) * ss(.30, .58, hl / hlm); hs = np.where(eye, 0, blur(hs, 1.5)); cloth = np.zeros_like(hs)
        if cfg.get('scarf'): cloth = (1 - ss(.04, .07, np.linalg.norm(q - 1 / 3, axis=-1))) * ss(.3, .5, hl) * ~eye; hb = cloth; hs *= 1 - cloth
        if pid == 'm15': hs *= 1 - ((y > .63) & (x > .1)); cloth = ((y > .62) & (x > .1)).astype(np.float32) * (1 - ss(.3, .7, hs))
        k = np.where(eye, 1, 1 - (1 - cfg['hair']) * (1 - np.clip(hs * 1.3, 0, 1)) * (1 - cloth)); head = srgb(lin(head) * k[..., None] * np.where((eye & (x > .17))[..., None], np.array([.62, .50, .42]), 1))
    tone = np.median(lin(head)[cheek], 0) if not one else np.zeros(3)  # the cheek is the true skin tone; necks and hairlines are in shadow
    if not one and skin.sum() > 500: Lb = lin(body); f = (Lb * (skin ** 4)[..., None]).sum((0, 1)) / (skin ** 4).sum(); body = srgb(Lb * (1 + (np.clip(tone * .86 / f, .3, 2.5) - 1) * skin[..., None]))
    op = find('opacity_', 'color'); hair = np.zeros((1024, 512, 3), np.float32); al = np.zeros((1024, 512), np.float32)
    if op:
        o = Image.open(op).convert('RGBA'); a = arr(o); h, w = a.shape[:2]; a[..., :3] *= a[..., 3:]; pm = np.dstack([np.asarray(Image.fromarray(a[..., i]).resize((512, 1024), Image.LANCZOS)) for i in range(4)]); al = np.clip(pm[..., 3], 0, 1); base = pm[..., :3].sum((0, 1)) / max(pm[..., 3].sum(), 1e-3); hair = np.where(al[..., None] > .02, pm[..., :3] / np.maximum(al, .02)[..., None], base); hair = srgb(lin(np.clip(hair, 0, 1)) * (1 if cfg.get('scarf') else cfg['hair']))
    rgb = np.concatenate([fill(body, cov), fill(head, hc), hair], 1); A = np.concatenate([np.ones((1024, 2048)), al], 1); Image.fromarray((np.clip(np.dstack([rgb, A]), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{pid}.webp', quality=86, method=5, exact=True)
    z = np.zeros((1024, 512), np.float32); mask = np.dstack([np.concatenate([skin, hs, z], 1), np.concatenate([top, np.zeros_like(top), z], 1), np.concatenate([bot, hb, np.ones_like(z) if cfg.get('scarf') else z], 1)]); m8 = Image.fromarray((np.clip(mask, 0, 1) * 255).astype(np.uint8)); m8.filter(ImageFilter.GaussianBlur(1)).resize((1280, 512), Image.BOX).save(f'{OUT}/{pid}m.webp', quality=88, method=5)
    nb = load(find('_' if one else 'body_', 'normal'), (512, 512)); N = Image.new('RGB', (1280, 512), (128, 128, 255)); N.paste(nb, (0, 0)); hn = None if one else find('head_', 'normal')
    if hn: N.paste(load(hn, (512, 512)), (512, 0))
    N.save(f'{OUT}/{pid}n.webp', quality=88, method=5); L = lin(rgb); W = np.array([.2126, .7152, .0722]); avg = lambda m, L=L: [round(float(v), 4) for v in (L * m[..., None]).sum((0, 1)) / max(m.sum(), 1)]; M = [np.clip(mask[..., i], 0, 1) ** 4 for i in range(3)]
    meta[pid] = dict(skin=[round(float(v), 4) for v in tone], top=round(float(np.dot(avg(M[1]), W)), 4), bot=round(float(np.dot(avg(M[2]), W)), 4), topc=avg(M[1]), botc=avg(M[2])); print(pid, meta[pid], 'cover', [round(float((m > .5).mean()), 3) for m in M], {s or 'colour': os.path.getsize(f'{OUT}/{pid}{s}.webp') // 1024 for s in ('', 'm', 'n')})
f = f'{OUT}/people.json'; J = json.load(open(f)); [p.update(tint=meta[p['id']]) for p in J['people']]; json.dump(J, open(f, 'w'), separators=(',', ':'))
