#!/usr/bin/env python3
"""Verify Play listing character limits and store-asset specs. Exit 1 on failure."""
import os, re, struct, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fails = []
def blocks(path):
    return re.findall(r"```\n(.*?)```", open(path, encoding="utf-8").read(), re.S)
for name in ("STORE_LISTING.md", "STORE_LISTING_ES.md"):
    b = blocks(os.path.join(ROOT, "play", name))
    if len(b) < 3: fails.append(f"{name}: expected 3 code blocks"); continue
    title, short, full = (x.rstrip("\n") for x in b[:3])
    for label, text, limit in (("title", title, 30), ("short", short, 80), ("full", full, 4000)):
        print(f"{name} {label}: {len(text)}/{limit}")
        if len(text) > limit: fails.append(f"{name} {label} over limit")
def png_size(path):
    with open(path, "rb") as f: head = f.read(24)
    return struct.unpack(">II", head[16:24]) if head[:8] == b"\x89PNG\r\n\x1a\n" else None
def png_has_alpha(path):
    with open(path, "rb") as fh: data = fh.read()
    if data[25] in (4, 6): return True  # IHDR color type: gray+alpha / RGBA
    off = 8
    while off + 8 <= len(data):  # walk chunks looking for tRNS
        length = struct.unpack(">I", data[off:off + 4])[0]
        if data[off + 4:off + 8] == b"tRNS": return True
        off += 12 + length
    return False
assets = os.path.join(ROOT, "play", "assets")
expect = {"icon_512.png": (512, 512), "feature_graphic_1024x500.png": (1024, 500)}
files = os.listdir(assets) if os.path.isdir(assets) else []
for i in range(1, 8):  # each numbered screenshot must exist exactly once
    hits = [f for f in files if f.startswith(f"{i:02d}_")]
    if len(hits) != 1: fails.append(f"expected exactly one play/assets/{i:02d}_*.png, found {hits}")
    for f in hits: expect[f] = (1920, 1080)
for f, size in sorted(expect.items()):
    p = os.path.join(assets, f)
    if not os.path.exists(p): fails.append(f"missing play/assets/{f}"); continue
    got = png_size(p); print(f"play/assets/{f}: {got} {os.path.getsize(p)}B")
    if got != size: fails.append(f"{f} is {got}, expected {size}")
    if f == "icon_512.png" and os.path.getsize(p) > 1024*1024: fails.append("icon over 1MB")
    if f != "icon_512.png":  # Play: feature graphic + screenshots are 24-bit, no alpha, <=8MB
        if os.path.getsize(p) > 8*1024*1024: fails.append(f"{f} over 8MB")
        if got and png_has_alpha(p): fails.append(f"{f} has alpha channel")
for name in ("STORE_LISTING.md", "STORE_LISTING_ES.md"):
    text = open(os.path.join(ROOT, "play", name), encoding="utf-8").read().lower()
    for bad in ("real money", "dinero de verdad", "controller-friendly", "con teclado y mando"):
        if bad in text: fails.append(f"{name}: inaccurate claim {bad!r} (no real-money earnings; no gamepad support in code)")
# Policy guards: privacy URL must stay put and be stated in both listings;
# the IAP price in Console must match screenshot 04 ($4.99) or it is retaken.
for name in ("STORE_LISTING.md", "STORE_LISTING_ES.md"):
    text = open(os.path.join(ROOT, "play", name), encoding="utf-8").read()
    if "https://mindoblivion.github.io/scrapyard-privacy/" not in text:
        fails.append(f"{name}: privacy policy URL missing/moved")
    if "yard_owner_pass" not in text and name == "STORE_LISTING.md":
        fails.append(f"{name}: product id yard_owner_pass missing")
    if "4.99" not in text:
        fails.append(f"{name}: USD 4.99 product price (screenshot 04) not stated")
    if "phatass731@gmail.com" not in text:
        fails.append(f"{name}: privacy contact phatass731@gmail.com missing (must match live policy)")
    if name == "STORE_LISTING_ES.md" and "https://mindoblivion.github.io/scrapyard-privacy/es/" not in text:
        fails.append(f"{name}: Spanish privacy policy URL missing/moved")
print("FAIL:", *fails, sep="\n") if fails else print("OK")
sys.exit(1 if fails else 0)
