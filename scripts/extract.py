#!/usr/bin/env python3
"""Extrage conținutul public de pe site-urile actuale în date structurate.

Folosire:  python3 -I scripts/extract.py <dir-cu-html-descarcat> <dir-proiect>

Citește HTML-ul descărcat (homepage, grila de speakeri, pagina de program din
API-ul public WordPress) și scrie data/raw/<site>.json. Nu inventează nimic:
tot ce apare în JSON există pe site-urile sursă.
"""
import json, os, re, sys, html, unicodedata
from html.parser import HTMLParser

SRC, OUT = sys.argv[1], sys.argv[2]

SITES = {
    "fif": "foodintelforum.ro",
    "bfs": "bucharestfoodsummit.ro",
    "tifs": "timisoarafoodsummit.ro",
}

# Nume corecte pentru logouri (pe site-uri titlurile imaginilor sunt de tip "moeny ro x2").
ORG = [
    ("smart-home", "Smart Home Development", "http://www.smarthomedevelopment.ro/"),
    ("bradet", "Lactate Brădet", "https://lactatebradet.ro/"),
    ("serele", "Serele SupeR", "https://www.facebook.com/people/Serele-SupeR/100063612788715/"),
    ("arhivare", "Centrul General de Arhivare", "https://cgarhivare.ro/ro"),
    ("eutron", "Eutron Invest România", "https://www.eutron.ro/"),
    ("qualiplant", "Qualiplant", ""),
    ("euroagroconnect", "EuroAgroConnect", ""),
    ("vectr", "Vectr Fresh", "https://vectr-holdings.com/"),
    ("fit4you", "Fit4You", "https://www.fit4you.ro/fit4you-leclub"),
    ("gradina-snagov", "Grădina Snagov", "https://gradinasnagov.ro/"),
    ("mirdatod", "Mirdatod – Lactate de Ibănești", "https://mirdatod.ro/"),
    ("benedek", "Benedek", "https://benedek.ro/"),
    ("thymos", "Thymos", ""),
    ("bunulei", "BunUlei", "https://www.facebook.com/people/Bunulei/61577922913675/"),
    ("warehouse", "Warehouse Design Systems", "https://www.wdsystems.ro/"),
    ("cuptorul", "Cuptorul din Poveste", "https://cuptoruldinpoveste.ro/"),
    ("recreation", "Recreation", "https://www.recreation.ro/"),
    ("romano-americana", "Universitatea Româno-Americană", "https://www.rau.ro/"),
    ("fdior", "FPIOR – Federația Patronatelor din Industria Ospitalității", "https://fpior.ro/"),
    ("biris", "Biriș Goran", "https://birisgoran.ro/"),
    ("usamv", "USAMV București", "https://usamv.ro/"),
    ("auchan", "Auchan România", "https://www.auchan.ro/"),
    ("asas", "Academia de Științe Agricole și Silvice (ASAS)", "https://www.asas.ro/"),
    ("castel-salbek", "Asociația Castel Salbek", "https://www.asociatiacastelsalbek.ro/"),
    ("csappr", "CSAPPR – Comitetul Sectorial pentru Agricultură, Piscicultură și Pescuit", ""),
    ("csar", "CSAR", ""),
    ("alianta", "Alianța pentru Agricultură și Cooperare", ""),
    ("agrofish", "Agrofish", ""),
    ("politehnica", "Universitatea Politehnica Timișoara", "https://www.upt.ro/"),
    ("uvt", "Universitatea de Vest din Timișoara", "https://uvt.ro/"),
    ("usvt", "USVT „Regele Mihai I” din Timișoara", "https://www.usab-tm.ro/ro"),
    ("tundrea", "Țundrea & Asociații", "https://www.tundreasiasociatii.ro/"),
    ("antena-sate", "Radio România Antena Satelor", "https://www.antenasatelor.ro/live/"),
    ("radio-romaniatimisoara", "Radio România Timișoara", "https://www.radiotimisoara.ro/"),
    ("radio-romania", "Radio România", "https://www.srr.ro/"),
    ("infofinanciar", "Infofinanciar", "https://www.infofinanciar.ro/"),
    ("evz", "Evenimentul Zilei", "https://evz.ro/"),
    ("ziua-de-vest", "Ziua de Vest", "https://www.ziuadevest.ro/"),
    ("capital", "Capital", "https://www.capital.ro/"),
    ("moeny", "Money.ro", "https://www.money.ro/"),
    ("lumea-banilor", "Lumea Banilor", "https://luba.ro/"),
    ("luba", "Lumea Banilor", "https://luba.ro/"),
    ("economistul", "Economistul", "https://www.economistul.ro/"),
    ("romania-functioneaza", "#RomâniaFuncționează", "https://www.youtube.com/channel/UC1tuOj0goFKEnxyOCzz4JKA"),
    ("agro-standard", "Agro Standard", "https://www.agrostandard.ro/"),
    ("agrostandard", "Agro Standard", "https://www.agrostandard.ro/"),
    ("food-biz", "FoodBiz", "https://foodbiz.ro/"),
    ("foodbiz", "FoodBiz", "https://foodbiz.ro/"),
    ("ase-", "ASE București", "https://www.ase.ro/"),
]

