"""Pratinjau saja: Sekar, Bimo, Bu Ratna, Pak Darto digambar ulang dengan proporsi & gaya mata Raka remaja.
Tidak menyentuh sistem; hasil ke /tmp/rd/npc.svg."""
GARIS = 'stroke="#2a2140" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"'
G = "#2a2140"


def mata(cx, iris="#7a4a24", bulu=False, y=306):
    b = f'M{cx - 30},{y + 4} C{cx - 26},{y - 18} {cx + 26},{y - 20} {cx + 31},{y} C{cx + 26},{y + 20} {cx - 24},{y + 24} {cx - 30},{y + 4} Z'
    s = (f'<clipPath id="k{cx}{y}{iris[1:]}"><path d="{b}"/></clipPath><path d="{b}" fill="#fff"/>'
         f'<g clip-path="url(#k{cx}{y}{iris[1:]})"><circle cx="{cx + 1}" cy="{y - 2}" r="17" fill="{iris}"/>'
         f'<circle cx="{cx + 1}" cy="{y - 1}" r="8.5" fill="#1d1630"/><circle cx="{cx + 7}" cy="{y - 8}" r="5" fill="#fff"/>'
         f'<circle cx="{cx - 5}" cy="{y + 6}" r="2.5" fill="#fff" opacity=".9"/></g>'
         f'<path d="{b}" fill="none" stroke="{G}" stroke-width="4"/>'
         f'<path d="M{cx - 34},{y + 3} C{cx - 26},{y - 22} {cx + 26},{y - 24} {cx + 35},{y - 2}" fill="none" stroke="{G}" stroke-width="8" stroke-linecap="round"/>')
    if bulu:   # bulu mata kecil di sudut luar
        d = 1 if cx > 400 else -1
        s += f'<path d="M{cx + 33 * d},{y - 3} L{cx + 44 * d},{y - 10}" stroke="{G}" stroke-width="6" stroke-linecap="round"/>'
    return s


def alis(warna, tebal=1.0, y=270):
    t = 10 * tebal
    return (f'<path d="M320,{y + 6} Q350,{y - 14} 386,{y - 4} L385,{y - 4 + t} Q352,{y - 2 + t * .4} 322,{y + 6 + t * .8} Z" fill="{warna}" stroke="{warna}" stroke-width="4" stroke-linejoin="round"/>'
            f'<path d="M480,{y + 6} Q450,{y - 14} 414,{y - 4} L415,{y - 4 + t} Q448,{y - 2 + t * .4} 478,{y + 6 + t * .8} Z" fill="{warna}" stroke="{warna}" stroke-width="4" stroke-linejoin="round"/>')


def wajah(kulit, gelap, lebar=1.0, rahang=1.0, telinga=True):
    l, r = 400 - 114 * lebar, 400 + 114 * lebar
    j = 66 * rahang
    s = ''
    if telinga:
        s += f'<ellipse cx="{l + 2}" cy="306" rx="18" ry="28" fill="{kulit}" {GARIS}/><ellipse cx="{r - 2}" cy="306" rx="18" ry="28" fill="{kulit}" {GARIS}/>'
    s += (f'<path d="M{l},272 C{l},192 {400 - 64 * lebar},160 400,160 C{400 + 64 * lebar},160 {r},192 {r},272 C{r},342 {400 + j + 32},392 {400 + j},420 '
          f'C{400 + j * .7},438 {400 + 24},446 400,446 C{400 - 24},446 {400 - j * .7},438 {400 - j},420 C{400 - j - 32},392 {l},342 {l},272 Z" fill="{kulit}" {GARIS}/>'
          f'<path d="M398,328 L392,358 Q400,364 410,358" fill="none" stroke="{gelap}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>')
    return s


def tubuh(x0, x1, y0, y1, warna, d=GARIS):
    m = (x0 + x1) / 2
    return (f'<path d="M{x0 + 16},{y0 + 26} C{x0 + 30},{y0 + 6} {m - 54},{y0 - 4} {m - 28},{y0 - 4} L{m + 28},{y0 - 4} C{m + 54},{y0 - 4} {x1 - 30},{y0 + 6} {x1 - 16},{y0 + 26} '
            f'L{x1},{y0 + 86} C{x1 + 6},{y0 + 166} {x1 + 2},{y1 - 70} {x1 - 8},{y1} L{x0 + 8},{y1} C{x0 - 2},{y1 - 70} {x0 - 6},{y0 + 166} {x0},{y0 + 86} Z" fill="{warna}" {d}/>')


