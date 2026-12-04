"""Ubah SVG berlapis tokoh 2D (paket Raka & Pijar) jadi src/tokoh2d/data.js untuk mesin 2D.
Jalankan ulang kalau file di aset2d_sumber/ diganti:  python alat/svg2d.py"""
import json, re, xml.etree.ElementTree as ET
from pathlib import Path
from svgelements import SVG, Group, Shape

SUMBER = Path(__file__).resolve().parent.parent / "aset2d_sumber"
TUJUAN = Path(__file__).resolve().parent.parent / "src" / "tokoh2d" / "data.js"
FILE = {"raka": "raka.svg", "raka_tudung": "raka_tudung.svg", "pijar": "pijar.svg", "sekar": "sekar.svg", "bimo": "bimo.svg",
        "ratna": "bu_ratna.svg", "darto": "pak_darto.svg", "oyen": "oyen.svg"}
WAJAH = {"kepala", "rambut", "mata", "alis", "pipi", "plester", "mulut", "kacamata", "kumis", "peci", "hijab", "topi-terbalik",
         "cepol", "pita", "telinga", "tunas", "kuncup", "poni", "tudung", "tudung-naik", "kalung",
         "rambut-belakang", "rambut-poni", "hidung", "mulut-kumis", "tepi-tudung"}
# (tokoh, lapisan, taruh sebelum lapisan, geser y)
PERBAIKAN = [("bimo", "celana", "badan-kaus", 20)]
ET.register_namespace("", "http://www.w3.org/2000/svg")
ET.register_namespace("inkscape", "http://www.inkscape.org/namespaces/inkscape")


def bbox_lapisan(path, lid):
    svg = SVG.parse(str(path))
    for e in svg.elements():
        if isinstance(e, Group) and e.values.get("id") == lid:
            bb = e.bbox()
            return [round(v, 1) for v in bb] if bb else None
    return None


def isi(el):
    s = "".join(ET.tostring(c, encoding="unicode") for c in el)
    s = re.sub(r'\s?xmlns(:\w+)?="[^"]+"', "", s)
    return re.sub(r"\s+", " ", s).strip()


data = {}
for nama, f in FILE.items():
    p = SUMBER / f
    root = ET.parse(p).getroot()
    vb = [float(x) for x in root.attrib["viewBox"].split()]
    lap = []
    for g in root:
        if not g.tag.endswith("g"):
            continue
        lid = g.attrib.get("id")
        item = {"id": lid, "svg": isi(g), "wajah": lid in WAJAH, "bbox": bbox_lapisan(p, lid)}
        rot = next((c.attrib.get("transform", "") for c in g if c.tag.endswith("g") and "rotate" in c.attrib.get("transform", "")), "")
        m = re.match(r"rotate\(\s*(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\)", rot)
        if m and lid.startswith("lengan"):
            item["pivot"] = [float(m.group(2)), float(m.group(3))]
        lap.append(item)
    # <defs> (pola garis, gradien cahaya) ikut dibawa; id diberi awalan nama tokoh supaya tidak bentrok antar-tokoh
    defs = "".join(isi(g) for g in root if g.tag.endswith("defs"))
    ids_def = re.findall(r'id="([\w-]+)"', defs)
    for i in ids_def:
        defs = defs.replace(f'id="{i}"', f'id="{nama}-{i}"').replace(f"url(#{i})", f"url(#{nama}-{i})")
        for l in lap:
            l["svg"] = l["svg"].replace(f"url(#{i})", f"url(#{nama}-{i})")
    # perbaikan kecil desain: celana Bimo di belakang kaus (kaus menutupi pinggang), diturunkan sedikit supaya tetap terlihat
    for nm, lid, sebelum, geser in PERBAIKAN:
        if nm != nama:
            continue
        a = next((l for l in lap if l["id"] == lid), None)
        b = next((l for l in lap if l["id"] == sebelum), None)
        if a and b:
            lap.remove(a)
            a["svg"] = f'<g transform="translate(0 {geser})">{a["svg"]}</g>'
            if a["bbox"]:
                a["bbox"] = [a["bbox"][0], a["bbox"][1] + geser, a["bbox"][2], a["bbox"][3] + geser]
            lap.insert(lap.index(b), a)
    ids = {l["id"] for l in lap}
    # kepala berputar di leher: tengah-bawah bbox kepala
    kep = next((l["bbox"] for l in lap if l["id"] == "kepala"), None) or next((l["bbox"] for l in lap if l["id"] == "badan"), None)
    semua = [l["bbox"] for l in lap if l["bbox"] and l["id"] != "bayangan"]
    atas = min(b[1] for b in semua); bawah = max(b[3] for b in semua)
    data[nama] = {"w": vb[2], "h": vb[3], "defs": defs, "atas": atas, "bawah": bawah, "lapisan": lap,
                  "leher": [round((kep[0] + kep[2]) / 2, 1), round(kep[3] - (kep[3] - kep[1]) * 0.08, 1)] if kep else None,
                  "melayang": nama == "pijar"}
    print(nama, len(lap), sorted(ids))

TUJUAN.parent.mkdir(parents=True, exist_ok=True)
TUJUAN.write_text("// DIBUAT OTOMATIS oleh alat/svg2d.py dari aset2d_sumber/*.svg. Jangan diedit manual.\nexport const DATA2D = "
                  + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")
print("→", TUJUAN, TUJUAN.stat().st_size, "byte")
