"""Desain ulang Raka (remaja ~17 th): proporsi lebih dewasa, rambut navy jabrik ditata, ekor naga tetap.
Menulis aset2d_sumber/raka.svg dan raka_tudung.svg (lapisan sama seperti paket lama supaya mesin 2D & kostum tetap jalan).
Jalankan:  python alat/raka_remaja.py && python alat/svg2d.py"""
import math
from pathlib import Path

SUMBER = Path(__file__).resolve().parent / "keluaran"   # draf: TIDAK menimpa aset sistem
GARIS = 'stroke="#2a2140" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"'
KULIT, KULIT_G = "#fbc59b", "#e9a57c"
NAVY, NAVY_T = "#26284f", "#3b3f78"
JAKET, JAKET_G, JAKET_T = "#1d6b70", "#155156", "#2b8a8f"
KAOS, LAPIS = "#f6f2e8", "#f58a3a"
JINS, JINS_G = "#33416b", "#27325a"


def lapisan(lid, isi):
    return f'<g id="{lid}" inkscape:groupmode="layer" inkscape:label="{lid}">\n{isi}\n</g>'


def ekor():
    # ekor naga ramping: ruas mengecil melengkung ke kanan atas dari pinggul belakang
    ruas = [(458, 806, 30), (500, 800, 28), (540, 782, 26), (572, 752, 23), (594, 716, 21), (606, 678, 18), (611, 642, 15)]
    s = []
    for i, (x, y, r) in enumerate(ruas[:-1]):
        nx, ny, _ = ruas[i + 1]
        a = math.atan2(ny - y, nx - x) - math.pi / 2          # duri di sisi luar lengkungan
        bx, by = x + math.cos(a) * r * 0.9, y + math.sin(a) * r * 0.9
        tx, ty = x + math.cos(a) * (r + 22), y + math.sin(a) * (r + 22)
        px, py = -math.sin(a) * 9, math.cos(a) * 9
        s.append(f'<path d="M{bx - px:.0f},{by - py:.0f} L{tx:.0f},{ty:.0f} L{bx + px:.0f},{by + py:.0f} Z" fill="#ffcf5a" {GARIS}/>')
    for x, y, r in ruas:
        s.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#1f9e78" {GARIS}/>'
                 f'<ellipse cx="{x - r * .2:.0f}" cy="{y + r * .35:.0f}" rx="{r * .55:.0f}" ry="{r * .28:.0f}" fill="#ffcf5a" opacity=".9"/>'
                 f'<ellipse cx="{x + r * .15:.0f}" cy="{y - r * .4:.0f}" rx="{r * .35:.0f}" ry="{r * .18:.0f}" fill="#35c99c"/>')
    s.append(f'<path d="M609,630 C585,618 584,590 613,560 C642,590 640,618 616,630 Z" fill="#ffcf5a" {GARIS}/>')
    return "\n".join(s)


def kaki():
    s = [
        f'<path d="M336,760 L396,760 L392,978 L344,978 Z" fill="{JINS}" {GARIS}/>',
        f'<path d="M404,760 L464,760 L456,978 L408,978 Z" fill="{JINS}" {GARIS}/>',
        f'<path d="M352,860 Q366,868 380,860 M420,860 Q434,868 448,860" fill="none" stroke="{JINS_G}" stroke-width="5" stroke-linecap="round"/>',
        f'<path d="M398,766 L400,800" stroke="{JINS_G}" stroke-width="5" stroke-linecap="round"/>',
    ]
    for dx, arah in ((0, -1), (76, 1)):
        x0 = 330 + dx
        if arah < 0:   # sepatu kiri: ujung ke kiri
            atas = f'M{x0 + 72},1000 C{x0 + 74},982 {x0 + 66},968 {x0 + 50},966 L{x0 + 26},966 C{x0 + 8},968 {x0 - 8},984 {x0 - 8},1000 Z'
        else:
            atas = f'M{x0},1000 C{x0 - 2},982 {x0 + 6},968 {x0 + 22},966 L{x0 + 46},966 C{x0 + 64},968 {x0 + 80},984 {x0 + 80},1000 Z'
        lo, hi = (x0 - 12, x0 + 76) if arah < 0 else (x0 - 4, x0 + 84)
        s.append(f'<path d="{atas}" fill="#ff6a4d" {GARIS}/>')
        s.append(f'<path d="M{lo},998 L{hi},998 Q{hi + 2},1013 {hi - 12},1013 L{lo + 10},1013 Q{lo - 2},1012 {lo},998 Z" fill="#fff" {GARIS}/>')
        s.append(f'<path d="M{x0 + 18},974 L{x0 + 52},974" stroke="#fff" stroke-width="5" stroke-linecap="round"/>')
    return "\n".join(s)


