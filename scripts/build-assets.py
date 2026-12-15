#!/usr/bin/env python3
"""Gera assets web otimizados (WebP) a partir dos originais no disco.
Uso: python3 scripts/build-assets.py  (rodar na maquina onde estao os originais)
No Railway os assets ja vao prontos no repositorio; este script nao roda no deploy.
"""
import json, os, re, unicodedata
from PIL import Image

ROOT = os.path.expanduser("~/workspace")
OUT = os.path.join(ROOT, "overwatch-tactical-coach-railway/public")
SB = os.path.join(ROOT, "overwatch-mapas-topo/statbanana")
MEL = os.path.join(ROOT, "overwatch-mapas-topo/melhorados-2026")
NOVOS = os.path.join(ROOT, "overwatch-mapas-topo/novos")
HER = os.path.join(ROOT, "overwatch-quadro-tatico/herois")

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def conv(src, dst, maxw, q=82):
    if not os.path.exists(src):
        print("FALTA", src); return False
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im = Image.open(src).convert("RGB")
    if im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(dst, "WEBP", quality=q, method=4)
    return True

# --- Classicos StatBanana: High + Annotated (2048) e thumb da High ---
classicos = []
for f in sorted(os.listdir(os.path.join(SB, "High Resolution"))):
    if not f.endswith(".png"): continue
    nome = f[:-4]; s = slug(nome)
    conv(os.path.join(SB, "High Resolution", f), f"{OUT}/maps/{s}-high.webp", 2048)
    conv(os.path.join(SB, "High Resolution (Annotated)", f), f"{OUT}/maps/{s}-annotated.webp", 2048)
    conv(os.path.join(SB, "High Resolution", f), f"{OUT}/maps/{s}-thumb.webp", 640, 75)
    classicos.append(nome)
print("classicos", len(classicos))

# --- Melhorados 2026 (novos/secao/Stadium/Arcade/evento): principal + thumb ---
melhorados = []
for d in sorted(os.listdir(MEL)):
    p = os.path.join(MEL, d, "principal.png")
    if not os.path.exists(p): continue
    conv(p, f"{OUT}/maps/{d}-principal.webp", 1600)
    conv(os.path.join(MEL, d, "thumb.png"), f"{OUT}/maps/{d}-thumb.webp", 640, 75)
    melhorados.append(d)
print("melhorados", len(melhorados))

# --- Overheads wiki dos mapas novos (referencia de coordenadas dos pontos) ---
for f in sorted(os.listdir(NOVOS)):
    if os.path.isfile(os.path.join(NOVOS, f)) and f.rsplit(".",1)[-1] in ("png","webp","jpg"):
        conv(os.path.join(NOVOS, f), f"{OUT}/maps/ref-{slug(f.rsplit('.',1)[0])}.webp", 1600)

# --- Herois: retratos 160px webp ---
n = 0
for f in sorted(os.listdir(HER)):
    if f.endswith(".png"):
        conv(os.path.join(HER, f), f"{OUT}/heroes/{f[:-4]}.webp", 160, 85); n += 1
print("herois", n)

# --- Dados JSON (copia enxuta) ---
import shutil
for src, dst in [
    ("overwatch-quadro-tatico/dados-taticos/pontos-taticos.json", "pontos.json"),
    ("overwatch-quadro-tatico/dados-taticos/callouts-highgrounds.json", "callouts.json"),
    ("overwatch-quadro-tatico/dados-taticos/high-grounds-v2.json", "high-grounds.json"),
    ("overwatch-quadro-tatico/dados-herois/herois-oficial-2026.json", "herois.json"),
]:
    shutil.copy(os.path.join(ROOT, src), os.path.join(OUT, "data", dst))
print("dados ok")
