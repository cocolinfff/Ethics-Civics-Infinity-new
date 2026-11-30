from PIL import Image, ImageDraw, ImageFilter, ImageChops
import os
import re

S = 8
N = 100
W = N * S
OUT = "_tmp_tenet_icons"


def canvas():
    return Image.new("L", (W, W), 0)


def p(d, pts, fill=255):
    d.polygon([(x * S, y * S) for x, y in pts], fill=fill)


def ell(d, box, fill=255):
    d.ellipse([box[0] * S, box[1] * S, box[2] * S, box[3] * S], fill=fill)


def rrect(d, box, r, fill=255):
    d.rounded_rectangle([box[0] * S, box[1] * S, box[2] * S, box[3] * S], radius=r * S, fill=fill)


def rect(d, box, fill=255):
    d.rectangle([box[0] * S, box[1] * S, box[2] * S, box[3] * S], fill=fill)


def line(d, pts, w, fill=255):
    d.line([(x * S, y * S) for x, y in pts], fill=fill, width=int(w * S), joint="curve")


def icon_torch():
    m = canvas(); d = ImageDraw.Draw(m)
    p(d, [(50, 8), (60, 22), (57, 30), (66, 37), (62, 48), (50, 56), (38, 48), (34, 38), (42, 31), (39, 22)])
    p(d, [(50, 20), (56, 31), (52, 41), (47, 41), (43, 31)], 0)
    p(d, [(38, 54), (62, 54), (58, 65), (42, 65)])
    p(d, [(45, 65), (55, 65), (57, 92), (43, 92)])
    return m


def icon_temple():
    m = canvas(); d = ImageDraw.Draw(m)
    p(d, [(50, 12), (90, 40), (10, 40)])
    rect(d, (16, 40, 84, 47))
    for x in (23, 37, 51, 65):
        rect(d, (x, 49, x + 9, 78))
    rect(d, (14, 78, 86, 85))
    rect(d, (10, 85, 90, 92))
    return m


def icon_mask():
    m = canvas(); d = ImageDraw.Draw(m)
    ell(d, (24, 20, 76, 88))
    ell(d, (33, 38, 47, 52), 0)
    ell(d, (53, 38, 67, 52), 0)
    # smile cut
    d.pieslice([34 * S, 56 * S, 66 * S, 84 * S], 0, 180, fill=0)
    rect(d, (32, 56, 68, 66), 0)
    return m


def icon_chalice():
    m = canvas(); d = ImageDraw.Draw(m)
    # halo ring
    ell(d, (18, 6, 82, 70))
    ell(d, (25, 13, 75, 63), 0)
    # cup
    p(d, [(28, 46), (72, 46), (66, 66), (34, 66)])
    ell(d, (34, 58, 66, 74))
    rect(d, (46, 66, 54, 84))
    ell(d, (32, 82, 68, 94))
    return m


def icon_atom():
    m = canvas(); d = ImageDraw.Draw(m)
    for ang in (0, 60, 120):
        layer = canvas(); ld = ImageDraw.Draw(layer)
        ld.ellipse([12 * S, 34 * S, 88 * S, 66 * S], outline=255, width=5 * S)
        layer = layer.rotate(ang, resample=Image.BICUBIC, center=(50 * S, 50 * S))
        m = Image.fromarray(__import__("numpy").maximum(
            __import__("numpy").array(m), __import__("numpy").array(layer)))
    d = ImageDraw.Draw(m)
    ell(d, (42, 42, 58, 58))
    ell(d, (46, 46, 54, 54), 0)
    ell(d, (47, 47, 53, 53))
    return m


def icon_briefcase():
    m = canvas(); d = ImageDraw.Draw(m)
    rrect(d, (12, 38, 88, 86), 5)
    rect(d, (38, 24, 62, 40))
    rect(d, (43, 28, 57, 40), 0)
    # latch line
    rect(d, (12, 52, 88, 56), 0)
    rect(d, (44, 52, 56, 68))
    # coin
    ell(d, (62, 68, 90, 94))
    ell(d, (68, 74, 84, 88), 0)
    return m


def hexagon(cx, cy, r):
    import math
    return [(cx + r * math.cos(math.radians(60 * i - 30)),
             cy + r * math.sin(math.radians(60 * i - 30))) for i in range(6)]


def icon_hive():
    m = canvas(); d = ImageDraw.Draw(m)
    cells = [(50, 26), (28, 50), (72, 50), (50, 74)]
    for cx, cy in cells:
        p(d, hexagon(cx, cy, 16))
    for cx, cy in cells:
        p(d, hexagon(cx, cy, 6), 0)
    return m


def icon_chip():
    m = canvas(); d = ImageDraw.Draw(m)
    rrect(d, (26, 26, 74, 74), 4)
    for x in (32, 42, 52, 62):
        rect(d, (x, 16, x + 4, 27))
        rect(d, (x, 73, x + 4, 84))
    for y in (32, 42, 52, 62):
        rect(d, (16, y, 27, y + 4))
        rect(d, (73, y, 84, y + 4))
    rect(d, (38, 38, 62, 62), 0)
    ell(d, (44, 44, 56, 56))
    return m