def tudung_turun():
    return (f'<path d="M318,470 C320,438 360,428 400,428 C440,428 480,438 482,470 C470,500 330,500 318,470 Z" fill="{JAKET}" {GARIS}/>'
            f'<path d="M346,466 C350,448 376,442 400,442 C424,442 450,448 454,466" fill="none" stroke="{LAPIS}" stroke-width="10" stroke-linecap="round"/>')


def leher():
    return (f'<path d="M372,412 L374,488 L426,488 L428,412 Z" fill="{KULIT}" {GARIS}/>'
            f'<path d="M376,438 Q400,452 424,438" fill="none" stroke="{KULIT_G}" stroke-width="8" stroke-linecap="round"/>')


def badan(tali=True):
    s = [
        # jaket terbuka
        f'<path d="M286,506 C300,486 346,476 372,476 L428,476 C454,476 500,486 514,506 L530,566 C536,646 532,712 522,780 L278,780 C268,712 264,646 270,566 Z" fill="{JAKET}" {GARIS}/>',
        # kaus putih di tengah + logo nyala oranye (lentera/pijar)
        f'<path d="M370,480 Q400,500 430,480 L446,780 L354,780 Z" fill="{KAOS}" {GARIS}/>',
        f'<path d="M400,548 C386,566 388,586 400,592 C412,586 414,566 400,548 Z" fill="{LAPIS}" stroke="#2a2140" stroke-width="4" stroke-linejoin="round"/>',
        f'<path d="M400,566 C394,574 395,583 400,586 C405,583 406,574 400,566 Z" fill="#ffcf5a"/>',
        # tepi resleting & kerah
        f'<path d="M370,482 L352,780 M430,482 L448,780" stroke="{JAKET_G}" stroke-width="10" stroke-linecap="round"/>',
        f'<path d="M368,478 L340,520 L360,512 M432,478 L460,520 L440,512" fill="none" stroke="#2a2140" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>',
        # kantong & lipatan
        f'<path d="M296,668 L338,662 L340,712 L298,718 Z M504,668 L462,662 L460,712 L502,718 Z" fill="{JAKET_G}" stroke="#2a2140" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M300,600 Q318,610 330,600 M470,600 Q482,610 500,600" fill="none" stroke="{JAKET_T}" stroke-width="6" stroke-linecap="round"/>',
        # ban pinggang
        f'<path d="M278,756 L352,756 L352,786 L276,786 Z M448,756 L522,756 L524,786 L448,786 Z" fill="{JAKET_G}" {GARIS}/>',
    ]
    if tali:
        s.append(f'<path d="M386,482 L382,532 M414,482 L418,532" stroke="{KAOS}" stroke-width="6" stroke-linecap="round"/>'
                 f'<circle cx="382" cy="536" r="5" fill="{LAPIS}" stroke="#2a2140" stroke-width="3"/><circle cx="418" cy="536" r="5" fill="{LAPIS}" stroke="#2a2140" stroke-width="3"/>')
    return "\n".join(s)