def lengan(px, sisi, warna, kulit, ujung=770, manset=None, rot=-6, pendek=None):
    """pendek = y akhir lengan baju (lengan pendek/digulung); di bawahnya lengan bawah berkulit sampai ujung."""
    x = lambda v: px + sisi * (v - 284)
    s = ''
    if pendek:
        s += f'<path d="M{x(260)},540 L{x(304)},540 L{x(300)},{ujung + 4} Q{x(280)},{ujung + 12} {x(262)},{ujung + 4} Z" fill="{kulit}" {GARIS}/>'
        akhir = pendek
    else:
        akhir = ujung
    s += (f'<path d="M{x(256)},528 C{x(256)},504 {x(310)},496 {x(312)},526 L{x(308)},{akhir} Q{x(280)},{akhir + 10} {x(254)},{akhir} Z" fill="{warna}" {GARIS}/>')
    if manset:
        s += f'<path d="M{x(252)},{akhir - 12} L{x(310)},{akhir - 12} L{x(308)},{akhir + 16} L{x(254)},{akhir + 16} Z" fill="{manset}" {GARIS}/>'
    s += (f'<path d="M{x(258)},{ujung + 20} C{x(254)},{ujung + 40} {x(262)},{ujung + 60} {x(282)},{ujung + 62} C{x(302)},{ujung + 60} {x(308)},{ujung + 38} {x(302)},{ujung + 20} Z" fill="{kulit}" {GARIS}/>')
    return f'<g transform="rotate({rot * sisi} {px} 508)">{s}</g>'


def kaki(warna, sepatu, sol="#fff", kaos_kaki=None, x0=336, x1=464, y0=760, celana=True):
    s = ''
    if celana:
        s += f'<path d="M{x0},{y0} L{x0 + 60},{y0} L{x0 + 56},978 L{x0 + 8},978 Z" fill="{warna}" {GARIS}/><path d="M{x1 - 60},{y0} L{x1},{y0} L{x1 - 8},978 L{x1 - 56},978 Z" fill="{warna}" {GARIS}/>'
    if kaos_kaki:
        s += f'<path d="M352,930 L384,930 L384,978 L352,978 Z M416,930 L448,930 L448,978 L416,978 Z" fill="{kaos_kaki}" {GARIS}/>'
    for cx in (362, 438):
        s += (f'<path d="M{cx - 40},1000 C{cx - 40},980 {cx - 24},966 {cx - 6},966 L{cx + 10},966 C{cx + 30},968 {cx + 42},984 {cx + 42},1000 Z" fill="{sepatu}" {GARIS}/>'
              f'<path d="M{cx - 46},998 L{cx + 48},998 Q{cx + 50},1013 {cx + 36},1013 L{cx - 34},1013 Q{cx - 48},1012 {cx - 46},998 Z" fill="{sol}" {GARIS}/>')
    return s


def mulut_senyum(y=388, lebar=1.0):
    return f'<path d="M{400 - 22 * lebar},{y} Q402,{y + 16} {400 + 24 * lebar},{y - 4}" fill="none" stroke="{G}" stroke-width="6" stroke-linecap="round"/>'


def skala(isi, k):
    isi = '<ellipse cx="400" cy="1040" rx="170" ry="22" fill="#000" opacity=".12"/>' + isi
    return f'<g transform="translate(400 1014) scale({k}) translate(-400 -1014)">{isi}</g>'


