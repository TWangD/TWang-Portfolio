"""Project 2: turn the colour artwork into black ink with colour accents, for the aluminum style.

Usage: python tools/project2_ink.py <colour portrait.png> <colour baitfish.png> <output folder>
Writes portrait-ink.png (ink on white, meant to be multiplied over the aluminum; the accent
colours of the original are kept where ACCENTS says so) and baitfish-ink.png (black fish,
original transparency kept).
Tune INK_GAMMA / INK_MAX to make the ink lighter or heavier, and ACCENTS to choose
which of the original colours stay.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

INK_GAMMA = 0.85   # below 1 = heavier mid-tones
INK_MAX = 1.0      # 1 = deepest tones reach pure black
PAPER = 0.035      # ink amounts below this are cleaned to pure white

# Colours kept from the original. Each entry: name, hue centre (degrees), hue half-width,
# saturation where the colour starts to show, saturation where it is fully shown, strength 0..1.
ACCENTS = [
    ('orange',       28, 22, 0.30, 0.62, 1.00),
    ('yellow-green', 62, 20, 0.34, 0.66, 1.00),
    ('teal',        181, 22, 0.62, 0.90, 0.00),   # strength 0 = all teal becomes ink
]
ACCENT_BOOST = 1.18  # saturation lift so the accents hold against pure black
ACCENT_BLUR = 1.6    # px, softens the edge between ink and colour

def ink(rgb):
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722])
    low = rgb.min(axis=2)
    dark = 1 - (0.5 * lum + 0.5 * low)        # saturated colour counts as ink, not only darkness
    dark = np.clip((dark - PAPER) / (dark.max() - PAPER), 0, 1)
    return np.clip(dark ** INK_GAMMA * INK_MAX, 0, 1)

def hsv(rgb):
    mx, mn = rgb.max(axis=2), rgb.min(axis=2)
    d = mx - mn
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    safe = np.where(d == 0, 1, d)
    h = np.where(mx == r, ((g - b) / safe) % 6, np.where(mx == g, (b - r) / safe + 2, (r - g) / safe + 4)) * 60
    return np.where(d == 0, 0, h), np.where(mx == 0, 0, d / np.where(mx == 0, 1, mx)), mx

def accent_mask(rgb):
    h, s, _ = hsv(rgb)
    m = np.zeros(h.shape)
    for _, centre, width, s0, s1, strength in ACCENTS:
        dh = np.abs((h - centre + 180) % 360 - 180)
        hue = np.clip((width - dh) / (width * 0.35), 0, 1)
        sat = np.clip((s - s0) / (s1 - s0), 0, 1)
        m = np.maximum(m, hue * sat * strength)
    im = Image.fromarray((m * 255).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(ACCENT_BLUR))
    return np.asarray(im, dtype=np.float64) / 255

def boosted(rgb):
    grey = rgb.mean(axis=2, keepdims=True)
    return np.clip(grey + (rgb - grey) * ACCENT_BOOST, 0, 1)

def main(portrait, fish, out):
    a = np.asarray(Image.open(portrait).convert('RGB'), dtype=np.float64) / 255
    g = (1 - ink(a))[..., None].repeat(3, axis=2)
    m = accent_mask(a)[..., None]
    rgb = g * (1 - m) + boosted(a) * m
    Image.fromarray((rgb * 255).round().astype(np.uint8), 'RGB').save(f'{out}/portrait-ink.png', optimize=True)

    f = np.asarray(Image.open(fish).convert('RGBA'), dtype=np.float64) / 255
    shade = ink(f[..., :3]) * 0.45 + 0.55      # keep a little modelling inside each fish
    rgba = np.zeros_like(f)
    rgba[..., 3] = f[..., 3] * shade
    Image.fromarray((rgba * 255).round().astype(np.uint8), 'RGBA').save(f'{out}/baitfish-ink.png', optimize=True)

if __name__ == '__main__':
    main(*sys.argv[1:4])