def lengan(sisi):
    # sisi = -1 (lengan-kanan, kiri gambar) / 1 (lengan-kiri, kanan gambar)
    px = 400 + sisi * 116
    rot = -6 * sisi
    x = lambda v: 400 + sisi * (v - 400)
    lengan_ = (f'<path d="M{x(256)},528 C{x(256)},504 {x(310)},496 {x(312)},526 L{x(306)},770 Q{x(280)},780 {x(254)},770 Z" fill="{JAKET}" {GARIS}/>'
               f'<path d="M{x(268)},600 Q{x(282)},608 {x(296)},600" fill="none" stroke="{JAKET_T}" stroke-width="6" stroke-linecap="round"/>'
               f'<path d="M{x(252)},758 L{x(308)},758 L{x(306)},786 L{x(254)},786 Z" fill="{JAKET_G}" {GARIS}/>'
               f'<path d="M{x(258)},790 C{x(254)},810 {x(262)},830 {x(282)},832 C{x(302)},830 {x(308)},808 {x(302)},790 Z" fill="{KULIT}" {GARIS}/>'
               f'<path d="M{x(300)},800 Q{x(312)},806 {x(306)},818" fill="none" stroke="#2a2140" stroke-width="5" stroke-linecap="round"/>')
    return f'<g transform="rotate({rot} {px} 508)">{lengan_}</g>'


WAJAH = (f'<path d="M286,272 C286,192 336,160 400,160 C464,160 514,192 514,272 C514,342 498,392 466,420 C446,438 424,446 400,446 '
         f'C376,446 354,438 334,420 C302,392 286,342 286,272 Z" fill="{KULIT}" {GARIS}/>')


def kepala():
    return (f'<ellipse cx="288" cy="306" rx="18" ry="28" fill="{KULIT}" {GARIS}/><ellipse cx="512" cy="306" rx="18" ry="28" fill="{KULIT}" {GARIS}/>'
            f'<path d="M286,300 Q280,306 288,316 M514,300 Q520,306 512,316" fill="none" stroke="{KULIT_G}" stroke-width="5" stroke-linecap="round"/>'
            + WAJAH +
            f'<path d="M398,328 L392,358 Q400,364 410,358" fill="none" stroke="{KULIT_G}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="M330,392 Q352,420 380,432" fill="none" stroke="{KULIT_G}" stroke-width="5" stroke-linecap="round" opacity=".6"/>')


def rambut():
    return (f'<path d="M276,304 C262,226 278,166 318,134 L300,94 L350,112 L358,60 L398,100 L428,40 L450,104 L508,74 L490,132 C528,160 546,214 528,304 '
            f'L514,262 L506,218 L484,246 L474,204 L446,236 L432,196 L404,234 L384,200 L362,240 L342,212 L320,250 L302,224 Z" fill="{NAVY}" {GARIS}/>'
            f'<path d="M318,176 Q350,140 400,130" fill="none" stroke="{NAVY_T}" stroke-width="12" stroke-linecap="round"/>'
            f'<path d="M430,70 L440,100 M470,96 L492,84" stroke="{NAVY_T}" stroke-width="7" stroke-linecap="round"/>')


def rambut_poni():
    return (f'<path d="M300,236 C318,192 360,176 400,176 C446,176 486,194 504,236 L488,222 L476,244 L458,214 L440,240 L420,208 L400,238 '
            f'L380,208 L362,242 L344,214 L330,244 L314,226 Z" fill="{NAVY}" {GARIS}/>')


def mata():
    # mata ramah: iris besar menyentuh kelopak atas (tanpa putih di atas iris), bentuk lebih bulat, dua kilau
    s = []
    for cx in (354, 446):
        bentuk = f'M{cx - 30},310 C{cx - 26},288 {cx + 26},286 {cx + 31},306 C{cx + 26},326 {cx - 24},330 {cx - 30},310 Z'
        s.append(f'<clipPath id="km{cx}"><path d="{bentuk}"/></clipPath>'
                 f'<path d="{bentuk}" fill="#fff"/>'
                 f'<g clip-path="url(#km{cx})"><circle cx="{cx + 1}" cy="304" r="17" fill="#7a4a24"/>'
                 f'<circle cx="{cx + 1}" cy="304" r="17" fill="none" stroke="#4e2c14" stroke-width="3"/>'
                 f'<circle cx="{cx + 1}" cy="305" r="8.5" fill="#1d1630"/>'
                 f'<circle cx="{cx + 7}" cy="298" r="5" fill="#fff"/><circle cx="{cx - 5}" cy="312" r="2.5" fill="#fff" opacity=".9"/></g>'
                 f'<path d="{bentuk}" fill="none" stroke="#2a2140" stroke-width="4"/>'
                 f'<path d="M{cx - 34},309 C{cx - 26},284 {cx + 26},282 {cx + 35},304" fill="none" stroke="#2a2140" stroke-width="8" stroke-linecap="round"/>'
)
    return "".join(s)