# ---------------- SEKAR: teman sekelas, cepol dua berpita, kacamata bulat, kardigan mint, rok, buku sketsa ----------------
def sekar():
    K, KG, R = "#fbc9a4", "#eaa883", "#3b2a2a"
    s = kaki("#2f3d63", "#7a4b2a", "#f3e9dc", kaos_kaki="#fff", celana=False)
    s += f'<path d="M322,740 L478,740 L500,880 L300,880 Z" fill="#3d4f7a" {GARIS}/>'                      # rok lipit
    s += '<path d="M352,744 L344,876 M400,744 L400,878 M448,744 L456,876" stroke="#2c3a5e" stroke-width="5" stroke-linecap="round"/>'
    s += f'<path d="M362,880 L362,936 M438,880 L438,936" stroke="{K}" stroke-width="44" stroke-linecap="round"/>'
    s += f'<path d="M340,880 L384,880 L384,936 L340,936 Z M416,880 L460,880 L460,936 L416,936 Z" fill="{K}" stroke="none"/>'
    s += f'<path d="M372,412 L374,488 L426,488 L428,412 Z" fill="{K}" {GARIS}/>'
    s += f'<path d="M262,300 C250,420 268,520 300,560 L500,560 C532,520 550,420 538,300 Z" fill="{R}" {GARIS}/>'   # rambut belakang
    s += tubuh(292, 508, 482, 760, "#8fd3b6")
    s += f'<path d="M372,480 Q400,500 428,480 L436,740 L364,740 Z" fill="#fffaf0" {GARIS}/>'
    s += f'<path d="M390,486 L400,506 L410,486" fill="#e86a8a" {GARIS}/>'
    s += f'<circle cx="352" cy="560" r="6" fill="#fff" {GARIS}/><circle cx="352" cy="620" r="6" fill="#fff" {GARIS}/>'
    s += lengan(290, 1, "#8fd3b6", K, manset="#7cc2a5")
    s += f'<g transform="rotate(8 520 640)"><rect x="470" y="560" width="96" height="124" rx="8" fill="#ffcf5a" {GARIS}/><path d="M484,590 L552,590 M484,612 L540,612" stroke="#c99a2a" stroke-width="5" stroke-linecap="round"/></g>'
    s += lengan(510, -1, "#8fd3b6", K, manset="#7cc2a5", rot=10)
    # kepala
    s += f'<circle cx="300" cy="150" r="52" fill="{R}" {GARIS}/><circle cx="500" cy="150" r="52" fill="{R}" {GARIS}/>'
    s += f'<path d="M322,108 l-28,-22 l8,34 Z M478,108 l28,-22 l-8,34 Z" fill="#f07a9a" {GARIS}/>'
    s += wajah(K, KG, lebar=0.96, rahang=0.85)
    s += (f'<path d="M282,300 C268,214 320,164 400,164 C480,164 532,214 518,300 L506,250 C470,236 430,216 404,196 C392,222 340,244 300,252 Z" fill="{R}" {GARIS}/>'
          f'<path d="M330,190 Q360,172 396,170" fill="none" stroke="#5a4040" stroke-width="10" stroke-linecap="round"/>')
    s += mata(354, "#5a3a22", bulu=True) + mata(446, "#5a3a22", bulu=True) + alis(R, 0.7)
    s += f'<circle cx="354" cy="306" r="36" fill="none" stroke="#2bb39a" stroke-width="6"/><circle cx="446" cy="306" r="36" fill="none" stroke="#2bb39a" stroke-width="6"/><path d="M390,302 Q400,294 410,302" fill="none" stroke="#2bb39a" stroke-width="6"/>'
    s += f'<ellipse cx="322" cy="356" rx="20" ry="9" fill="#ff9f9f" opacity=".45"/><ellipse cx="478" cy="356" rx="20" ry="9" fill="#ff9f9f" opacity=".45"/>'
    s += f'<path d="M382,388 Q402,402 420,386" fill="#fff" {GARIS}/>'
    return skala(s, 0.95)