TIERS = ["SPONSOR PLATINUM", "SPONSOR GOLD", "SPONSOR SILVER", "SPONSOR BRONZE",
         "SPONSOR SUSTENABILITATE", "SPONSORI SUSTENABILITATE", "SPONSOR PANEL",
         "SPONSOR BRAND & PRODUCT EXPOSURE", "SPONSORI BRAND & PRODUCT EXPOSURE",
         "SPONSOR DEGUSTARE", "EXPOZANȚI", "PARTENERI", "PARTENERI MEDIA"]
TIER_NAME = {
    "SPONSOR PLATINUM": "Sponsor Platinum", "SPONSOR GOLD": "Sponsor Gold",
    "SPONSOR SILVER": "Sponsor Silver", "SPONSOR BRONZE": "Sponsor Bronze",
    "SPONSOR SUSTENABILITATE": "Sponsori Sustenabilitate", "SPONSORI SUSTENABILITATE": "Sponsori Sustenabilitate",
    "SPONSOR PANEL": "Sponsori Panel",
    "SPONSOR BRAND & PRODUCT EXPOSURE": "Brand & Product Exposure",
    "SPONSORI BRAND & PRODUCT EXPOSURE": "Brand & Product Exposure",
    "SPONSOR DEGUSTARE": "Sponsori Degustare", "EXPOZANȚI": "Expozanți",
    "PARTENERI": "Parteneri", "PARTENERI MEDIA": "Parteneri media",
}


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def clean(s):
    return " ".join(html.unescape(s).replace("\xa0", " ").split())


class Flat(HTMLParser):
    """Aplatizează HTML-ul într-o secvență de ('img', src, alt, title, href) și ('txt', text, tag)."""

    BLOCK = {"p", "div", "h1", "h2", "h3", "h4", "h5", "li", "br", "tr", "figcaption", "section"}

    def __init__(self):
        super().__init__()
        self.out, self.buf, self.skip, self.href, self.tag = [], "", 0, None, "p"

    def flush(self):
        t = clean(self.buf)
        if t:
            self.out.append(("txt", t, self.tag))
        self.buf = ""

    def handle_starttag(self, t, a):
        a = dict(a)
        if t in ("script", "style", "noscript"):
            self.skip += 1
        if t in self.BLOCK:
            self.flush()
            if t in ("h1", "h2", "h3", "h4"):
                self.tag = t
            elif t != "br":
                self.tag = "p"
        if t == "a":
            self.href = a.get("href")
        if t == "img":
            self.flush()
            src = a.get("data-src") or a.get("data-lazy-src") or a.get("src") or ""
            self.out.append(("img", src, clean(a.get("alt") or ""), clean(a.get("title") or ""), self.href or ""))

    def handle_endtag(self, t):
        if t in ("script", "style", "noscript"):
            self.skip = max(0, self.skip - 1)
        if t in self.BLOCK:
            self.flush()
            if t in ("h1", "h2", "h3", "h4"):
                self.tag = "p"
        if t == "a":
            self.href = None

    def handle_data(self, d):
        if not self.skip:
            self.buf += d


def flat(path_or_html, is_html=False):
    raw = path_or_html if is_html else open(path_or_html, encoding="utf-8", errors="replace").read()
    p = Flat()
    p.feed(raw)
    p.flush()
    return p.out


def org_for(src, alt, title):
    key = src.lower().split("/")[-1]
    for k, name, url in ORG:
        if k in key:
            return name, url
    return (alt or title or key), ""


def split_name(text):
    m = re.split(r"\s+[-–]\s+|\s+[-–]$", text, maxsplit=1)
    name = m[0].strip()
    role = m[1].strip() if len(m) > 1 else ""
    return name, role