def alis():
    return (f'<path d="M320,276 Q350,256 386,266 L385,276 Q352,268 322,284 Z" fill="{NAVY}" stroke="{NAVY}" stroke-width="4" stroke-linejoin="round"/>'
            f'<path d="M480,276 Q450,256 414,266 L415,276 Q448,268 478,284 Z" fill="{NAVY}" stroke="{NAVY}" stroke-width="4" stroke-linejoin="round"/>')


def mulut():
    return '<path d="M378,388 Q402,404 424,384" fill="none" stroke="#2a2140" stroke-width="6" stroke-linecap="round"/>'


def tudung_naik():
    return (f'<path d="M258,330 C246,196 316,118 400,116 C484,118 554,196 542,330 C538,402 504,452 474,476 L326,476 C296,452 262,402 258,330 Z" fill="{JAKET}" {GARIS}/>'
            f'<path d="M280,250 Q300,170 360,140" fill="none" stroke="{JAKET_T}" stroke-width="10" stroke-linecap="round"/>')


def tepi_tudung():
    def busur(d):   # lingkar tepi tudung di sekitar wajah, terbuka di dagu
        return (f'M{330 - d},{434 + d * .2:.0f} C{290 - d},{402 + d * .2:.0f} {276 - d},350 {282 - d},300 C{288 - d},{206 - d} {340 - d * .3:.0f},{150 - d} 400,{150 - d} '
                f'C{460 + d * .3:.0f},{150 - d} {512 + d},{206 - d} {518 + d},300 C{524 + d},350 {510 + d},{402 + d * .2:.0f} {470 + d},{434 + d * .2:.0f}')
    return (f'<path d="{busur(0)}" fill="none" stroke="{LAPIS}" stroke-width="20" stroke-linecap="round"/>'
            f'<path d="{busur(12)}" fill="none" stroke="#2a2140" stroke-width="6" stroke-linecap="round"/>'
            f'<path d="{busur(-12)}" fill="none" stroke="#2a2140" stroke-width="5" stroke-linecap="round"/>')


def tulis(nama, lap):
    isi = "\n".join(lapisan(lid, s) for lid, s in lap)
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" '
           f'viewBox="0 0 800 1080" width="800" height="1080">\n<defs></defs>\n{isi}\n</svg>\n')
    (SUMBER / nama).write_text(svg, encoding="utf-8")
    print("→", nama)


BAY = '<ellipse cx="400" cy="1040" rx="170" ry="22" fill="#000" opacity=".12"/>'
tulis("raka.svg", [("bayangan", BAY), ("ekor", ekor()), ("kaki", kaki()), ("tudung-turun", tudung_turun()), ("leher", leher()),
                   ("badan-jaket", badan(False)), ("lengan-kanan", lengan(-1)), ("lengan-kiri", lengan(1)), ("kepala", kepala()),
                   ("rambut", rambut()), ("mata", mata()), ("alis", alis()), ("mulut", mulut())])
tulis("raka_tudung.svg", [("bayangan", BAY), ("ekor", ekor()), ("kaki", kaki()), ("leher", leher()), ("badan-jaket", badan(False)),
                          ("lengan-kanan", lengan(-1)), ("lengan-kiri", lengan(1)), ("tudung", tudung_naik()), ("kepala", kepala()),
                          ("rambut-poni", rambut_poni()), ("tepi-tudung", tepi_tudung()), ("mata", mata()), ("alis", alis()), ("mulut", mulut())])