# ---------------- BIMO: sahabat gempal, topi terbalik merah, kaus garis merah, gigi renggang ----------------
def bimo():
    K, KG = "#d9a07a", "#b97f5c"
    s = kaki("#4a6fa5", "#2f6fd8", x0=326, x1=474, y0=772)
    s += f'<path d="M374,410 L372,486 L428,486 L426,410 Z" fill="{K}" {GARIS}/>'
    s += (f'<clipPath id="kaus-b"><path d="M268,510 C290,484 340,476 400,476 C460,476 510,484 532,510 L556,620 C566,700 552,760 536,786 L264,786 C248,760 234,700 244,620 Z"/></clipPath>'
          f'<path d="M268,510 C290,484 340,476 400,476 C460,476 510,484 532,510 L556,620 C566,700 552,760 536,786 L264,786 C248,760 234,700 244,620 Z" fill="#fff6ec"/>'
          f'<g clip-path="url(#kaus-b)">' + "".join(f'<rect x="220" y="{y}" width="360" height="26" fill="#e53935"/>' for y in range(500, 790, 54)) + '</g>'
          f'<path d="M268,510 C290,484 340,476 400,476 C460,476 510,484 532,510 L556,620 C566,700 552,760 536,786 L264,786 C248,760 234,700 244,620 Z" fill="none" {GARIS}/>'
          f'<path d="M370,480 Q400,500 430,480" fill="none" {GARIS}/>')
    s += lengan(262, 1, "#fff6ec", K, ujung=760, manset="#e53935", rot=-10, pendek=610) + lengan(538, -1, "#fff6ec", K, ujung=760, manset="#e53935", rot=-10, pendek=610)
    s += wajah(K, KG, lebar=1.08, rahang=1.25)
    s += f'<path d="M284,282 C276,200 330,150 400,150 C470,150 524,200 516,282 L500,236 L470,256 L440,226 L410,252 L380,224 L350,252 L320,228 L300,258 Z" fill="#1d1b2e" {GARIS}/>'
    s += (f'<path d="M290,226 C296,150 352,118 404,118 C456,118 506,150 512,226 C470,206 336,206 290,226 Z" fill="#e53935" {GARIS}/>'
          f'<circle cx="404" cy="120" r="9" fill="#c62828" {GARIS}/><path d="M360,214 L360,200 Q400,192 440,200 L440,214" fill="none" stroke="#c62828" stroke-width="6"/>')
    s += mata(354, "#4a2c18") + mata(446, "#4a2c18") + alis("#1d1b2e", 1.2)
    s += f'<ellipse cx="312" cy="362" rx="24" ry="11" fill="#e88a7a" opacity=".45"/><ellipse cx="488" cy="362" rx="24" ry="11" fill="#e88a7a" opacity=".45"/>'
    s += (f'<path d="M360,380 Q400,428 442,380 Z" fill="#5a1d2a" {GARIS}/>'
          f'<path d="M372,384 L396,384 L396,398 L372,396 Z M404,384 L430,384 L428,396 L404,398 Z" fill="#fff"/>')
    return skala(s, 1.0)


# ---------------- BU RATNA: wali kelas, hijab merah muda, kacamata setengah bingkai, bawa buku ----------------
def ratna():
    K, KG = "#f2c09c", "#d99f7a"
    s = f'<path d="M318,740 L482,740 L500,986 L300,986 Z" fill="#4a4e7a" {GARIS}/>'          # rok panjang
    s += '<path d="M372,744 L364,984 M430,744 L438,984" stroke="#3c3f66" stroke-width="5" stroke-linecap="round"/>'
    for cx in (362, 438):
        s += f'<path d="M{cx - 36},1002 C{cx - 36},984 {cx - 20},976 {cx},976 C{cx + 20},976 {cx + 38},986 {cx + 38},1002 Z" fill="#6b3a2a" {GARIS}/>'
    s += tubuh(290, 510, 486, 760, "#b85a72")
    s += f'<path d="M376,500 L424,500 L432,756 L368,756 Z" fill="#f6e9e2" {GARIS}/>'
    s += f'<path d="M290,500 C300,560 330,600 400,606 C470,600 500,560 510,500 C480,470 320,470 290,500 Z" fill="#f4a7b9" {GARIS}/>'   # hijab jatuh di bahu
    s += lengan(290, 1, "#b85a72", K, manset="#9e4a60")
    s += f'<g transform="rotate(-8 330 650)"><rect x="300" y="580" width="110" height="140" rx="8" fill="#2f6f8f" {GARIS}/><rect x="300" y="580" width="18" height="140" fill="#24586f"/></g>'
    s += lengan(510, -1, "#b85a72", K, manset="#9e4a60", rot=14)
    s += (f'<path d="M270,300 C262,190 324,128 400,128 C476,128 538,190 530,300 C528,380 504,440 470,470 L330,470 C296,440 272,380 270,300 Z" fill="#f4a7b9" {GARIS}/>'
          f'<path d="M300,240 Q320,170 380,148" fill="none" stroke="#f9c6d2" stroke-width="12" stroke-linecap="round"/>')
    s += wajah(K, KG, lebar=0.92, rahang=0.95, telinga=False)
    s += f'<path d="M292,252 C300,196 344,170 400,170 C456,170 500,196 508,252" fill="none" stroke="#e48aa0" stroke-width="16" stroke-linecap="round"/>'
    s += mata(354, "#4a2c18", bulu=True) + mata(446, "#4a2c18", bulu=True) + alis("#4a3030", 0.6, y=266)
    s += f'<path d="M318,314 Q354,336 390,314 M410,314 Q446,336 482,314" fill="none" stroke="#8a6a4a" stroke-width="6" stroke-linecap="round"/><path d="M390,312 L410,312" stroke="#8a6a4a" stroke-width="5"/>'
    s += f'<path d="M380,390 Q400,402 420,390" fill="none" stroke="#c0485f" stroke-width="7" stroke-linecap="round"/>'
    return skala(s, 1.04)