def speakers_fif(seq):
    out, on = [], False
    for i, it in enumerate(seq):
        if it[0] == "txt" and it[1] == "SPEAKERI":
            on = True
            continue
        if on and it[0] == "txt" and it[1].startswith("SPONSOR"):
            break
        if on and it[0] == "img" and i + 1 < len(seq) and seq[i + 1][0] == "txt":
            name, role = split_name(seq[i + 1][1])
            out.append({"name": name, "role": role, "src": it[1]})
    return out


def speakers_grid(seq):
    out, i = [], 0
    while i < len(seq):
        it = seq[i]
        if it[0] == "img":
            texts = []
            j = i + 1
            while j < len(seq) and seq[j][0] == "txt":
                texts.append(seq[j][1])
                j += 1
            if texts:
                if len(texts) == 1:
                    name, role = split_name(texts[0])
                else:
                    name, role = texts[0], " ".join(texts[1:])
                    if re.search(r"\s[-–]\s*$", name):
                        name = re.sub(r"\s[-–]\s*$", "", name)
                out.append({"name": name.strip(), "role": role.strip(), "src": it[1]})
            i = j
        else:
            i += 1
    return out


def sponsors(seq):
    tiers, cur = [], None
    for it in seq:
        if it[0] == "txt":
            t = it[1].upper()
            if t in TIERS:
                cur = {"tier": TIER_NAME[t], "items": []}
                tiers.append(cur)
            elif cur is not None and t not in ("SPONSORI",):
                cur = None
        elif it[0] == "img" and cur is not None:
            name, url = org_for(it[1], it[2], it[3])
            cur["items"].append({"name": name, "url": url, "src": it[1]})
    # combină eventualele dubluri de nivel
    merged = {}
    for t in tiers:
        merged.setdefault(t["tier"], []).extend(t["items"])
    return [{"tier": k, "items": v} for k, v in merged.items() if v]


DAY = re.compile(r"^(Luni|Mar[țt]i|Miercuri|Joi|Vineri|S[âa]mb[ăa]t[ăa]|Duminic[ăa]),?\s+\d{1,2}\s+\w+", re.I)
TIME = re.compile(r"^(\d{1,2}[:.]\d{2})\s*[-–—]\s*(\d{1,2}[:.]\d{2})\s*\|?\s*(.*)$")
LABEL = re.compile(r"^(Loca[țt]ie|Moderatori?|Co-?moderatori?|Speakeri|Speakers|Generatori de dezbatere|Teme|Tem[ăa]|"
                   r"Extras din lista de participan[țt]i|Invita[țt]i speciali|Invitat special|Keynote speakers?|Participan[țt]i|"
                   r"Prezentare|Prezent[ăa]ri|Deschidere oficial[ăa]|Cuv[âa]nt de deschidere|Expozi[țt]ie [șs]i testare calitate)\s*:?\s*(.*)$", re.I)


def minutes(t):
    h, m = t.split(":")
    return int(h) * 60 + int(m)


def tifs_lines(seq):
    """Pe timisoarafoodsummit.ro zilele sunt în atributele shortcode-urilor, nu în text: le punem la loc."""
    out = []
    for kind, text, tag in seq:
        if tag == "h3" and text.startswith("Club Leader Space"):
            out.append(("txt", "Miercuri, 4 noiembrie 2026", "h2"))
            continue
        if tag == "h3" and text == "Timișoara Food Summit":
            out.append(("txt", "Joi, 5 noiembrie 2026", "h2"))
            continue
        text = text.split("PROGRAMUL SUMMIT-ULUI")[0].strip()
        if text.startswith("Urmăriți și pagina"):
            continue
        m = re.search(r"\s(09:30–10:00 Analiză de produse premium.*)$", text)
        if m and text.startswith("13:30"):
            out.append((kind, text[: m.start()].strip(), tag))
            out.append(("txt", "Vineri, 6 noiembrie 2026", "h2"))
            out.append((kind, m.group(1).strip(), tag))
            continue
        if text:
            out.append((kind, text, tag))
    return out


