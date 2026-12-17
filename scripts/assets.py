#!/usr/bin/env python3
"""Descarcă imaginile publice de pe site-urile sursă și le optimizează (WebP).

Folosire:  python3 scripts/assets.py <dir-cache-descarcari> <dir-proiect>

- speakeri  -> static/assets/<site>/speakers/<id>.webp   (pătrat, 360 px)
- logouri   -> static/assets/<site>/logos/<slug>.webp    (max 360x220)
- galerie   -> static/assets/<site>/gallery/NN.webp      (max 1600 px)
- logo site -> static/assets/<site>/logo.webp
Adaugă în data/raw/<site>.json câmpul "img" pentru fiecare element.
"""
import hashlib, json, os, re, subprocess, sys, unicodedata
from PIL import Image, ImageOps

CACHE, OUT = sys.argv[1], sys.argv[2]
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0 Safari/537.36"
SITES = {
    "fif": ("foodintelforum.ro", "https://foodintelforum.ro/wp-content/uploads/2019/05/cropped-logo-fif-frunza-verde.jpg"),
    "bfs": ("bucharestfoodsummit.ro", "https://bucharestfoodsummit.ro/wp-content/uploads/2018/09/cropped-red-01-700x.png"),
    "tifs": ("timisoarafoodsummit.ro", "https://timisoarafoodsummit.ro/wp-content/uploads/2026/07/sigla-TiFS-mica-2026.png"),
}
GALLERY_MAX = 14


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def fetch(url, dom):
    if url.startswith("//"):
        url = "https:" + url
    url = url.replace("http://", "https://")
    d = os.path.join(CACHE, dom, "img")
    os.makedirs(d, exist_ok=True)
    path = os.path.join(d, hashlib.sha1(url.encode()).hexdigest()[:16])
    if not os.path.exists(path) or os.path.getsize(path) < 200:
        subprocess.run(["curl", "-sL", "-m", "40", "-A", UA, "-o", path, url], check=False)
    return path if os.path.exists(path) and os.path.getsize(path) > 200 else None


def bigger(url):
    """Încearcă varianta mai mare a unei miniaturi WordPress (-300x300 -> original)."""
    return re.sub(r"-\d{2,4}x\d{2,4}(\.\w+)$", r"\1", url)


def save(img, path, q=80, lossless=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "WEBP", quality=q, method=6, lossless=lossless)


def openimg(path):
    im = Image.open(path)
    im = ImageOps.exif_transpose(im)
    return im


def speaker(src, dom, dest):
    for u in (bigger(src), src):
        p = fetch(u, dom)
        if not p:
            continue
        try:
            im = openimg(p).convert("RGB")
        except Exception:
            continue
        # decupaj pătrat ancorat sus (fețele sunt în partea de sus a portretelor)
        im = ImageOps.fit(im, (360, 360), Image.LANCZOS, centering=(0.5, 0.2))
        save(im, dest, 78)
        return True
    return False


def logo(src, dom, dest):
    for u in (bigger(src), src):
        p = fetch(u, dom)
        if not p:
            continue
        try:
            im = openimg(p)
        except Exception:
            continue
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        im = Image.alpha_composite(bg, im).convert("RGB")
        # taie marginile albe ca logourile să aibă aceeași greutate vizuală
        inv = ImageOps.invert(im.convert("L")).point(lambda v: 255 if v > 12 else 0)
        box = inv.getbbox()
        if box:
            im = im.crop(box)
        im.thumbnail((360, 220), Image.LANCZOS)
        save(im, dest, 88)
        return im.size
    return None


def photo(src, dom, dest, w=1600):
    for u in (bigger(src), src):
        p = fetch(u, dom)
        if not p:
            continue
        try:
            im = openimg(p).convert("RGB")
        except Exception:
            continue
        im.thumbnail((w, w), Image.LANCZOS)
        save(im, dest, 76)
        return im.size
    return None


def main():
    for key, (dom, logo_url) in SITES.items():
        raw_path = os.path.join(OUT, "data", "raw", key + ".json")
        data = json.load(open(raw_path, encoding="utf-8"))
        base = os.path.join(OUT, "static", "assets", key)
        ok = miss = 0
        for s in data["speakers"]:
            rel = f"speakers/{s['id']}.webp"
            if speaker(s["src"], dom, os.path.join(base, rel)):
                s["img"] = rel
                ok += 1
            else:
                s["img"] = ""
                miss += 1
        for tier in data["sponsors"]:
            for it in tier["items"]:
                rel = f"logos/{slug(it['name'])[:40]}.webp"
                size = logo(it["src"], dom, os.path.join(base, rel))
                if size:
                    it["img"], it["w"], it["h"] = rel, size[0], size[1]
                    ok += 1
                else:
                    it["img"] = ""
                    miss += 1
        # logo-ul evenimentului (păstrat cu transparență dacă are)
        p = fetch(logo_url, dom)
        if p:
            im = openimg(p).convert("RGBA")
            im.thumbnail((640, 240), Image.LANCZOS)
            save(im, os.path.join(base, "logo.webp"), 92)
            data["logo"] = {"img": "logo.webp", "w": im.size[0], "h": im.size[1]}
        # galerie
        urls_file = os.path.join(CACHE, dom, "gallery_all.txt")
        gallery = []
        if os.path.exists(urls_file):
            seen, urls = set(), []
            for u in open(urls_file).read().split():
                b = bigger(u)
                if b not in seen:
                    seen.add(b)
                    urls.append(u)
            step = max(1, len(urls) // GALLERY_MAX)
            for i, u in enumerate(urls[::step][:GALLERY_MAX]):
                rel = f"gallery/{i + 1:02d}.webp"
                size = photo(u, dom, os.path.join(base, rel))
                if size:
                    gallery.append({"img": rel, "w": size[0], "h": size[1]})
        data["gallery"] = gallery
        json.dump(data, open(raw_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"{key}: {ok} imagini ok, {miss} lipsă, {len(gallery)} fotografii galerie")


if __name__ == "__main__":
    main()