# ---------------- PAK DARTO: penjual cilok, peci hitam, kumis tebal, rompi cokelat, handuk di bahu ----------------
def darto():
    K, KG = "#d99a6c", "#b87a50"
    s = kaki("#3b3b44", "#4a3a30", sol="#2a2a30")
    s += f'<path d="M374,410 L372,486 L428,486 L426,410 Z" fill="{K}" {GARIS}/>'
    s += (f'<path d="M276,506 C292,484 340,476 400,476 C460,476 508,484 524,506 L546,600 C556,690 540,750 528,780 L272,780 C260,750 244,690 254,600 Z" fill="#f3ead8" {GARIS}/>'
          f'<path d="M276,506 C292,484 340,476 372,476 L360,780 L272,780 C260,750 244,690 254,600 Z" fill="#8a5a36" {GARIS}/>'
          f'<path d="M524,506 C508,484 460,476 428,476 L440,780 L528,780 C540,750 556,690 546,600 Z" fill="#8a5a36" {GARIS}/>'
          f'<path d="M290,640 L340,636 L340,668 L292,672 Z M510,640 L460,636 L460,668 L508,672 Z" fill="#6e4528" stroke="{G}" stroke-width="5"/>')
    s += lengan(272, 1, "#f3ead8", K, ujung=770, manset="#e2d6bd", pendek=680) + lengan(528, -1, "#f3ead8", K, ujung=770, manset="#e2d6bd", pendek=680)
    s += (f'<path d="M434,484 C468,476 500,484 514,500 L508,650 L478,650 L482,514 C468,506 450,504 436,506 Z" fill="#fff" {GARIS}/>'
          f'<path d="M480,614 L508,614 M480,630 L508,630" stroke="#4a8fd8" stroke-width="5"/>')
    s += wajah(K, KG, lebar=1.06, rahang=1.3)
    s += f'<path d="M286,300 C280,250 290,214 310,200 L310,270 Z M514,300 C520,250 510,214 490,200 L490,270 Z" fill="#7d7d84" {GARIS}/>'
    s += (f'<path d="M300,226 L304,150 C360,138 440,138 496,150 L500,226 C440,214 360,214 300,226 Z" fill="#1b1b22" {GARIS}/>'
          f'<path d="M320,160 Q400,148 480,160" fill="none" stroke="#3a3a48" stroke-width="8" stroke-linecap="round"/>')
    s += mata(354, "#3a2412", y=310) + mata(446, "#3a2412", y=310) + alis("#3a3a40", 1.3, y=274)
    s += f'<path d="M322,340 Q330,352 340,346 M478,340 Q470,352 460,346" fill="none" stroke="{KG}" stroke-width="5" stroke-linecap="round"/>'
    s += f'<path d="M340,384 C352,364 380,362 400,374 C420,362 448,364 460,384 C440,382 420,386 400,382 C380,386 360,382 340,384 Z" fill="#1b1b22" {GARIS}/>'
    s += f'<path d="M376,404 Q400,418 424,404" fill="none" stroke="{G}" stroke-width="6" stroke-linecap="round"/>'
    return skala(s, 1.05)


raka = open("/tmp/rd/aset2d_sumber/raka.svg").read()
raka = raka[raka.index(">", raka.index("<svg")) + 1:raka.rindex("</svg>")]
tokoh = [("Raka", raka), ("Sekar", sekar()), ("Bimo", bimo()), ("Bu Ratna", ratna()), ("Pak Darto", darto())]
isi = "".join(f'<g transform="translate({i * 640 - 80} 0)">{t}<text x="400" y="1072" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="40" fill="#2a2140">{n}</text></g>'
              for i, (n, t) in enumerate(tokoh))
open("/tmp/rd/npc.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" viewBox="0 0 3240 1090" width="3240" height="1090"><rect width="3240" height="1090" fill="#fff"/>{isi}</svg>')
print("ok")