def program(html_src, hook=None):
    html_src = re.sub(r"\[/?vc_[^\]]*\]", "\n", html.unescape(html_src))
    html_src = re.sub(r"\[/?[a-z_]+[^\]]*\]", "\n", html_src)
    seq = [x for x in flat(html_src, True) if x[0] == "txt"]
    if hook:
        seq = hook(seq)
    intro, days, day, ses, blk = [], [], None, None, None
    for _, text, tag in seq:
        text = text.strip(" ​")
        if not text or text in ("ENGLISH", "PROGRAM"):
            continue
        # o zi + un interval orar pe aceeași linie
        m = DAY.match(text)
        if m and (tag in ("h1", "h2", "h3", "h4") or len(text) < 60):
            tm = re.search(r"(\d{1,2}[:.]\d{2}\s*[-–—]\s*\d{1,2}[:.]\d{2})\s*(.*)$", text)
            title = text[: tm.start()].strip() if tm else text
            day = {"day": title, "sessions": [], "note": (tm.group(2).strip() if tm else "")}
            days.append(day)
            ses = blk = None
            continue
        if day is None:
            intro.append(text)
            continue
        m = TIME.match(text)
        if m:
            start, end = m.group(1).replace(".", ":"), m.group(2).replace(".", ":")
            title = m.group(3).strip(" |–—-")
            # o deschidere de 5-10 minute în interiorul unei conferințe rămâne parte din ea
            if ses and minutes(end) - minutes(start) <= 15 and minutes(ses["start"]) <= minutes(start) < minutes(ses["end"]):
                blk = {"label": f"{start} · {title.rstrip(':')}", "lines": []}
                ses["blocks"].append(blk)
                continue
            ses = {"start": start, "end": end, "title": title.rstrip(":"), "blocks": []}
            day["sessions"].append(ses)
            blk = None
            continue
        if ses is None:
            day["note"] = (day["note"] + " " + text).strip()
            continue
        if not ses["title"]:
            ses["title"] = text
            continue
        line = re.sub(r"^[\*•\-–]\s*", "", text).strip()
        m = LABEL.match(line)
        if m and (":" in line[: len(m.group(1)) + 3] or line.isupper() or len(line) < 40):
            blk = {"label": m.group(1).strip().capitalize(), "lines": []}
            ses["blocks"].append(blk)
            if m.group(2).strip():
                blk["lines"].append(m.group(2).strip())
            continue
        if blk is None:
            blk = {"label": "", "lines": []}
            ses["blocks"].append(blk)
        if line:
            blk["lines"].append(line)
    testimonials = []
    if days and days[-1]["sessions"] and days[-1]["sessions"][-1]["blocks"]:
        lines = days[-1]["sessions"][-1]["blocks"][-1]["lines"]
        cut = None
        for i in range(len(lines) - 1):
            if lines[i + 1][:1] in "„“\"" and len(lines[i + 1]) > 60:
                cut = i
                break
        if cut is not None:
            tail = lines[cut:]
            del lines[cut:]
            i = 0
            while i + 1 < len(tail) and tail[i + 1][:1] in "„“\"":
                who = re.split(r",\s*|\s+[-–]\s+", tail[i], maxsplit=1)
                testimonials.append({"name": who[0].strip(), "role": who[1].strip() if len(who) > 1 else "",
                                     "quote": tail[i + 1].strip("„“”\" ")})
                i += 2
    return {"intro": intro, "days": days, "testimonials": testimonials}


def main():
    os.makedirs(os.path.join(OUT, "data", "raw"), exist_ok=True)
    for key, dom in SITES.items():
        base = os.path.join(SRC, dom)
        home = flat(os.path.join(base, "index.html"))
        if key == "fif":
            sp = speakers_fif(home)
        else:
            sp = speakers_grid(flat(os.path.join(base, "grid.html")))
        seen, uniq = set(), []
        for s in sp:
            s["id"] = slug(s["name"])
            if s["id"] and s["id"] not in seen:
                seen.add(s["id"])
                uniq.append(s)
        prog = json.load(open(os.path.join(base, "program.json"), encoding="utf-8"))
        data = {
            "source": f"https://{dom}/",
            "speakers": uniq,
            "sponsors": sponsors(home),
            "program": program(prog[0]["content"]["rendered"], tifs_lines if key == "tifs" else None) if prog else {},
        }
        with open(os.path.join(OUT, "data", "raw", key + ".json"), "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
        nses = sum(len(d["sessions"]) for d in data["program"].get("days", []))
        print(f"{key}: {len(uniq)} speakeri, {sum(len(t['items']) for t in data['sponsors'])} logouri in "
              f"{len(data['sponsors'])} niveluri, {len(data['program'].get('days', []))} zile / {nses} sesiuni")


if __name__ == "__main__":
    main()
