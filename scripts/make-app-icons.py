"""Build PWA / Apple icons from the supplied brand icon (no redrawing: the
logo PNG is only scaled and placed on a cream square, with padding for the
maskable safe zone). Run: python3 scripts/make-app-icons.py"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/brand/icon-full-colour.png"
OUT = ROOT / "public/icons"
CREAM = (246, 241, 231, 255)

def make(size: int, scale: float, name: str):
    bg = Image.new("RGBA", (size, size), CREAM)
    logo = Image.open(SRC).convert("RGBA")
    s = round(size * scale)
    logo = logo.resize((s, s), Image.LANCZOS)
    off = (size - s) // 2
    bg.alpha_composite(logo, (off, off))
    bg.convert("RGB").save(OUT / name, optimize=True)

OUT.mkdir(parents=True, exist_ok=True)
make(192, 0.86, "icon-192.png")
make(512, 0.86, "icon-512.png")
# Maskable: Android may crop to a circle covering the central 80%.
make(192, 0.72, "icon-maskable-192.png")
make(512, 0.72, "icon-maskable-512.png")
make(180, 0.86, "apple-touch-icon.png")
print("icons written to", OUT)
