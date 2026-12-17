#!/usr/bin/env python3
"""Generează imaginile de share (Open Graph, 1200x630) pentru fiecare site.
Folosire:  python3 scripts/og.py   (din rădăcina proiectului)"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, "scripts", "fonts", "Archivo.ttf")
RED, INK = (237, 28, 38), (20, 16, 13)

CARDS = [
    ("foodintelforum/og.jpg", "fif/gallery/12.webp", ["FOOD INTEL", "FORUM 2027"], "Ediția a X-a · București", "Agribusiness · Producție · Retail · HoReCa"),
    ("bucharestfoodsummit/og.jpg", "bfs/gallery/06.webp", ["BUCHAREST", "FOOD SUMMIT 2027"], "Ediția a X-a · București", "De la furcă la furculiță"),
    ("timisoarafoodsummit/og.jpg", "tifs/gallery/12.webp", ["TIMIȘOARA", "FOOD SUMMIT 2027"], "Ediția a VI-a · Timișoara", "Agribusiness · Industrie alimentară · Retail"),
    ("foodbiz/og.jpg", "fif/gallery/02.webp", ["FOODBIZ"], "Revista afacerilor Food & Drink", "Știri · Interviuri · Analize · Evenimente"),
    ("og.jpg", "bfs/gallery/04.webp", ["PATRU SITE-URI.", "UN SINGUR SISTEM."], "Concept de redesign", "Food Intel Forum · Bucharest Food Summit · Timișoara Food Summit · FoodBiz"),
]


def font(size, weight=800, width=78):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_axes([weight, width])  # ordinea axelor în fișier: wght, wdth
    return f


def card(out, photo, lines, eyebrow, sub):
    W, H = 1200, 630
    bg = Image.open(os.path.join(ROOT, "static", "assets", photo)).convert("RGB")
    s = max(W / bg.width, H / bg.height)
    bg = bg.resize((int(bg.width * s) + 1, int(bg.height * s) + 1), Image.LANCZOS)
    x, y = (bg.width - W) // 2, (bg.height - H) // 3
    bg = ImageEnhance.Color(bg.crop((x, y, x + W, y + H))).enhance(0.7)
    shade = Image.new("RGB", (W, H), INK)
    mask = Image.linear_gradient("L").rotate(90, expand=True).resize((W, H)).point(lambda v: int(150 + v * 0.38))
    img = Image.composite(shade, bg, mask)
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, 18, H), fill=RED)
    d.text((72, 70), eyebrow.upper(), font=font(26, 700, 100), fill=(255, 160, 164))
    size = 112
    while max(d.textlength(l, font=font(size, 850, 76)) for l in lines) > W - 150 and size > 60:
        size -= 4
    yy = 250 - (len(lines) - 1) * size // 2 + (30 if len(lines) == 1 else 0)
    for l in lines:
        d.text((70, yy), l, font=font(size, 850, 76), fill="white")
        yy += int(size * 0.98)
    d.text((72, H - 96), sub, font=font(28, 500, 100), fill=(232, 224, 214))
    os.makedirs(os.path.dirname(os.path.join(ROOT, "static", out)) or ".", exist_ok=True)
    img.save(os.path.join(ROOT, "static", out), "JPEG", quality=84, optimize=True, progressive=True)
    print("ok", out)


for c in CARDS:
    card(*c)