def icon_hand():
    m = canvas(); d = ImageDraw.Draw(m)
    ell(d, (28, 50, 72, 82))
    # fingers
    for i, x in enumerate((32, 41, 50, 59)):
        top = 30 if i in (1, 2) else 36
        rrect(d, (x, top, x + 8, 58), 3)
    # thumb
    rrect(d, (18, 52, 32, 62), 4)
    rrect(d, (34, 60, 66, 82), 5)
    return m


ICONS = {
    "theme": icon_torch,
    "politics": icon_temple,
    "culture": icon_mask,
    "religion": icon_chalice,
    "tech": icon_atom,
    "corporate": icon_briefcase,
    "hive": icon_hive,
    "machine": icon_chip,
    "normal": icon_hand,
}


def style(mask):
    mask100 = mask.resize((100, 100), Image.LANCZOS)
    outline = mask100.filter(ImageFilter.MaxFilter(3))
    from PIL import ImageChops
    outline = ImageChops.subtract(outline, mask100)
    # gradient fill
    grad = Image.new("RGBA", (100, 100))
    px = grad.load()
    for y in range(100):
        t = y / 99
        v = int(246 - 62 * t)
        for x in range(100):
            px[x, y] = (v, v, v, 255)
    # bevel: light top-left inner edge, dark bottom-right inner edge
    from PIL import ImageChops
    up = ImageChops.offset(mask100, -1, -1)
    dn = ImageChops.offset(mask100, 1, 1)
    light = ImageChops.subtract(mask100, up).filter(ImageFilter.GaussianBlur(0.6))
    dark = ImageChops.subtract(mask100, dn).filter(ImageFilter.GaussianBlur(0.8))
    out = Image.new("RGBA", (100, 100), (0, 0, 0, 0))
    out.paste((150, 150, 150, 255), (0, 0), outline)
    out.paste(grad, (0, 0), mask100)
    hl = Image.new("RGBA", (100, 100), (255, 255, 255, 0))
    hl.putalpha(light.point(lambda v: int(v * 0.55)))
    out.alpha_composite(hl)
    sh = Image.new("RGBA", (100, 100), (40, 40, 40, 0))
    sh.putalpha(dark.point(lambda v: int(v * 0.45)))
    out.alpha_composite(sh)
    return out


ROOT = os.getcwd()
REF = r"E:\GAME\steamapps\common\Stellaris\gfx\interface\icons\tenets\tenet_civility.dds"
HEADER = open(REF, "rb").read(128)

CAT_MAP = {
    "主题理念": "theme",
    "政治结构": "politics",
    "国民文化": "culture",
    "宗教教义": "religion",
    "独特技术": "tech",
    "企业理念": "corporate",
    "蜂巢理念": "hive",
    "智械理念": "machine",
    "普通理念": "normal",
}
LOC = "localisation/simp_chinese/replace/意识形态文本覆盖_l_simp_chinese.yml"
ICON_DIR = os.path.join(ROOT, "gfx/interface/icons/tenets")
GFX_PATH = os.path.join(ROOT, "interface/msi_dsai_tenet_icons.gfx")


def write_dds():
    os.makedirs(ICON_DIR, exist_ok=True)
    for short in CAT_MAP.values():
        im = style(ICONS[short]())
        r, g, b, a = im.split()
        im = Image.merge("RGBA", (
            ImageChops.multiply(r, a),
            ImageChops.multiply(g, a),
            ImageChops.multiply(b, a),
            a,
        ))
        out = os.path.join(ICON_DIR, "msi_tenet_" + short + ".dds")
        open(out, "wb").write(HEADER + im.tobytes())
        print("dds", os.path.basename(out))


def read_categories():
    cur = None
    cat = {}
    for line in open(os.path.join(ROOT, LOC), encoding="utf-8-sig"):
        m = re.match(r"^\s*#\s+(主题理念|政治结构|国民文化|宗教教义|独特技术|企业理念|蜂巢理念|智械理念|普通理念)\s*$", line)
        if m:
            cur = m.group(1)
            continue
        m = re.match(r'^\s*(tenet_[A-Za-z0-9_]+):\s*"', line)
        if m and cur and not m.group(1).endswith("_desc"):
            cat[m.group(1)] = cur
    return cat


def write_gfx(cat):
    lines = ["spriteTypes = {", ""]
    for tk in sorted(cat):
        short = CAT_MAP[cat[tk]]
        lines.append("\tspriteType = {")
        lines.append(f'\t\tname = "GFX_{tk}"')
        lines.append(f'\t\ttexturefile = "gfx/interface/icons/tenets/msi_tenet_{short}.dds"')
        lines.append('\t\teffectFile = "gfx/FX/buttonstate_onlydisable.shader"')
        lines.append("\t}")
        lines.append("")
    lines.append("}")
    open(GFX_PATH, "w", encoding="utf-8", newline="\n").write("\n".join(lines))
    print("gfx", len(cat), "sprites")


def main():
    write_dds()
    cat = read_categories()
    write_gfx(cat)


if __name__ == "__main__":
    main()
