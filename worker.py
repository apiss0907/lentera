"""
LENTERA — worker laptop (Studio Suara + Studio Video)
--------------------------------------------------------
Mengambil tugas SUARA/VIDEO dari Apps Script, lalu:
  SUARA -> voice over gratis (edge-tts) + subtitle .srt
  VIDEO -> video 9:16 (1080x1920): background + voice over + subtitle besar (ffmpeg)
Hasilnya diupload balik ke Google Drive lewat Apps Script dan muncul di dashboard.

Persiapan (sekali):
  pip install edge-tts
  install ffmpeg (Windows: winget install ffmpeg | Mac: brew install ffmpeg)

Jalankan:
  python worker.py            -> nyala terus, cek tugas tiap 30 detik
  python worker.py --sekali   -> cek sekali lalu berhenti
  python worker.py --suara    -> lihat daftar suara ElevenLabs di akunmu
  python worker.py --branding -> bikin ulang intro & outro channel (outro disuarakan Pijar lewat ElevenLabs)
"""

import base64
import shutil
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

# ====== PENGATURAN (boleh juga lewat environment variable) ======
# URL & token disimpan di config_lokal.json (TIDAK ikut ke GitHub, lihat .gitignore):
#   {"url": "https://script.google.com/macros/s/.../exec", "token": "..."}
def _config_lokal():
    try:
        return json.loads((Path(__file__).parent / "config_lokal.json").read_text(encoding="utf-8"))
    except Exception:
        return {}


_CFG = _config_lokal()
WEBAPP_URL = os.environ.get("KANTOR_URL") or _CFG.get("url") or "TEMPEL_URL_WEB_APP_DI_SINI"
TOKEN = os.environ.get("KANTOR_TOKEN") or _CFG.get("token") or "TEMPEL_DASH_TOKEN_DI_SINI"
SUARA = os.environ.get("KANTOR_SUARA", "id-ID-ArdiNeural")      # atau id-ID-GadisNeural
KECEPATAN = os.environ.get("KANTOR_KECEPATAN", "+8%")           # tempo bicara
# Hasil disimpan di Google Drive for Desktop (mode Stream) kalau ada, supaya laptop tidak penuh.
LOKAL_HASIL = Path(__file__).parent / "hasil"
DRIVE_HASIL = Path(os.environ.get("KANTOR_DRIVE", r"G:\My Drive")) / "Lentera" / "hasil"
HASIL = Path(os.environ["KANTOR_HASIL"]) if os.environ.get("KANTOR_HASIL") else \
    (DRIVE_HASIL if DRIVE_HASIL.parent.parent.exists() else LOKAL_HASIL)
ASET = Path(__file__).parent / "aset"   # taruh bg.mp4 atau bg.jpg di sini (opsional)
JEDA = 30                                # detik antar pengecekan
MAKS_UPLOAD_MB = 35                      # file lebih besar cukup disimpan lokal
WARNA_BG = "0x111827"

# --- Gaya subtitle ---
SUB_FONT = "Arial"          # harus terpasang di Windows
SUB_UKURAN = 15             # makin besar makin besar hurufnya
SUB_WARNA = "&H00FFFFFF"    # format &H00BBGGRR (putih). Kuning: &H0000FFFF
SUB_GARIS = 1.5             # tebal garis tepi huruf (0 = tanpa garis)
SUB_POSISI = 2              # 2 = bawah-tengah, 5 = tengah layar, 8 = atas-tengah
SUB_JARAK = 70              # jarak dari tepi bawah/atas
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")  # untuk rute laptop:<model>

# --- Animasi 3D (folder "animasi" di sebelah worker.py, butuh Node.js) ---
ANIMASI_DIR = Path(__file__).parent / "animasi"
ANIMASI_AKTIF = os.environ.get("KANTOR_ANIMASI", "1") != "0"   # 0 = matikan, pakai background biasa
ANIMASI_GL = os.environ.get("KANTOR_GL", "")                   # kosong = bawaan Remotion (Windows: angle)
ANIMASI_BROWSER = os.environ.get("KANTOR_BROWSER", "")         # kosong = Chrome bawaan Remotion (diunduh otomatis)
# Claude Code (CLI) untuk membuat aset 3D baru yang diajukan Studio Animasi. Kosong = cari "claude" di PATH.
CLAUDE_CODE = os.environ.get("KANTOR_CLAUDE", "") or shutil.which("claude") or ""
CLAUDE_MODEL = os.environ.get("KANTOR_CLAUDE_MODEL", "")      # kosong = model bawaan Claude Code
CLAUDE_BATAS_MENIT = 120  # aset dibuat semaksimal mungkin: banyak putaran cek, tidak dibatasi ketat
FPS_ANIMASI = 30

# --- ElevenLabs (opsional). Simpan API key di file "kunci_elevenlabs.txt" di folder ini. ---
# Paket gratis: ±10 menit/bulan, NON-KOMERSIAL + wajib atribusi. Kalau gagal → otomatis pakai edge-tts.
ELEVEN_VOICE = os.environ.get("ELEVEN_VOICE", "8pz0vhfxBUQIjp8YYLFO")  # ID suara pilihanmu; kosong = suara pertama di akun
# Suara per tokoh (ElevenLabs voice ID). Narasi tanpa label = suara Raka (ELEVEN_VOICE).
# Bisa ditambah lewat file suara_tokoh.json di folder ini, contoh: {"pijar": "ID_SUARA", "bimo": "ID_SUARA"}
SUARA_TOKOH = {"darto": "z3kTTwYbQrmL7ckdGcJi", "bimo": "tqu2FgJzLu4PdJziSqSq", "pijar": "19zQpXlAQKHlcmXgXfLr"}
NAMA_TOKOH = {"narator": "raka", "raka": "raka", "pijar": "pijar", "bimo": "bimo", "sekar": "sekar", "oyen": "oyen",
              "pak darto": "darto", "darto": "darto", "bu ratna": "ratna", "ratna": "ratna"}
JEDA_DIALOG = 0.25   # detik hening antar pembicara
ELEVEN_MODEL = os.environ.get("ELEVEN_MODEL", "eleven_v4")   # v4/v3 paham tag emosi; otomatis turun ke multilingual v2
ELEVEN_SPEED = float(os.environ.get("ELEVEN_SPEED", "1.0"))        # 0.7 (pelan) – 1.2 (cepat)
ELEVEN_STABILITY = float(os.environ.get("ELEVEN_STABILITY", "0.4"))  # rendah = lebih ekspresif
# ===============================================================


def api(action, **data):
    body = json.dumps({"action": action, "token": TOKEN, **data}).encode()
    req = urllib.request.Request(WEBAPP_URL, data=body, headers={"Content-Type": "text/plain;charset=utf-8"})
    with urllib.request.urlopen(req, timeout=300) as r:
        j = json.loads(r.read().decode())
    if not j.get("ok"):
        raise RuntimeError(j.get("error", "gagal"))
    return j


# ---------------- naskah ----------------

def ambil_naskah(job, arahan=False):
    """Blok '=== NASKAH VO ===' terakhir dari hasil divisi sebelumnya.
    arahan=True: tag emosi [..] dan penekanan *kata* dipertahankan (untuk mesin suara)."""
    pola = re.compile(r"=+\s*NASKAH VO\s*=+\s*(.*?)\s*=+\s*SELESAI\s*=+", re.S | re.I)
    for k in reversed(job.get("konteks", [])):
        temu = pola.findall(k.get("output", ""))
        if temu:
            return bersihkan_arahan(temu[-1]) if arahan else bersihkan(temu[-1])
    return None


def bersihkan_arahan(t):
    t = re.sub(r"[_#`>|]", "", t)
    t = re.sub(r"\([^)]*\)", "", t)
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" +([.,!?;:])", r"\1", t)
    return re.sub(r"\n{2,}", "\n", t).strip()


def kata_ditekan(teks):
    """Kata/frasa yang diapit *bintang* di naskah (untuk sorotan subtitle)."""
    t = re.sub(r"\*\*([^*\n]+?)\*\*", r"*\1*", teks or "")
    t = re.sub(r"\[[^\]\n]*\]", " ", t)
    return [re.sub(r"[^\w\s%.,-]", "", k).strip() for k in re.findall(r"\*([^*\n]{1,40}?)\*", t)]


# ---------------- pengucapan: angka → kata, tag emosi, penekanan ----------------

_SATUAN = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"]


def terbilang(n):
    n = int(n)
    if n < 12:
        return _SATUAN[n]
    if n < 20:
        return _SATUAN[n - 10] + " belas"
    if n < 100:
        return (_SATUAN[n // 10] + " puluh" + (" " + _SATUAN[n % 10] if n % 10 else ""))
    if n < 200:
        return "seratus" + (" " + terbilang(n - 100) if n > 100 else "")
    if n < 1000:
        return _SATUAN[n // 100] + " ratus" + (" " + terbilang(n % 100) if n % 100 else "")
    if n < 2000:
        return "seribu" + (" " + terbilang(n - 1000) if n > 1000 else "")
    for besar, nama in ((10 ** 12, "triliun"), (10 ** 9, "miliar"), (10 ** 6, "juta"), (1000, "ribu")):
        if n >= besar:
            return terbilang(n // besar) + " " + nama + (" " + terbilang(n % besar) if n % besar else "")
    return str(n)


def _baca_bilangan(t):
    """'1.500.000' / '3,5' / '2.5' / '1911' → kata."""
    if re.fullmatch(r"\d{1,3}(\.\d{3})+", t):          # titik ribuan gaya Indonesia
        return terbilang(t.replace(".", ""))
    m = re.fullmatch(r"(\d+)[.,](\d+)", t)
    if m:                                                # desimal: koma (atau titik gaya Inggris)
        dep = m.group(2)
        return terbilang(m.group(1)) + " koma " + (terbilang(dep) if not dep.startswith("0") else " ".join(_SATUAN[int(c)] for c in dep))
    t = t.replace(",", "").replace(".", "")
    if len(t) > 15:
        return " ".join(_SATUAN[int(c)] for c in t)
    return terbilang(t)


SATUAN_UKUR = {"km": "kilometer", "m": "meter", "cm": "sentimeter", "mm": "milimeter", "kg": "kilogram", "g": "gram",
               "mg": "miligram", "l": "liter", "ml": "mililiter", "km/jam": "kilometer per jam", "°c": "derajat Celsius",
               "°": "derajat", "mph": "mil per jam", "ha": "hektare", "m²": "meter persegi", "km²": "kilometer persegi"}
_BIL = r"\d+(?:[.,]\d+)*"


def ucapkan_angka(inti):
    """Ubah semua angka di satu token jadi kata yang diucapkan (teks lain dibiarkan)."""
    if not re.search(r"\d", inti):
        return inti
    x = inti
    x = re.sub(r"(?i)\bke-1\b", "pertama", x)
    x = re.sub(r"(?i)\bke-(\d+)", lambda m: "ke" + terbilang(m.group(1)), x)
    x = re.sub(r"(?i)\bRp\.?\s?(" + _BIL + ")", lambda m: _baca_bilangan(m.group(1)) + " rupiah", x)
    x = re.sub(r"\$\s?(" + _BIL + ")", lambda m: _baca_bilangan(m.group(1)) + " dolar", x)
    x = re.sub(r"(" + _BIL + r")\s?%", lambda m: _baca_bilangan(m.group(1)) + " persen", x)
    x = re.sub(r"(\d)\s?[-–—]\s?(\d)", r"\1 sampai \2", x)
    x = re.sub(r"(" + _BIL + r")\s?[xX×]\b", lambda m: _baca_bilangan(m.group(1)) + " kali", x)
    x = re.sub(r"(" + _BIL + r")(km/jam|km²|m²|°[cC]|km|cm|mm|kg|mg|ml|°)(?![a-zA-Z])",
               lambda m: _baca_bilangan(m.group(1)) + " " + SATUAN_UKUR[m.group(2).lower()], x)
    x = re.sub(_BIL, lambda m: _baca_bilangan(m.group(0)), x)
    return re.sub(r"\s+", " ", x).strip()


TAG_EMOSI = {"penasaran": "curious", "semangat": "excited", "kaget": "surprised", "terkejut": "surprised", "misterius": "mysterious",
             "tegang": "nervous", "serius": "serious", "sedih": "sad", "lega": "relieved", "heran": "puzzled", "bangga": "proud",
             "berbisik": "whispers", "bisik": "whispers", "tertawa": "laughs", "ketawa": "laughs", "menghela napas": "sighs",
             "menghela nafas": "sighs", "dramatis": "dramatic", "ceria": "cheerful", "marah": "angry", "takut": "scared",
             "kagum": "amazed", "jahil": "mischievously", "teriak": "shouts", "berteriak": "shouts", "terkesiap": "gasps"}
MODEL_TAG = ("eleven_v3", "eleven_v4", "eleven_v4_turbo")


def siapkan_ucapan(teks, pakai_tag=True):
    """Naskah berarahan → (teks untuk mesin suara, teks bersih untuk subtitle, [(token subtitle, jumlah kata ucapan)]).
    Angka diucapkan sebagai kata, *penekanan* jadi HURUF BESAR, [emosi] jadi tag v3/v4 (atau dibuang)."""
    tag = []

    def ganti_tag(m):
        isi = m.group(1).strip().lower()
        en = TAG_EMOSI.get(isi) or (isi if re.fullmatch(r"[a-z]+", isi) and isi not in ("jeda",) else None)
        if isi == "jeda":
            return " ... "
        if not en:
            return " "
        tag.append(en)
        return f" \x02{len(tag) - 1}\x02 "
    t = re.sub(r"\*\*([^*\n]+?)\*\*", r"*\1*", teks)            # **tebal** markdown → *penekanan*
    t = re.sub(r"\[([^\]\n]{1,30})\]", ganti_tag, t)
    # penekanan hanya frasa pendek dalam satu kalimat; tidak boleh menyeberang tag/baris (bintang yatim dibuang)
    t = re.sub(r"\*([^*\n\x02]{1,40}?)\*", lambda m: " ".join("\x01" + w for w in m.group(1).split()), t)
    t = t.replace("*", "")
    ucap, bersih, peta = [], [], []
    angka_sebelum = False
    for tok in t.split():
        m = re.fullmatch(r"\x01?\x02(\d+)\x02", tok)
        if m:
            if pakai_tag:
                ucap.append(f"[{tag[int(m.group(1))]}]")
            continue
        tekan = tok.startswith("\x01")
        tok = tok.replace("\x01", "")
        if not tok:
            continue
        depan = re.match(r"^[\"'“‘(]*", tok).group(0)
        belakang = re.search(r"[\"'”’).,!?;:…]*$", tok).group(0)
        inti = tok[len(depan):len(tok) - len(belakang)] if belakang else tok[len(depan):]
        if not inti and bersih:          # token tanda baca saja ("...", "—"): tempel ke kata sebelumnya
            ucap[-1] += tok
            bersih[-1] += tok
            peta[-1] = (bersih[-1], peta[-1][1])
            continue
        if angka_sebelum and inti.lower() in SATUAN_UKUR:      # "2,5 kg" → "dua koma lima kilogram"
            u = SATUAN_UKUR[inti.lower()]
        elif re.fullmatch(r"[-−]\d.*", inti):
            u = "minus " + ucapkan_angka(inti[1:])
        else:
            u = ucapkan_angka(inti) if inti else ""
        angka_sebelum = bool(re.search(r"\d$", inti))
        if tekan and pakai_tag:
            u = u.upper()
        u = (depan + u + belakang).strip()
        if not u:
            continue
        ucap.append(u)
        bersih.append(tok)
        peta.append((tok, len(u.split())))
    return " ".join(ucap), " ".join(bersih), peta


def petakan_kata(kejadian, peta):
    """Waktu per kata ucapan → waktu per token subtitle (angka kembali jadi digit). Tag [..] dari mesin suara dibuang."""
    kata = [k for k in kejadian if not re.fullmatch(r"\[[^\]]*\]?|[^\[]*\]", k[2])]
    if sum(n for _, n in peta) != len(kata):
        # jumlah tidak cocok (normalisasi mesin suara): bagi rata berdasar jumlah kata ucapan
        if not kata:
            return []
        a0, b0 = kata[0][0], kata[-1][1]
        tot = sum(n for _, n in peta) or 1
        out, t = [], a0
        for tok, n in peta:
            d = (b0 - a0) * n / tot
            out.append((t, t + d, tok))
            t += d
        return out
    out, i = [], 0
    for tok, n in peta:
        grup = kata[i:i + n]
        out.append((grup[0][0], grup[-1][1], tok))
        i += n
    return out


def bersihkan(t):
    t = re.sub(r"[*_#`>|]", "", t)          # sisa markdown
    t = re.sub(r"\[[^\]]*\]|\([^)]*\)", "", t)  # arahan dalam kurung
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" +([.,!?;:])", r"\1", t)     # spasi sisa sebelum tanda baca
    return re.sub(r"\n{2,}", "\n", t).strip()


# ---------------- voice over ----------------

POLA_LABEL = re.compile(r"^\s*(" + "|".join(sorted(map(re.escape, NAMA_TOKOH), key=len, reverse=True)) + r")\s*:\s*", re.I)


def suara_tokoh():
    d = {"raka": ELEVEN_VOICE, **SUARA_TOKOH}
    f = Path(__file__).parent / "suara_tokoh.json"
    if f.exists():
        try:
            d.update({k.lower(): v for k, v in json.loads(f.read_text(encoding="utf-8")).items() if v})
        except Exception as e:
            print(f"  ! suara_tokoh.json tidak terbaca: {e}")
    return d


def pecah_pembicara(teks):
    """Naskah → [(tokoh, teks)]. Baris 'Pak Darto: ...' milik Pak Darto; baris tanpa label = narasi Raka."""
    bagian = []
    for baris in teks.splitlines():
        baris = baris.strip()
        if not baris:
            continue
        # tag emosi yang ditulis sebelum label ("[kaget] Bimo: ...") dipindah ke belakang label
        tm = re.match(r"^((?:\[[^\]]*\]\s*)+)(.*)$", baris)
        if tm and POLA_LABEL.match(tm.group(2)):
            lm = POLA_LABEL.match(tm.group(2))
            baris = tm.group(2)[:lm.end()] + tm.group(1).strip() + " " + tm.group(2)[lm.end():]
        m = POLA_LABEL.match(baris)
        spk = NAMA_TOKOH[m.group(1).lower()] if m else "raka"
        # baris tanpa label yang MEMANGGIL Raka ("…, Raka!", "Bukan, Ka!") jelas bukan ucapan Raka → biasanya Pijar
        if not m and re.search(r"(^|[,;]\s*)\*?(Raka|Ka)\*?\s*[!?.,]", re.sub(r"\[[^\]]*\]", "", baris)):
            spk = "pijar"
        isi = baris[m.end():].strip() if m else baris
        if not isi:
            continue
        if bagian and bagian[-1][0] == spk:
            bagian[-1] = (spk, bagian[-1][1] + " " + isi)
        else:
            bagian.append((spk, isi))
    return bagian


def hapus_label(teks):
    return " ".join(isi for _, isi in pecah_pembicara(teks)) if teks else teks


def kunci_eleven():
    if os.environ.get("ELEVEN_API_KEY"):
        return os.environ["ELEVEN_API_KEY"].strip()
    # Windows sering menyembunyikan ekstensi, jadi terima juga "kunci_elevenlabs.txt.txt"
    for nama in ("kunci_elevenlabs.txt", "kunci_elevenlabs.txt.txt", "kunci_elevenlabs"):
        f = Path(__file__).parent / nama
        if f.exists():
            return f.read_text(encoding="utf-8-sig").strip()
    return ""


def eleven_req(path, body=None, key=""):
    req = urllib.request.Request(
        "https://api.elevenlabs.io" + path,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"xi-api-key": key, "Content-Type": "application/json"},
        method="POST" if body is not None else "GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"ElevenLabs {e.code}: {e.read().decode(errors='ignore')[:200]}")


def daftar_suara_eleven():
    """Cetak suara yang tersedia di akun ElevenLabs: python worker.py --suara"""
    data = eleven_req("/v1/voices", key=kunci_eleven())
    print("Kolom terakhir: BISA = boleh lewat API di paket gratis; WEB SAJA = suara Voice Library (butuh paket berbayar).\n")
    for v in sorted(data.get("voices", []), key=lambda v: v.get("category") != "premade"):
        lab = v.get("labels") or {}
        bisa = "BISA" if v.get("category") == "premade" else "WEB SAJA"
        print(f"{v['voice_id']}  {v.get('name','')[:28]:28}  {lab.get('gender',''):7} {lab.get('accent',''):12} {bisa}")


def buat_vo(teks, folder):
    """Pakai ElevenLabs kalau ada kuncinya; kalau gagal, otomatis edge-tts. Kembalikan (mp3, srt, mesin)."""
    bagian = pecah_pembicara(teks)
    if kunci_eleven():
        try:
            if any(spk != "raka" for spk, _ in bagian):
                mp3, srt = buat_vo_dialog(bagian, folder)
                tokoh = sorted({spk for spk, _ in bagian})
                return mp3, srt, f"ElevenLabs ({getattr(buat_vo_dialog, 'model', ELEVEN_MODEL)}), dialog: {', '.join(tokoh)}"
            mp3, srt, model = buat_vo_eleven(hapus_label(teks), folder)
            return mp3, srt, f"ElevenLabs ({model})"
        except Exception as e:
            print(f"  ! ElevenLabs gagal, pakai edge-tts: {e}")
            mp3, srt = buat_vo_edge(polos(hapus_label(teks)), folder)
            return mp3, srt, f"edge-tts {SUARA} (ElevenLabs gagal: {str(e)[:120]})"
    mp3, srt = buat_vo_edge(polos(hapus_label(teks)), folder)
    return mp3, srt, f"edge-tts {SUARA}"


def polos(teks):
    """Buang arahan suara ([emosi], *penekanan*) untuk mesin yang tidak memahaminya."""
    return siapkan_ucapan(teks, pakai_tag=False)[1]


def buat_vo_dialog(bagian, folder):
    """Tiap pembicara dibacakan suaranya sendiri, lalu disambung. Timing kata diberi label pembicara (untuk lip sync)."""
    folder.mkdir(parents=True, exist_ok=True)
    peta = suara_tokoh()
    potong, kejadian, spk_kata, t = [], [], [], 0.0
    for n, (spk, isi) in enumerate(bagian):
        voice = peta.get(spk) or peta["raka"]
        audio, kej, isi, model = tts_berarahan(isi, voice)
        bagian[n] = (spk, isi)
        f = folder / f"vo_{n:02d}.mp3"
        f.write_bytes(audio)
        dur = durasi_audio(f)
        for a, b, w in kata_bertimer(kej, isi):
            kejadian.append((a + t, b + t, w))
            spk_kata.append(spk)
        potong.append(f)
        t += dur + JEDA_DIALOG
    # sambung dengan jeda hening di antara pembicara
    mp3, srt = folder / "vo.mp3", folder / "vo.srt"
    masuk, filt = [], []
    for i, f in enumerate(potong):
        masuk += ["-i", str(f.name)]
        filt.append(f"[{i}:a]aresample=44100,apad=pad_dur={JEDA_DIALOG if i < len(potong) - 1 else 0}[a{i}]")
    filt.append("".join(f"[a{i}]" for i in range(len(potong))) + f"concat=n={len(potong)}:v=0:a=1[out]")
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *masuk, "-filter_complex", ";".join(filt),
                    "-map", "[out]", "-c:a", "libmp3lame", "-b:a", "160k", "vo.mp3"], cwd=folder, check=True)
    for f in potong:
        f.unlink(missing_ok=True)
    teks = " ".join(isi for _, isi in bagian)
    srt.write_text(ke_srt(kejadian, sumber=teks), encoding="utf-8")
    buat_vo_dialog.model = model
    kata = kata_bertimer(kejadian, teks)
    (folder / "vo_kata.json").write_text(json.dumps([list(k) + [s] for k, s in zip(kata, spk_kata)], ensure_ascii=False),
                                         encoding="utf-8")
    return mp3, srt


def eleven_tts(teks, voice, model=None):
    """Satu permintaan ElevenLabs → (audio mp3 bytes, [(mulai, selesai, kata)])."""
    key = kunci_eleven()
    model = model or ELEVEN_MODEL
    # v3/v4: stabilitas hanya 0 (kreatif), 0.5 (natural), 1 (stabil)
    stab = (0.0 if ELEVEN_STABILITY < 0.25 else 0.5 if ELEVEN_STABILITY < 0.75 else 1.0) if model in MODEL_TAG else ELEVEN_STABILITY
    body = {
        "text": teks, "model_id": model,
        "voice_settings": {"stability": stab, "similarity_boost": 0.75, "style": 0.3,
                           "use_speaker_boost": True, "speed": ELEVEN_SPEED},
    }
    try:
        data = eleven_req(f"/v1/text-to-speech/{voice}/with-timestamps", body, key)
    except RuntimeError as e:
        if "422" not in str(e):
            raise
        body["voice_settings"] = {"stability": stab, "similarity_boost": 0.75}
        data = eleven_req(f"/v1/text-to-speech/{voice}/with-timestamps", body, key)
    al = data.get("alignment") or data.get("normalized_alignment") or {}
    kej, kata, a, b = [], "", None, None
    for c, s0, e0 in zip(al.get("characters", []), al.get("character_start_times_seconds", []), al.get("character_end_times_seconds", [])):
        if c.isspace():
            if kata:
                kej.append((a, b, kata))
            kata, a = "", None
            continue
        if a is None:
            a = s0
        kata, b = kata + c, e0
    if kata:
        kej.append((a, b, kata))
    return base64.b64decode(data["audio_base64"]), kej


_MODEL_GAGAL = set()


def tts_berarahan(teks, voice):
    """Naskah berarahan → (audio, waktu per token subtitle, teks bersih, model).
    Model ekspresif (v4/v3, paham tag emosi) dicoba dulu; kalau akun/paket belum bisa, turun ke multilingual v2."""
    urutan = [m for m in dict.fromkeys([ELEVEN_MODEL, "eleven_v3", "eleven_multilingual_v2"]) if m not in _MODEL_GAGAL]
    for n, model in enumerate(urutan):
        ucap, bersih, peta = siapkan_ucapan(teks, pakai_tag=model in MODEL_TAG)
        try:
            audio, kej = eleven_tts(ucap, voice, model)
        except RuntimeError as e:
            pesan = str(e).lower()
            if n < len(urutan) - 1 and ("model" in pesan or "400" in pesan or "403" in pesan) and "paid_plan_required" not in pesan:
                print(f"  ! Model {model} tidak bisa dipakai ({str(e)[:100]}), coba {urutan[n + 1]}")
                _MODEL_GAGAL.add(model)
                continue
            raise
        return audio, petakan_kata(kej, peta), bersih, model
    raise RuntimeError("Tidak ada model ElevenLabs yang bisa dipakai")


def buat_vo_eleven(teks, folder):
    key = kunci_eleven()
    voice = ELEVEN_VOICE
    if not voice:
        suara = eleven_req("/v1/voices", key=key).get("voices", [])
        if not suara:
            raise RuntimeError("akun ElevenLabs belum punya suara")
        voice = suara[0]["voice_id"]
    try:
        audio, kejadian, bersih, model = tts_berarahan(teks, voice)
    except RuntimeError as e:
        if "paid_plan_required" not in str(e):
            raise
        # Paket gratis tidak boleh pakai suara Voice Library lewat API → pakai suara bawaan pertama
        bawaan = [v for v in eleven_req("/v1/voices", key=key).get("voices", []) if v.get("category") == "premade"]
        if not bawaan:
            raise
        print(f"  ! Suara {voice} butuh paket berbayar, pakai suara bawaan: {bawaan[0].get('name')}")
        audio, kejadian, bersih, model = tts_berarahan(teks, bawaan[0]["voice_id"])

    folder.mkdir(parents=True, exist_ok=True)
    mp3, srt = folder / "vo.mp3", folder / "vo.srt"
    mp3.write_bytes(audio)
    srt.write_text(ke_srt(kejadian, sumber=bersih), encoding="utf-8")
    simpan_kata(folder, kejadian, bersih)
    return mp3, srt, model


def buat_vo_edge(teks, folder):
    import edge_tts

    folder.mkdir(parents=True, exist_ok=True)
    mp3, srt = folder / "vo.mp3", folder / "vo.srt"
    try:
        comm = edge_tts.Communicate(teks, SUARA, rate=KECEPATAN, boundary="WordBoundary")
    except TypeError:  # versi edge-tts lama
        comm = edge_tts.Communicate(teks, SUARA, rate=KECEPATAN)

    kejadian = []
    with open(mp3, "wb") as f:
        for ch in comm.stream_sync():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] in ("WordBoundary", "SentenceBoundary"):
                mulai = ch["offset"] / 1e7
                kejadian.append((mulai, mulai + ch["duration"] / 1e7, ch["text"]))
    if mp3.stat().st_size == 0:
        raise RuntimeError("edge-tts tidak menghasilkan audio (cek internet)")
    srt.write_text(ke_srt(kejadian, sumber=teks), encoding="utf-8")
    simpan_kata(folder, kejadian, teks)
    return mp3, srt


def _norm(w):
    return re.sub(r"[^\w]", "", w.lower())


def pulihkan_tanda_baca(kata, sumber):
    """edge-tts mengirim kata tanpa tanda baca; ambil lagi bentuk aslinya dari naskah."""
    token = sumber.split()
    j, hasil = 0, []
    for a, b, w in kata:
        cocok = None
        for k in range(j, min(j + 4, len(token))):
            if _norm(token[k]) == _norm(w):
                cocok = k
                break
        if cocok is None:
            hasil.append((a, b, w))
        else:
            hasil.append((a, b, token[cocok]))
            j = cocok + 1
    return hasil


def kata_bertimer(kejadian, sumber=None):
    """Daftar (mulai, selesai, kata) per kata, tanda baca dipulihkan dari naskah."""
    kata = []
    for a, b, teks in kejadian:
        bagian = teks.split()
        if not bagian:
            continue
        langkah = (b - a) / len(bagian)
        kata += [(a + i * langkah, a + (i + 1) * langkah, w) for i, w in enumerate(bagian)]
    if sumber:
        kata = pulihkan_tanda_baca(kata, sumber)
    return kata


def simpan_kata(folder, kejadian, sumber):
    """Simpan timing per kata (dipakai untuk menyamakan adegan animasi dengan suara)."""
    (folder / "vo_kata.json").write_text(json.dumps(kata_bertimer(kejadian, sumber), ensure_ascii=False), encoding="utf-8")


def potong_kata(kata, maks_kata=4):
    """Pecah kata bertimer jadi potongan 1-4 kata supaya enak dibaca di video pendek.
    Potongan baru dimulai setelah tanda baca, jadi tidak menyambung lintas kalimat."""
    akhir = lambda w: re.search(r"[.,!?;:]$", w)
    potongan, kini = [], []
    for i, k in enumerate(kata):
        kini.append(k)
        sisa_satu = i + 1 < len(kata) and akhir(kata[i + 1][2])   # hindari 1 kata nyangkut sendirian
        if akhir(k[2]) or (len(kini) >= maks_kata and not (sisa_satu and len(kini) < maks_kata + 1)):
            potongan.append(kini)
            kini = []
    if kini:
        potongan.append(kini)
    return potongan


def ke_srt(kejadian, maks_kata=4, sumber=None):
    potongan = potong_kata(kata_bertimer(kejadian, sumber), maks_kata)

    def jam(s):
        ms = int(round(s * 1000))
        return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"

    out = []
    for i, p in enumerate(potongan, 1):
        teks = " ".join(w for _, _, w in p)
        out.append(f"{i}\n{jam(p[0][0])} --> {jam(p[-1][1])}\n{teks}\n")
    return "\n".join(out)


# ---------------- efek suara (SFX) ----------------
# Dibuat lewat ElevenLabs Sound Effects, tiap deskripsi dibuat SEKALI lalu disimpan di folder sfx/ dan dipakai ulang.
SFX_AKTIF = os.environ.get("KANTOR_SFX", "1") != "0"     # set KANTOR_SFX=0 untuk mematikan
SFX_DIR = Path(__file__).parent / "sfx"
SFX_OTOMATIS = {
    "transisi": ("quick soft whoosh transition, cartoon, clean", 0.7, 0.30),
    "sorot": ("short cartoon zoom-in swoosh ending with a bright soft ding", 1.0, 0.35),
    "kejut": ("cartoon surprise boing with a short comedic sting", 0.9, 0.38),
}
SFX_MAKS_PER_ADEGAN = 2


def ambil_sfx(teks, detik):
    """Kembalikan path mp3 SFX untuk deskripsi ini (buat via ElevenLabs bila belum ada di pustaka)."""
    detik = round(min(8.0, max(0.5, float(detik or 1.5))), 1)
    slug = re.sub(r"[^a-z0-9]+", "_", teks.lower()).strip("_")[:60] or "sfx"
    f = SFX_DIR / f"{slug}__{detik}.mp3"
    if f.exists() and f.stat().st_size > 1000:
        return f
    key = kunci_eleven()
    if not key:
        return None
    SFX_DIR.mkdir(exist_ok=True)
    data = b""
    for model in ("eleven_text_to_sound_v3", "eleven_text_to_sound_v2"):   # v3 paling bagus; v2 cadangan
        req = urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation",
                                     data=json.dumps({"text": teks, "duration_seconds": detik, "prompt_influence": 0.5,
                                                      "model_id": model}).encode(),
                                     headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
                                     method="POST")
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                data = r.read()
            break
        except urllib.error.HTTPError as e:
            if model.endswith("v2"):
                raise RuntimeError(f"ElevenLabs SFX {e.code}: {e.read().decode(errors='ignore')[:150]}")
    if len(data) < 1000:
        return None
    f.write_bytes(data)
    print(f"    + SFX baru disimpan: {f.name}")
    return f


def daftar_sfx(sb, fps=30):
    """Susun isyarat SFX dari storyboard: transisi antar adegan, momen sorot/kejut, plus suara suasana dari Studio Animasi."""
    cue, mulai = [], 0
    for i, a in enumerate(sb.get("adegan", [])):
        dur = int(a.get("durasi_frame") or 0)
        if i > 0:
            cue.append((mulai - 6, *SFX_OTOMATIS["transisi"]))
        so = a.get("sorot") if isinstance(a.get("sorot"), dict) else None
        if so:
            jenis = "kejut" if so.get("gerak") == "kejut" else "sorot"
            cue.append((mulai + int(dur * float(so.get("dari") or 0)), *SFX_OTOMATIS[jenis]))
        for x in (a.get("sfx") or [])[:SFX_MAKS_PER_ADEGAN]:
            if isinstance(x, dict) and x.get("suara"):
                cue.append((mulai + int(dur * min(0.95, max(0.0, float(x.get("pada") or 0)))),
                            str(x["suara"])[:160], float(x.get("durasi") or 2), min(0.45, float(x.get("volume") or 0.25))))
        mulai += dur
    return [(max(0, fr), t, d, v) for fr, t, d, v in cue]


def buat_jalur_sfx(sb, folder, fps=30):
    """Rakit semua SFX jadi satu jalur audio (sfx.m4a) sesuai waktu adegan. Gagal → video tetap jalan tanpa SFX."""
    out = folder / "sfx.m4a"
    out.unlink(missing_ok=True)
    if not SFX_AKTIF:
        return None
    masuk, filt, n = [], [], 0
    for fr, teks, detik, vol in daftar_sfx(sb, fps):
        try:
            f = ambil_sfx(teks, detik)
        except Exception as e:
            print(f"    ! SFX '{teks[:40]}' gagal dibuat: {e}")
            f = None
        if not f:
            continue
        ms = int(fr * 1000 / fps)
        masuk += ["-i", str(f)]
        filt.append(f"[{n}:a]atrim=0:{detik},afade=t=out:st={max(0, detik - 0.2)}:d=0.2,volume={vol},adelay={ms}|{ms}[s{n}]")
        n += 1
    if not n:
        return None
    filt.append("".join(f"[s{i}]" for i in range(n)) + f"amix=inputs={n}:normalize=0:dropout_transition=0[a]")
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *masuk, "-filter_complex", ";".join(filt),
                    "-map", "[a]", "-c:a", "aac", "-b:a", "128k", str(out)], check=True)
    print(f"  ♪ {n} efek suara ditambahkan")
    return out


# ---------------- video ----------------

def rakit_video(folder, bg=None, sub_di_bg=False):
    """Gabungkan background (video animasi / aset / warna polos) + voice over + subtitle.
    sub_di_bg=True: subtitle sudah ada di video animasi (mengikuti gaya gambar), tidak dibakar lagi."""
    mp3, srt = folder / "vo.mp3", folder / "vo.srt"
    out = folder / "video.mp4"
    vf_bg = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1"
    sub = (f"subtitles=vo.srt:force_style='FontName={SUB_FONT},FontSize={SUB_UKURAN},Bold=1,PrimaryColour={SUB_WARNA},"
           f"OutlineColour=&H00000000,BorderStyle=1,Outline={SUB_GARIS},Shadow=0,Alignment={SUB_POSISI},MarginV={SUB_JARAK}'")

    bg_vid, bg_img = ASET / "bg.mp4", ASET / "bg.jpg"
    if bg is not None:
        masuk = ["-i", str(Path(bg).resolve())]
        vf = vf_bg if sub_di_bg else f"{vf_bg},{sub}"
    elif bg_vid.exists():
        masuk = ["-stream_loop", "-1", "-i", str(bg_vid.resolve())]
        vf = f"{vf_bg},{sub}"
    elif bg_img.exists():
        masuk = ["-loop", "1", "-framerate", "30", "-i", str(bg_img.resolve())]
        vf = f"{vf_bg},{sub}"
    else:
        masuk = ["-f", "lavfi", "-i", f"color=c={WARNA_BG}:s=1080x1920:r=30"]
        vf = sub

    sfx = folder / "sfx.m4a"
    if sfx.exists():
        # VO tetap utama; SFX dicampur di bawahnya, durasi mengikuti VO
        audio = ["-i", "vo.mp3", "-i", "sfx.m4a", "-filter_complex",
                 "[2:a]apad[sx];[1:a][sx]amix=inputs=2:duration=first:normalize=0[a]", "-map", "0:v", "-map", "[a]"]
    else:
        audio = ["-i", "vo.mp3", "-map", "0:v", "-map", "1:a"]
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *masuk, *audio, "-vf", vf, "-shortest",
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "video.mp4"]
    # cwd = folder supaya path subtitle aman di Windows (tanpa C:\)
    subprocess.run(cmd, cwd=folder, check=True)
    return out


# ---------------- outro channel ----------------

OUTRO_OTOMATIS = os.environ.get("KANTOR_OUTRO", "1") != "0"   # set KANTOR_OUTRO=0 untuk mematikan
OUTRO_FILE = Path(__file__).parent / "branding" / "outro.mp4"


def punya_audio(f):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", str(f)],
                       capture_output=True, text=True)
    return bool(r.stdout.strip())


def tempel_outro(video):
    """Sambung branding/outro.mp4 di akhir video (ukuran, fps, dan audio diseragamkan)."""
    if not (OUTRO_OTOMATIS and OUTRO_FILE.exists()):
        return False
    hasil = video.with_name("video_outro.mp4")
    masuk = ["-i", str(video), "-i", str(OUTRO_FILE)]
    a1 = "[1:a]"
    if not punya_audio(OUTRO_FILE):
        masuk += ["-f", "lavfi", "-t", "5", "-i", "anullsrc=r=44100:cl=stereo"]
        a1 = "[2:a]"
    norm_v = "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p"
    norm_a = "aformat=sample_rates=44100:channel_layouts=stereo"
    fc = (f"[0:v]{norm_v}[v0];[1:v]{norm_v}[v1];[0:a]{norm_a}[a0];{a1}{norm_a}[a1x];"
          f"[a1x]atrim=0:{durasi_audio(OUTRO_FILE):.3f}[a1];[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]")
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *masuk, "-filter_complex", fc, "-map", "[v]", "-map", "[a]",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
                    str(hasil)], check=True)
    hasil.replace(video)
    (video.parent / "outro.ok").write_text(f"{durasi_audio(OUTRO_FILE):.3f}")   # penanda untuk Studio Gabung
    return True


# ---------------- gabung seri jadi video panjang ----------------

def _enc(masuk, fc, out, durasi=None):
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *masuk, "-filter_complex", fc, "-map", "[v]", "-map", "[a]"]
    if durasi:
        cmd += ["-t", f"{durasi:.3f}"]
    cmd += ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-r", "30", "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "2", str(out)]
    subprocess.run(cmd, check=True)


def _normalkan(src, out, datar, mulai=0.0, durasi=None):
    """Seragamkan 1 potongan: 1080x1920 (vertikal) atau 1920x1080 (horizontal: video vertikal di tengah, latar blur dari video itu)."""
    masuk = ["-ss", f"{mulai:.3f}"] if mulai else []
    masuk += ["-i", str(src)]
    a = "[0:a]"
    if not punya_audio(src):
        masuk += ["-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo"]
        a = "[1:a]"
    ukuran = "1920:1080" if datar else "1080:1920"
    if datar and not str(src).endswith("_H.mp4"):
        v = ("[0:v]setsar=1,split[a1][b1];[a1]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=28:2,eq=brightness=-0.12[bg];"
             "[b1]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:0,fps=30,format=yuv420p[v]")
    else:
        v = f"[0:v]scale={ukuran}:force_original_aspect_ratio=decrease,pad={ukuran}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p[v]"
    _enc(masuk, f"{v};{a}aformat=sample_rates=44100:channel_layouts=stereo,asetpts=PTS-STARTPTS[a]", out, durasi)


def _jam(detik):
    d = int(detik)
    return f"{d // 3600}:{d % 3600 // 60:02d}:{d % 60:02d}" if d >= 3600 else f"{d // 60}:{d % 60:02d}"


def gabung_seri(job):
    teks = str(job.get("tugas", ""))
    if "[GABUNG]" not in teks:
        raise RuntimeError("Data seri ([GABUNG]) tidak ada di teks tugas")
    data = json.loads(teks.split("[GABUNG]", 1)[1].strip())
    eps = data.get("episode") or []
    if len(eps) < 2:
        raise RuntimeError("Seri butuh minimal 2 episode")
    folder = folder_tugas(job["id_tugas"], "Seri " + str(data.get("judul") or ""))
    kerja = folder / "potongan"
    kerja.mkdir(parents=True, exist_ok=True)
    n = len(eps)
    kompilasi = data.get("bentuk") == "kompilasi"
    episode, hilang = [], []
    for k, e in enumerate(eps, 1):
        f = folder_tugas(e["id"]) / "video.mp4"
        if not f.exists():
            hilang.append(e["id"])
            continue
        total = durasi_audio(f)
        tanda = folder_tugas(e["id"]) / "outro.ok"
        potong = float(tanda.read_text()) if tanda.exists() else (durasi_audio(OUTRO_FILE) if OUTRO_OTOMATIS and OUTRO_FILE.exists() else 0)
        episode.append({"file": f, "judul": e.get("judul") or f"Episode {k}", "durasi": max(1.0, total - potong),
                        "label": f"Kisah {k}" if kompilasi else f"Episode {k} dari {n}"})
    if hilang:
        raise RuntimeError(f"Video episode tidak ditemukan di laptop ini: {', '.join(hilang)}")

    # kartu judul: 1 render per orientasi, dipotong per 2,5 detik
    siapkan_animasi()
    props = {"seri": data.get("judul", "Seri"), "jenis": data.get("jenis", "nyata"),
             "episode": [{"judul": e["judul"], "label": e["label"]} for e in episode]}
    f_props = kerja / "kartu_props.json"
    f_props.write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
    gl = f" --gl={ANIMASI_GL}" if ANIMASI_GL else ""
    if ANIMASI_BROWSER:
        gl += f' --browser-executable="{ANIMASI_BROWSER}"'
    KARTU = 2.5
    hasil_akhir, bab = {}, ""
    for datar, nama in ((False, "vertikal"), (True, "horizontal")):
        kartu = kerja / f"kartu_{'H' if datar else 'V'}.mp4"
        print(f"  … Render kartu judul {nama}")
        subprocess.run(f'npx remotion render src/index.js KartuSeri{"H" if datar else "V"} "{kartu}" --props="{f_props}" --log=error{gl}',
                       shell=True, cwd=ANIMASI_DIR, check=True)
        daftar, waktu, t = [], [], 0.0
        p = kerja / f"{nama}_00.mp4"
        _normalkan(kartu, p, datar, 0, KARTU); daftar.append(p); t += KARTU
        for k, e in enumerate(episode, 1):
            waktu.append((t, e))
            p = kerja / f"{nama}_{k:02d}a.mp4"
            _normalkan(kartu, p, datar, k * KARTU, KARTU); daftar.append(p); t += KARTU
            p = kerja / f"{nama}_{k:02d}b.mp4"
            print(f"  … {nama}: episode {k}/{len(episode)}")
            _normalkan(e["file"], p, datar, 0, e["durasi"]); daftar.append(p); t += e["durasi"]
        if OUTRO_OTOMATIS and OUTRO_FILE.exists():
            p = kerja / f"{nama}_99.mp4"
            _normalkan(OUTRO_FILE, p, datar); daftar.append(p)
        lst = kerja / f"{nama}.txt"
        lst.write_text("".join(f"file '{x.as_posix()}'\n" for x in daftar), encoding="utf-8")
        out = folder / f"video_{nama}.mp4"
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst),
                        "-c", "copy", "-movflags", "+faststart", str(out)], check=True)
        hasil_akhir[nama] = out
        if not bab:
            # YouTube: bab pertama wajib 0:00 dan tiap bab minimal 10 detik → kartu pembuka ikut bab episode 1
            bab = "\n".join(f"{_jam(0 if i == 0 else w)} {e['label']}: {e['judul']}" for i, (w, e) in enumerate(waktu))
    (folder / "bab_youtube.txt").write_text(bab, encoding="utf-8")
    for x in kerja.glob("*.mp4"):
        x.unlink()

    files, catatan = [], []
    for nama, f in hasil_akhir.items():
        lamp = lampiran(f, "video/mp4")
        if lamp:
            lamp["nama"] = f"{folder.name.rsplit(' (', 1)[0]} - {nama}.mp4"
            lamp["label"] = f"Video {nama}"
            files.append(lamp)
        else:
            catatan.append(f"video {nama} > {MAKS_UPLOAD_MB} MB, cukup di laptop")
    files.append({"nama": f"{folder.name.rsplit(' (', 1)[0]} - bab YouTube.txt", "mime": "text/plain", "label": "Bab YouTube",
                  "base64": base64.b64encode(bab.encode("utf-8")).decode()})
    durasi = durasi_audio(hasil_akhir["vertikal"])
    api("laptopSelesai", id=job["id"], files=files,
        output=f"Seri \"{data.get('judul')}\" digabung: {len(episode)} episode, {_jam(durasi)} menit.\n"
               f"Vertikal 9:16: {hasil_akhir['vertikal']}\nHorizontal 16:9: {hasil_akhir['horizontal']}\n\n"
               f"BAB (tempel di deskripsi YouTube):\n{bab}" + ("\n\n" + "\n".join(catatan) if catatan else ""))


# ---------------- animasi 3D ----------------

def ambil_storyboard(job):
    """Blok === STORYBOARD === terakhir dari Studio Animasi."""
    pola = re.compile(r"=+\s*STORYBOARD\s*=+\s*(.*?)\s*=+\s*SELESAI STORYBOARD\s*=+", re.S | re.I)
    for k in reversed(job.get("konteks", [])):
        temu = pola.findall(k.get("output", ""))
        if not temu:
            continue
        teks = re.sub(r"```(json)?", "", temu[-1])
        a, b = teks.find("{"), teks.rfind("}")
        if a < 0 or b < a:
            continue
        try:
            data = json.loads(teks[a:b + 1])
        except json.JSONDecodeError as e:
            print(f"  ! Storyboard bukan JSON valid: {e}")
            continue
        if data.get("adegan"):
            return data
    return None


def pecah_kalimat(teks):
    return [k for k in re.split(r"(?<=[.!?])\s+", teks.strip()) if k]


def durasi_audio(mp3):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def atur_durasi_adegan(sb, naskah, kata, total):
    """Isi durasi_frame tiap adegan supaya pas dengan kalimat yang sedang diucapkan."""
    adegan = sb["adegan"]
    kalimat = pecah_kalimat(naskah)
    # waktu mulai tiap kalimat = waktu kata pertamanya
    mulai_kal, i = [], 0
    for k in kalimat:
        mulai_kal.append(kata[i][0] if i < len(kata) else total)
        i += len(k.split())
    mulai = []
    for n, a in enumerate(adegan):
        try:
            idx = int((a.get("kalimat") or [None])[0])
            t = 0.0 if n == 0 else mulai_kal[max(0, min(idx, len(mulai_kal) - 1))]
        except (TypeError, ValueError):
            t = None
        mulai.append(t)
    # adegan tanpa kalimat valid / urutan kacau → bagi rata
    rapi = all(t is not None for t in mulai) and all(mulai[j] < mulai[j + 1] for j in range(len(mulai) - 1))
    if not rapi:
        mulai = [total * n / len(adegan) for n in range(len(adegan))]
    akhir = mulai[1:] + [total + 0.4]
    for a, m, s in zip(adegan, mulai, akhir):
        a["durasi_frame"] = max(15, int(round((s - m) * FPS_ANIMASI)))
    return sb


def siapkan_animasi():
    if not (ANIMASI_DIR / "package.json").exists():
        raise RuntimeError(f"Folder animasi tidak ada di {ANIMASI_DIR}")
    nm = ANIMASI_DIR / "node_modules"
    kunci = nm / ".package-lock.json"
    baru = not nm.exists() or not kunci.exists() or \
        (ANIMASI_DIR / "package.json").stat().st_mtime > kunci.stat().st_mtime
    if baru:
        print("  … Pasang/perbarui modul animasi (beberapa menit)…")
        subprocess.run("npm install --no-audit --no-fund", shell=True, cwd=ANIMASI_DIR, check=True)


def render_animasi(sb, folder, naskah):
    siapkan_animasi()
    total = durasi_audio(folder / "vo.mp3")
    kata_file = folder / "vo_kata.json"
    kata = json.loads(kata_file.read_text(encoding="utf-8")) if kata_file.exists() else []
    atur_durasi_adegan(sb, hapus_label(naskah), kata, total)
    # Subtitle digambar di dalam animasi, gayanya ikut gaya gambar
    sb["subtitle"] = [{"s": p[0][0], "e": p[-1][1], "kata": [list(k) for k in p]} for p in potong_kata(kata)] if kata else []
    # model subtitle dipilih Studio Animasi sesuai tema; yang tidak dikenal dibuang (pakai subtitle bawaan gaya)
    if sb.get("sub_model") not in {"satu_kata", "kata_kunci", "karaoke", "bioskop", "balon_komik", "kotak_krem", "ikut_gaya"}:
        sb.pop("sub_model", None)
    ks = sb.get("kata_sorot")
    sb["kata_sorot"] = [str(k) for k in ks][:8] if isinstance(ks, list) else []
    if sb.get("sub_hook") not in {"satu_kata", "kata_kunci", "tanpa"}:
        sb.pop("sub_hook", None)
    props = folder / "storyboard.json"
    props.write_text(json.dumps(sb, ensure_ascii=False), encoding="utf-8")
    out = folder / "animasi.mp4"
    gl = f" --gl={ANIMASI_GL}" if ANIMASI_GL else ""
    if ANIMASI_BROWSER:
        gl += f' --browser-executable="{ANIMASI_BROWSER}"'
    print(f"  … Render animasi {sum(a['durasi_frame'] for a in sb['adegan'])} frame…")
    cmd = f'npx remotion render src/index.js Main "{out}" --props="{props}" --log=error{gl}'
    try:
        # batas per frame dilonggarkan: adegan dengan banyak aset/teks bisa >30 dtk saat laptop sibuk
        subprocess.run(cmd + " --timeout=120000", shell=True, cwd=ANIMASI_DIR, check=True)
    except subprocess.CalledProcessError:
        # biasanya karena terlalu banyak tab WebGL paralel untuk adegan berat → kurangi paralel, jangan langsung 1
        print("  … render ulang dengan 2 frame paralel…")
        try:
            subprocess.run(cmd + " --timeout=300000 --concurrency=2", shell=True, cwd=ANIMASI_DIR, check=True)
        except subprocess.CalledProcessError:
            print("  … render ulang pelan-pelan (1 frame sekaligus)…")
            subprocess.run(cmd + " --timeout=300000 --concurrency=1", shell=True, cwd=ANIMASI_DIR, check=True)
    return out


# ---------------- alur kerja ----------------

def lampiran(path, mime):
    mb = path.stat().st_size / 1e6
    if mb > MAKS_UPLOAD_MB:
        return None
    return {"nama": path.name, "mime": mime, "base64": base64.b64encode(path.read_bytes()).decode()}


def ollama(model, system, user):
    body = json.dumps({
        "model": model, "stream": False, "options": {"temperature": 0.8},
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
    }).encode()
    req = urllib.request.Request(f"{OLLAMA_URL}/api/chat", data=body, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=900) as r:
            teks = json.loads(r.read().decode())["message"]["content"]
    except urllib.error.URLError as e:
        raise RuntimeError(f"Ollama tidak bisa dihubungi di {OLLAMA_URL} ({e}). Sudah jalan & model '{model}' sudah di-pull?")
    teks = re.sub(r"<think>.*?</think>", "", teks, flags=re.S).strip()
    if not teks:
        raise RuntimeError("Ollama membalas kosong")
    return teks


GAYA_ADA = {"kartun", "relief", "sinema", "cetak_biru", "berkas_kasus", "atlas", "stickman", "animasi_2d", "standar", "hibrida",
            "claymation", "anime", "pixel_art", "komik", "low_poly", "storybook"}


def rapikan_gaya(sb, teks_tugas=""):
    """Campuran gaya per adegan dijaga tetap terkendali: gaya utama di adegan pertama & terakhir,
    maksimal 2 gaya tambahan dan sepertiga adegan; dihapus semua kalau pemilik minta satu gaya."""
    adegan, utama = sb.get("adegan") or [], sb.get("gaya")
    satu = re.search(r"satu gaya|1 gaya|jangan (di)?campur|tanpa campur", str(teks_tugas), re.I)
    jatah, dipakai = max(0, len(adegan) // 3), []
    for i, a in enumerate(adegan):
        g = str(a.get("gaya") or "").strip().lower()
        ok = (g in GAYA_ADA and g != utama and not satu and 0 < i < len(adegan) - 1
              and (g in dipakai or len(dipakai) < 2) and jatah > 0)
        if ok:
            a["gaya"] = g
            jatah -= 1
            if g not in dipakai:
                dipakai.append(g)
        else:
            a.pop("gaya", None)
    if not dipakai:
        sb.pop("alasan_gaya", None)
    return dipakai


def arsipkan_versi(folder, salin_video=False):
    """Sebelum revisi menimpa hasil, simpan versi lama ke folder versi_N (video, sampul, paket)."""
    berkas = [folder / f for f in ("video.mp4", "sampul.jpg", "paket_upload.txt", "paket.json", "storyboard.json")]
    if not (folder / "video.mp4").exists():
        return
    n = 1
    while (folder / f"versi_{n}").exists():
        n += 1
    tujuan = folder / f"versi_{n}"
    tujuan.mkdir(parents=True)
    for f in berkas:
        if f.exists():
            (shutil.copy2 if (salin_video and f.name == "video.mp4") or f.name == "storyboard.json" else shutil.move)(str(f), str(tujuan / f.name))
    # suara lama juga dicatat (dipakai lagi kalau naskah tidak berubah)
    for f in ("vo.mp3", "vo.srt", "vo_kata.json"):
        if (folder / f).exists():
            shutil.copy2(str(folder / f), str(tujuan / f))
    print(f"  ↺ versi lama disimpan di {tujuan.name}")


# ---------------- nama folder & file hasil: pakai judul video ----------------

def nama_aman(s, maks=70):
    s = re.sub(r'[\\/:*?"<>|\x00-\x1f]', " ", str(s or ""))
    s = re.sub(r"\s+", " ", s).strip(" .")
    return s[:maks].rstrip(" .") or "Tanpa judul"


def judul_tugas(job):
    """Judul YouTube dari paket upload kalau sudah ada; kalau belum, dari teks tugas."""
    p = ambil_paket(job) if job.get("konteks") else None
    j = ((p or {}).get("youtube") or {}).get("judul") if isinstance(p, dict) else None
    m = re.search(r"Judul episode:\s*(.+)", str(job.get("tugas") or ""))
    if not j and m:
        j = m.group(1)
    if not j:
        t = re.sub(r"^\[SERI:[^\]]*\]\s*", "", str(job.get("tugas") or "")).split("[GABUNG]")[0]
        t = t.strip().splitlines()[0] if t.strip() else ""
        t = re.sub(r"(?i)^(tolong\s+)?(buat(kan)?|bikin(kan)?)\s+(\d+\s+)?(video|shorts?)\s*(tentang|soal|:)?\s*", "", t)
        j = t
    return nama_aman(j)


def folder_tugas(id_tugas, judul=None):
    """Folder hasil satu tugas: '<Judul> (T…)'. Folder lama bernama ID saja diganti nama otomatis begitu judulnya diketahui."""
    ada = [d for d in HASIL.glob(f"*({id_tugas})") if d.is_dir()]
    if ada:
        return ada[0]
    polos = HASIL / id_tugas
    if judul:
        baru = HASIL / f"{nama_aman(judul)} ({id_tugas})"
        if polos.exists():
            try:
                polos.rename(baru)
            except OSError as e:
                print(f"  ! Folder {id_tugas} belum bisa diganti nama: {e}")
                return polos
        return baru
    return polos


def rapikan_folder_lama():
    """Sekali jalan: folder hasil lama yang namanya cuma ID (T2611…) diganti '<Judul> (T…)'."""
    lama = [d for d in HASIL.iterdir() if d.is_dir() and re.fullmatch(r"T\d{12}", d.name)] if HASIL.exists() else []
    if not lama:
        return
    try:
        daftar = {t["id"]: t for t in api("list").get("tugas", [])}
    except Exception:
        return
    for d in lama:
        t = daftar.get(d.name)
        if t:
            folder_tugas(d.name, judul_tugas({"tugas": t.get("tugas", "")}))


def kerjakan(job):
    folder = folder_tugas(job["id_tugas"], judul_tugas(job))
    judul = folder.name.rsplit(" (", 1)[0] if folder.name.endswith(f"({job['id_tugas']})") else job["id_tugas"]
    print(f"→ {job['divisi']} untuk tugas {job['id_tugas']}" + (f" (Ollama {job['model']})" if job.get("jenis") == "teks" else ""))

    if job.get("jenis") == "teks":
        teks = ollama(job["model"], job["system"], job["user"])
        api("laptopSelesai", id=job["id"], output=teks, model=job["model"])

    elif job["divisi"] == "SUARA":
        teks = ambil_naskah(job, arahan=True)
        if not teks:
            raise RuntimeError("Blok '=== NASKAH VO ===' tidak ditemukan di hasil Writers' Room/QC")
        arsipkan_versi(folder)   # revisi: simpan video + suara lama sebelum ditimpa
        mp3, srt, mesin = buat_vo(teks, folder)
        file = lampiran(mp3, "audio/mpeg")
        file_nama = f"{judul} - suara.mp3"
        if file:
            file["nama"] = file_nama
        api("laptopSelesai", id=job["id"], output=f"Voice over selesai ({mesin}).\nLokal: {mp3}\nSubtitle: {srt}", file=file)

    elif job["divisi"] == "VIDEO":
        sampul_saja = "[SAMPUL SAJA]" in str(job.get("instruksi", ""))
        if sampul_saja and (folder / "video.mp4").exists():
            arsipkan_versi(folder, salin_video=True)
            sb = ambil_storyboard(job)
            if sb is not None:
                sb["gaya"] = job.get("gaya") or sb.get("gaya") or "hibrida"
            paket = ambil_paket(job)
            if not paket:
                raise RuntimeError("Paket upload revisi tidak ditemukan")
            ringkas, lain = buat_paket(paket, sb, folder)
            api("laptopSelesai", id=job["id"], output=f"Revisi paket: video lama dipakai.\n{ringkas}\nFolder upload: {folder}", files=lain)
            print("  ✓ sampul & paket diperbarui")
            return
        arsipkan_versi(folder)
        if not (folder / "vo.mp3").exists():
            teks = ambil_naskah(job, arahan=True)
            if not teks:
                raise RuntimeError("Belum ada voice over dan naskah VO tidak ditemukan")
            buat_vo(teks, folder)
        sb = ambil_storyboard(job)
        campur = []
        if sb is not None:
            # gaya pilihan pemilik menang; kalau Otomatis pakai pilihan Studio Animasi
            sb["gaya"] = job.get("gaya") or sb.get("gaya") or "hibrida"
            # mesin: 2D bawaan; 3D bila pemilik minta 3D atau gaya utama hanya ada di 3D
            minta3d = re.search(r"\b3\s?d\b", str(job.get("tugas", "")), re.I)
            if sb["gaya"] == "animasi_2d":
                sb["mesin"] = "2d"
            elif sb["gaya"] in GAYA_3D_SAJA or minta3d:
                sb["mesin"] = "3d"
            else:
                sb["mesin"] = sb.get("mesin") if sb.get("mesin") in ("2d", "3d") else "2d"
            rapikan_tokoh(sb)
            rapikan_benda(sb)
            campur = rapikan_gaya(sb, job.get("tugas", ""))
            # kata yang ditekan Writer (*kata*) ikut disorot di subtitle
            tekan = kata_ditekan(ambil_naskah(job, arahan=True) or "")
            if tekan:
                lama = sb.get("kata_sorot") if isinstance(sb.get("kata_sorot"), list) else []
                sb["kata_sorot"] = list(dict.fromkeys(tekan + [str(k) for k in lama]))[:8]
        bg, info, sub_di_bg = None, "background biasa", False
        if sb and ANIMASI_AKTIF and CLAUDE_CODE:
            kurang = aset_kurang(sb, set(job.get("aset_lewati") or []))
            if kurang:
                api("ajukanAset", id_langkah=job["id"], aset=kurang)
                print(f"  ⏸ Butuh aset baru: {', '.join(a['nama'] for a in kurang)} → diajukan, video menunggu")
                return
        (folder / "sfx.m4a").unlink(missing_ok=True)
        info_sfx = ""
        if sb and ANIMASI_AKTIF:
            try:
                bg = render_animasi(sb, folder, ambil_naskah(job) or "")
                sub_di_bg = bool(sb.get("subtitle"))
                try:
                    if buat_jalur_sfx(sb, folder):
                        info_sfx = " + efek suara"
                except Exception as e:
                    print(f"  ! Efek suara dilewati: {e}")
                info = f"animasi {sb.get('mesin', '3d').upper()} gaya {sb['gaya']}" + (f" + {' + '.join(campur)}" if campur else "") + \
                    f" ({len(sb.get('adegan', []))} adegan)" + (f". Alasan campuran: {sb.get('alasan_gaya')}" if campur and sb.get("alasan_gaya") else "")
            except Exception as e:
                print(f"  ! Animasi gagal, pakai background biasa: {e}")
                info = f"background biasa (animasi gagal: {str(e)[:150]})"
        elif ANIMASI_AKTIF:
            info = "background biasa (tidak ada storyboard dari Studio Animasi)"
        video = rakit_video(folder, bg, sub_di_bg)
        info += info_sfx
        if bg and Path(bg).name == "animasi.mp4":
            Path(bg).unlink(missing_ok=True)   # file antara, tidak dipakai lagi (hemat ±35 MB per video)
        try:
            if tempel_outro(video):
                info += " + outro RAJAR"
        except Exception as e:
            print(f"  ! Outro gagal ditempel, video tetap tanpa outro: {e}")
        file = lampiran(video, "video/mp4")
        if file:
            file["nama"] = f"{judul} - video.mp4"
        catatan = "" if file else f"\n(File > {MAKS_UPLOAD_MB} MB, tidak diupload)"
        paket, lain = ambil_paket(job), []
        if paket:
            ringkas, lain = buat_paket(paket, sb, folder)
            catatan += f"\n{ringkas}\nFolder upload: {folder}"
        api("laptopSelesai", id=job["id"], output=f"Video 9:16 selesai, {info}.\nLokal: {video}{catatan}", file=file, files=lain)

    elif job["divisi"] == "GABUNG":
        gabung_seri(job)

    else:
        raise RuntimeError(f"Divisi {job['divisi']} bukan tugas laptop")
    print("  ✓ selesai")


def satu_putaran():
    job = api("jobLaptop").get("job")
    if not job:
        return False
    try:
        kerjakan(job)
    except Exception as e:  # laporkan gagal supaya kelihatan di dashboard
        print(f"  ✗ {e}")
        api("laptopSelesai", id=job["id"], output=f"Error di laptop: {e}", gagal=True)
    return True


# ---------------- paket upload ----------------

def ambil_paket(job):
    """Blok '=== PAKET UPLOAD === {json} === SELESAI PAKET ===' terakhir dari divisi Paket Upload."""
    pola = re.compile(r"=+\s*PAKET UPLOAD\s*=+\s*(.*?)\s*=+\s*SELESAI PAKET\s*=+", re.S | re.I)
    for k in reversed(job.get("konteks", [])):
        temu = pola.findall(k.get("output", ""))
        if temu:
            teks = re.sub(r"^```(?:json)?|```$", "", temu[-1].strip(), flags=re.M).strip()
            teks = re.sub(r",\s*([}\]])", r"\1", teks)          # koma sisa sebelum } atau ]
            try:
                return json.loads(teks)
            except Exception:
                pass
            try:   # toleran: ambil objek JSON pertama saja (AI kadang menambah "}" atau teks di belakang)
                return json.JSONDecoder().raw_decode(teks[teks.index("{"):])[0]
            except Exception as e:
                print(f"  ! Paket upload tidak bisa dibaca: {e}")
                return None
    return None


def kredit_model(sb):
    """Kredit wajib untuk model 3D berlisensi CC-BY yang dipakai di video."""
    try:
        daftar = json.loads((ANIMASI_DIR / "src" / "model.json").read_text(encoding="utf-8"))
    except Exception:
        return []
    dipakai = {c.get("model") for c in (sb.get("karakter") or {}).values() if isinstance(c, dict)}
    dipakai |= {p.get("jenis") for a in sb.get("adegan", []) for p in (a.get("properti") or [])}
    return [f"{k}: " + re.sub(r"\s*\([^)]*\)", "", str(v["lisensi"])) for k, v in daftar.items()
            if k in dipakai and isinstance(v, dict) and "CC-BY" in str(v.get("lisensi", "")).upper()]


def render_sampul(sb, sampul, folder):
    props = folder / "sampul_props.json"
    props.write_text(json.dumps({**sb, "sampul": sampul}, ensure_ascii=False), encoding="utf-8")
    png, jpg = folder / "sampul.png", folder / "sampul.jpg"
    gl = f" --gl={ANIMASI_GL}" if ANIMASI_GL else ""
    if ANIMASI_BROWSER:
        gl += f' --browser-executable="{ANIMASI_BROWSER}"'
    subprocess.run(f'npx remotion still src/index.js Sampul "{png}" --frame=20 --props="{props}" --log=error{gl}',
                   shell=True, cwd=ANIMASI_DIR, check=True)
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(png), "-q:v", "3", str(jpg)], check=True)
    png.unlink(missing_ok=True)
    return jpg


GAYA_BANDING = ["kartun", "komik", "storybook", "anime", "sinema", "claymation", "low_poly", "relief", "cetak_biru",
                "atlas", "pixel_art", "animasi_2d", "berkas_kasus", "stickman", "hibrida"]


def render_perbandingan(sb, sampul, folder):
    """Adegan sampul dirender dalam gaya video + 3 gaya lain (berganti-ganti tiap video) sebagai referensi."""
    utama = sb.get("gaya") or "hibrida"
    lain = [g for g in GAYA_BANDING if g != utama]
    mulai = sum(map(ord, folder.name)) % len(lain)
    pilih = [utama] + [lain[(mulai + i * 4) % len(lain)] for i in range(3)]
    gl = f" --gl={ANIMASI_GL}" if ANIMASI_GL else ""
    if ANIMASI_BROWSER:
        gl += f' --browser-executable="{ANIMASI_BROWSER}"'
    potong = []
    for i, g in enumerate(pilih):
        props = folder / f"banding_{i}.json"
        props.write_text(json.dumps({**sb, "sampul": sampul, "cuplikan": g}, ensure_ascii=False), encoding="utf-8")
        png = folder / f"banding_{i}.png"
        subprocess.run(f'npx remotion still src/index.js Sampul "{png}" --frame=20 --scale=0.5 --props="{props}" --log=error{gl}',
                       shell=True, cwd=ANIMASI_DIR, check=True)
        props.unlink(missing_ok=True)
        potong.append(png)
    jpg = folder / "perbandingan_gaya.jpg"
    masuk = sum((["-i", str(f)] for f in potong), [])
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *masuk, "-filter_complex", f"hstack=inputs={len(potong)}",
                    "-q:v", "4", str(jpg)], check=True)
    for f in potong:
        f.unlink(missing_ok=True)
    return jpg, pilih


def jam_taipei(jam_wib):
    m = re.match(r"\s*(\d{1,2})[.:](\d{2})", str(jam_wib or ""))
    return f"{(int(m.group(1)) + 1) % 24:02d}:{m.group(2)}" if m else ""


def buat_paket(paket, sb, folder):
    """Tulis paket_upload.txt (siap salin) + sampul.jpg. Kembalikan (teks ringkas, [lampiran])."""
    yt, tt = paket.get("youtube") or {}, paket.get("tiktok") or {}
    desk = str(yt.get("deskripsi") or "").strip()
    sumber = [s for s in (paket.get("sumber") or []) if str(s).strip()]
    kredit = kredit_model(sb) if sb else []
    if sumber:
        desk += "\n\nSumber:\n" + "\n".join(f"- {s}" for s in sumber)
    if kredit:
        desk += "\n\nKredit model 3D:\n" + "\n".join(f"- {k}" for k in kredit)
    jd = paket.get("jadwal") or {}
    tpe = jam_taipei(jd.get("jam_wib"))
    garis = "-" * 40
    isi = [
        "PAKET UPLOAD", garis,
        f"File video : video.mp4", f"Sampul     : sampul.jpg" if sb else "Sampul     : (tidak ada storyboard)",
        f"Jadwal     : {jd.get('hari', '')} {jd.get('jam_wib', '')} WIB" + (f" ({tpe} waktu Taiwan)" if tpe else ""),
        f"Alasan     : {jd.get('alasan', '')}", "",
        "=== YOUTUBE SHORTS ===", "Judul:", str(yt.get("judul") or ""), "",
        "Opsi judul lain:", *[f"- {j}" for j in (yt.get("opsi_judul") or [])], "",
        "Deskripsi:", desk, "",
        "Tag (pisahkan dengan koma):", ", ".join(str(t).lstrip("#") for t in (yt.get("tag") or [])), "",
        "=== TIKTOK ===", "Caption:", str(tt.get("caption") or ""), "",
        "=== KOMENTAR SEMATAN (dua platform) ===", str(paket.get("komentar_sematan") or ""), "",
        "=== CEK DULU SEBELUM UPLOAD ===", str(paket.get("catatan") or "-"),
        "- Tonton videonya sampai habis; pastikan fakta & sumber benar.",
        "- Animasi kartun + suara AI: centang label konten AI kalau platform memintanya.",
    ]
    txt = folder / "paket_upload.txt"
    txt.write_text("\n".join(isi), encoding="utf-8")
    (folder / "paket.json").write_text(json.dumps({**paket, "deskripsi_final": desk}, ensure_ascii=False, indent=2), encoding="utf-8")
    lamp = []
    if sb and ANIMASI_AKTIF and paket.get("sampul"):
        try:
            jpg = render_sampul(sb, paket["sampul"], folder)
            f = lampiran(jpg, "image/jpeg")
            if f:
                lamp.append({**f, "nama": f"{folder.name.rsplit(' (', 1)[0]} - sampul.jpg", "label": "Sampul"})
        except Exception as e:
            print(f"  ! Sampul gagal dirender: {e}")
        try:
            jpg, gaya_banding = render_perbandingan(sb, paket["sampul"], folder)
            f = lampiran(jpg, "image/jpeg")
            if f:
                lamp.append({**f, "nama": f"{folder.name.rsplit(' (', 1)[0]} - perbandingan gaya.jpg", "label": "Perbandingan gaya"})
        except Exception as e:
            print(f"  ! Perbandingan gaya gagal dirender: {e}")
    f = lampiran(txt, "text/plain")
    if f:
        lamp.append({**f, "nama": f"{folder.name.rsplit(' (', 1)[0]} - paket upload.txt", "label": "Paket upload"})
    ringkas = f"Paket upload siap: \"{yt.get('judul', '')}\" · jadwal {jd.get('hari', '')} {jd.get('jam_wib', '')} WIB"
    return ringkas, lamp


# ---------------- aset 3D baru (Claude Code) ----------------

def katalog_lokal():
    """Semua nama aset yang sudah bisa dipakai: bawaan template, model .glb, dan aset buatan Claude Code."""
    src = ANIMASI_DIR / "src"
    kat = {"properti": set(), "latar": set(), "karakter": set(), "model": set()}
    try:
        k = json.loads((src / "katalog.json").read_text(encoding="utf-8"))
        kat["properti"] |= set(k.get("properti", []))
        kat["latar"] |= set(k.get("latar", []))
    except Exception:
        pass
    try:
        for nama, v in json.loads((src / "model.json").read_text(encoding="utf-8")).items():
            if isinstance(v, dict) and v.get("file") and (ANIMASI_DIR / "public" / v["file"]).exists():
                kat["model"].add(nama)
                if v.get("jenis") == "properti":
                    kat["properti"].add(nama)
    except Exception:
        pass
    for nama, meta in aset_buatan().items():
        kat.setdefault(meta["jenis"], set()).add(nama)
    return kat


# ---- mesin 2D ----
PROPERTI_2D = {"truk", "truk_sampah", "mobil", "motor", "kantong_sampah", "tong_sampah", "meja", "kursi", "papan", "gelas", "boba",
               "piring", "makanan", "hp", "buku", "pohon", "kotak", "kardus", "uang"}
LATAR_2D = {"jalan", "kota", "taman", "ruangan", "kamar", "kelas"}
GAYA_3D_SAJA = {"cetak_biru", "claymation", "low_poly", "relief", "pixel_art", "standar", "hibrida"}


def aset_buatan_2d():
    """Baca meta dari src/aset2d/*.jsx (aset vektor 2D buatan Claude Code)."""
    hasil = {}
    for f in sorted((ANIMASI_DIR / "src" / "aset2d").glob("*.jsx")):
        teks = f.read_text(encoding="utf-8", errors="ignore")
        jenis = re.search(r"jenis:\s*['\"](properti|latar)['\"]", teks)
        ket = re.search(r"keterangan:\s*['\"]([^'\"]*)['\"]", teks)
        hasil[f.stem] = {"jenis": jenis.group(1) if jenis else "properti", "keterangan": ket.group(1) if ket else ""}
    return hasil


def mesin_adegan(a, sb):
    g = a.get("gaya") or sb.get("gaya")
    return "3d" if g in GAYA_3D_SAJA else (a.get("mesin") or sb.get("mesin") or "3d")


def aset_buatan():
    """Baca meta dari src/aset/*.jsx (dibuat Claude Code)."""
    hasil = {}
    for f in sorted((ANIMASI_DIR / "src" / "aset").glob("*.jsx")):
        teks = f.read_text(encoding="utf-8", errors="ignore")
        jenis = re.search(r"jenis:\s*['\"](properti|karakter|latar)['\"]", teks)
        ket = re.search(r"keterangan:\s*['\"]([^'\"]*)['\"]", teks)
        hasil[f.stem] = {"jenis": jenis.group(1) if jenis else "properti", "keterangan": ket.group(1) if ket else ""}
    return hasil


def aset_kurang(sb, lewati=()):
    """Nama aset di storyboard yang belum ada di laptop → daftar pengajuan."""
    kat = katalog_lokal()
    ket = {a.get("nama"): a for a in (sb.get("aset_baru") or []) if isinstance(a, dict)}
    kurang = {}

    def catat(nama, jenis):
        dua = nama.startswith("[2D] ")
        nama = nama[5:] if dua else nama
        if nama and nama not in lewati and nama not in kurang:
            a = ket.get(nama, {})
            kurang[nama] = {"nama": nama, "jenis": a.get("jenis") or jenis,
                            "keterangan": ("[2D] " if dua else "") + a.get("keterangan", "")}

    a2 = aset_buatan_2d()
    kat2 = {"latar": LATAR_2D | {k for k, v in a2.items() if v["jenis"] == "latar"},
            "properti": PROPERTI_2D | {k for k, v in a2.items() if v["jenis"] == "properti"}}
    ada3d = False
    for a in sb.get("adegan", []):
        dua = mesin_adegan(a, sb) == "2d"
        ada3d = ada3d or not dua
        kk = kat2 if dua else kat
        awal = "[2D] " if dua else ""
        if a.get("latar") and a["latar"] not in kk["latar"]:
            catat(awal + a["latar"], "latar")
        for p in a.get("properti", []) or []:
            if p.get("jenis") and p["jenis"] not in kk["properti"]:
                catat(awal + p["jenis"], "properti")
    for cfg in ((sb.get("karakter") or {}).values() if ada3d else []):
        if isinstance(cfg, dict):
            if cfg.get("aset") and cfg["aset"] not in kat["karakter"]:
                catat(cfg["aset"], "karakter")
            if cfg.get("model") and cfg["model"] not in kat["model"]:
                catat(cfg["model"], "karakter")
    return list(kurang.values())[:5]


PANDUAN_ASET = """Kamu bekerja di proyek Remotion + react-three-fiber (folder ini). Tugasmu: buat SATU aset 3D baru untuk video animasi.

ASET YANG DIMINTA
- nama file  : src/aset/{nama}.jsx
- jenis      : {jenis}
- keterangan : {keterangan}
- catatan pemilik: {catatan}
- gaya gambar video: {gaya} (gaya diterapkan otomatis, kamu cukup pakai warna dasar yang jelas)

ATURAN WAJIB
1. Buat HANYA file src/aset/{nama}.jsx. Jangan ubah file lain, jangan pasang paket npm, jangan unduh apa pun.
2. Isi file:
   export const meta = {{ nama: '{nama}', jenis: '{jenis}', keterangan: '<ringkas>', ukuran: <ukuran terbesar dalam meter> }};
   export default function <NamaKomponen>(props) {{ return <group>...</group>; }}
3. Bangun dari bentuk dasar three.js (boxGeometry, cylinderGeometry, sphereGeometry, coneGeometry, torusGeometry, capsuleGeometry,
   latheGeometry, extrudeGeometry dengan bevel, tubeGeometry untuk pipa/kabel/tali). Material: meshStandardMaterial (atur roughness &
   metalness: logam mengilap, kayu/kain kasar, kaca agak transparan) atau meshLambertMaterial; emissive untuk lampu/api/layar.
   Tanpa tekstur/file luar dan jangan pakai instancedMesh (gaya gambar mengganti material per mesh).
4. Satuan meter. Manusia di proyek ini tingginya 1,75 m, jadi buat ukuran yang masuk akal di samping manusia
   (benda sangat besar seperti gedung/kapal boleh dikecilkan supaya tetap muat layar, maks ~6 m).
5. Alas benda di y = 0, pusat di x = 0, z = 0.
6. Animasi HARUS deterministik dari props.frame (dan props.fps): dilarang Math.random, Date, useFrame, setTimeout.
   Contoh: const goyang = Math.sin((props.frame || 0) / 15) * 0.05;
7. BUAT SEDETAIL MUNGKIN. Aset ini dipakai di gaya Hibrida (latar 3D sinematik) jadi harus terlihat kaya, bukan kotak polos:
   - Tiga lapis bentuk: bentuk utama (siluet yang langsung dikenali) → bentuk kedua (panel, rangka, pintu, jendela, roda, atap,
     pegangan, kaki) → detail kecil (baut, paku keling, engsel, sambungan papan, kabel, retakan, noda/lumut, label, tetesan, kerikil).
   - Hindari permukaan datar yang luas: pecah dengan papan/bata/ubin bervariasi, tepi dibevel atau diberi lis, sudut aus.
   - Variasi warna: 3-6 nada untuk tiap bahan (mis. kayu terang/gelap/lapuk) supaya tidak terlihat plastik; jangan satu warna rata.
   - Pengulangan (bata, papan, genteng, rel, batu) dibuat dengan perulangan .map() dan variasi kecil yang DETERMINISTIK
     (pakai fungsi acak berbenih dari indeks, mis. const acak = (i) => (Math.sin(i * 12.9898) * 43758.5453) % 1), bukan Math.random.
   - Benda hidup sedikit: asap/uap, kerlip lampu, bendera/kain berkibar, air bergoyang, roda berputar saat bergerak (semua dari props.frame).
   - Latar: buat kedalaman 3 lapis (depan di tepi kiri/kanan, tengah, belakang sampai z -25) + benda pendukung yang bercerita
     (alat, peti, tong, rambu, tanaman, lampu gantung), tetap kosongkan area tengah untuk tokoh. Siluet jauh boleh lebih sederhana.
   - TIDAK ADA BATAS jumlah mesh, baris kode, ukuran file, atau token: buat semaksimal mungkin. Ratusan sampai ribuan mesh dan
     ribuan baris boleh. Kelompokkan dengan <group> + komentar per bagian (boleh pakai fungsi/komponen bantu di file yang sama).
   - Satu-satunya pantangan: geometri yang sama sekali tak terlihat kamera. Segmen geometri boleh tinggi (silinder 24-48, bola 32x24).
8. ACUAN DUNIA NYATA (WAJIB): bangun aset berdasarkan benda/tempat yang ada di dunia nyata. Pikirkan dulu rupa aslinya
   (ukuran sebenarnya dalam meter, bahan, warna khas, bagian-bagian & cara dirakit, tulisan/tanda yang biasa ada, keausan), lalu
   tiru proporsi dan susunannya setepat mungkin. Contoh: rak minimarket = rak gondola baja ±2 m dengan 4-5 tingkat, strip label harga
   kuning di tiap tepi, produk berjajar rapat beragam ukuran; kasir = meja L dengan mesin kasir, layar pelanggan, pemindai, rak
   permen, kantong plastik. Jangan pakai logo/merek dagang asli (buat merek fiktif). Bebas berkreasi menambah detail yang masuk akal.

PROPS YANG DITERIMA
- properti: {{ warna, malam, frame, fps, durasi, bergerak }}. Bagian depan/arah jalan benda menghadap sumbu +X (kanan layar).
- karakter: {{ aksi, ekspresi, bergerak, frame, fps, durasi, warna }}. Berdiri di y=0, wajah menghadap +Z (ke kamera).
  aksi bisa: diam, bicara, jalan, lari, kaget, lompat, sedih, menunjuk, melambai, berpikir, tertawa, duduk. Saat bergerak=true
  ayunkan kaki/tubuh; minimal bedakan diam, bicara (mulut/kepala bergerak), jalan/lari.
- latar: {{ malam, waktu, frame }}. Latar penuh: tanah/lantai lebar (~40 x 30 m) di y=0 dan elemen latar di z < -2 serta di kiri/kanan
  (x antara -8 dan 8), area tengah x -3..3, z -1..2 harus KOSONG untuk tokoh. Langit sudah dari sistem, jangan buat langit.
  Latar tertutup (gua, tambang, aula, ruang kapal) tambahkan meta.langit: '<warna gelap>' supaya warna langit/kabut ikut gelap,
  dan buat atap/dinding lengkap. Lihat src/Latar.jsx serta contoh detail: src/aset/terowongan_tambang.jsx, dek_kapal.jsx, aula_kerajaan.jsx.

CONTOH YANG SUDAH JADI: standar detail yang diharapkan ada di src/aset/aula_kerajaan.jsx, dek_kapal.jsx, terowongan_tambang.jsx
(latar). Contoh properti sederhana (versi lama, JANGAN sepolos ini): src/aset/kapal_laut.jsx.

CEK HASIL (wajib sebelum selesai)
Jalankan dua sudut (pratinjau berputar pelan):
  npx remotion still src/index.js Pratinjau .aset_pratinjau.png --frame=5 --props={props_pratinjau} --scale=0.5{gl}
  npx remotion still src/index.js Pratinjau .aset_pratinjau2.png --frame=45 --props={props_pratinjau} --scale=0.5{gl}
lalu buka kedua gambar dengan Read dan nilai jujur seperti art director:
  (a) bentuknya langsung dikenali sesuai keterangan, (b) proporsi wajar di samping manusia 1,75 m, (c) tidak ada bagian melayang/tembus,
  (d) CUKUP DETAIL: ada lapis bentuk kedua & detail kecil, warna bervariasi, tidak ada bidang polos besar.
Kalau salah satu belum terpenuhi, tambah/perbaiki lalu cek lagi (sampai 10 putaran). Jangan berhenti di versi pertama kalau masih polos;
selama masih ada detail nyata yang bisa ditambahkan, tambahkan (e) MIRIP BENDA NYATA-nya.
Di akhir, tulis ringkasan 2-3 kalimat: apa yang kamu buat, detail apa saja yang ditambahkan, dan bagian mana yang bergerak.
"""


PANDUAN_ASET_2D = """Kamu bekerja di proyek Remotion (folder ini). Tugasmu: buat SATU aset VEKTOR 2D baru untuk video animasi mesin 2D.

ASET YANG DIMINTA
- nama file  : src/aset2d/{nama}.jsx
- jenis      : {jenis}
- keterangan : {keterangan}
- catatan pemilik: {catatan}

ATURAN WAJIB
1. Buat HANYA file src/aset2d/{nama}.jsx. Jangan ubah file lain, jangan pasang paket npm, jangan unduh apa pun.
2. Isi file:
   export const meta = {{ nama: '{nama}', jenis: '{jenis}', keterangan: '<ringkas>' }};
   export default function <NamaKomponen>(props) {{ return <g>...</g>; }}
3. Gaya WAJIB sama dengan tokoh Raka & Pijar: vektor datar, warna cerah solid, garis tepi stroke="#2a2140" strokeWidth 6
   (detail kecil 4-5), strokeLinejoin="round", sudut membulat. Pakai elemen SVG biasa (rect, circle, ellipse, path, polygon).
   Tanpa gradien rumit, tanpa gambar/teks dari luar.
4. Satuan piksel dunia. Raka setinggi ~560 px. Properti: titik (0,0) = tengah BAWAH benda (berdiri di tanah), benda ke atas
   (y negatif). Benda besar (gedung, kapal, gunung) maks ~900 px tinggi. Bagian depan/arah jalan menghadap ke kanan (+x).
   Latar: gambar dunia selebar x -2000..3200 dan y -800..2600; tanah/lantai di y = 1500 (tokoh berdiri di sana), area tengah
   x 0..1080 dekat y 900..1500 jangan dipenuhi benda besar. Langit sudah dari sistem untuk latar luar ruang (jangan gambar langit
   kalau latarnya di luar ruangan; untuk dalam ruangan gambar dinding penuh).
5. props: properti {{ warna, frame, durasi, bergerak }}; latar {{ waktu, malam, frame }}. Animasi HARUS deterministik dari
   props.frame (30 fps): dilarang Math.random, Date, setTimeout, state.
6. Buat SEDETAIL MUNGKIN berdasarkan rupa benda/tempat di dunia nyata (bagian-bagian, tulisan, pola, keausan), tanpa batas jumlah
   elemen atau baris; tetap gaya vektor datar yang rapi. Jangan pakai logo/merek dagang asli.

CONTOH YANG SUDAH JADI: src/aset2d/gunung_berapi.jsx dan properti bawaan di src/Dunia2D.jsx (objek P) serta latar LATAR2D.

CEK HASIL (wajib sebelum selesai)
Jalankan:  npx remotion still src/index.js Pratinjau2D .aset_pratinjau.png --frame=15 --props={props_pratinjau} --scale=0.5{gl}
lalu buka gambar .aset_pratinjau.png dengan Read dan periksa bentuknya mirip keterangan, ukurannya wajar di samping Raka,
garisnya konsisten. Kalau ada error atau hasil jelek, perbaiki file lalu cek lagi (maksimal 3 kali).
Di akhir, tulis ringkasan 2-3 kalimat: apa yang kamu buat dan bagian mana yang bergerak.
"""


def buat_aset(job):
    """Jalankan Claude Code CLI di folder animasi untuk membuat satu aset, lalu render pratinjau."""
    nama = re.sub(r"[^a-z0-9_]", "_", job["nama"].lower()).strip("_")
    siapkan_animasi()
    dua = str(job.get("keterangan") or "").startswith("[2D]")
    folder_aset = "aset2d" if dua else "aset"
    komposisi = "Pratinjau2D" if dua else "Pratinjau"
    (ANIMASI_DIR / "src" / folder_aset).mkdir(exist_ok=True)
    props_pratinjau = json.dumps(json.dumps({"nama": nama}, separators=(",", ":")))  # sudah ber-tanda kutip untuk shell
    gl = f" --gl={ANIMASI_GL}" if ANIMASI_GL else ""
    if ANIMASI_BROWSER:
        gl += f' --browser-executable="{ANIMASI_BROWSER}"'
    perintah = (PANDUAN_ASET_2D if dua else PANDUAN_ASET).format(nama=nama, jenis=job.get("jenis") or "properti", keterangan=job.get("keterangan") or "-",
                                   catatan=job.get("catatan") or "-", gaya=job.get("gaya") or "otomatis",
                                   props_pratinjau=props_pratinjau, gl=gl)
    (ANIMASI_DIR / ".aset_permintaan.md").write_text(perintah, encoding="utf-8")
    cmd = [CLAUDE_CODE, "-p", "Baca file .aset_permintaan.md lalu kerjakan semua instruksinya sampai selesai.",
           "--permission-mode", "acceptEdits",
           "--tools", "Read,Write,Edit,Glob,Grep,Bash",
           "--allowedTools", "Read", "Write", "Edit", "Glob", "Grep", "Bash(npx remotion still *)",
           "--max-turns", "250" if not dua else "150", "--output-format", "text"]
    if CLAUDE_MODEL:
        cmd += ["--model", CLAUDE_MODEL]
    print(f"  … Claude Code membuat aset '{nama}' (bisa beberapa menit)…")
    r = subprocess.run(cmd, cwd=ANIMASI_DIR, capture_output=True, text=True, encoding="utf-8", errors="ignore",
                       timeout=CLAUDE_BATAS_MENIT * 60)
    ringkas = (r.stdout or "").strip()[-1500:] or (r.stderr or "").strip()[-800:]
    file = ANIMASI_DIR / "src" / folder_aset / f"{nama}.jsx"
    if not file.exists():
        raise RuntimeError(f"Claude Code tidak membuat {file.name}. Keluaran: {ringkas[-600:]}")
    # Pratinjau final dibuat worker sendiri (pastikan aset benar-benar bisa dirender)
    png = HASIL / "aset" / f"{nama}.png"
    png.parent.mkdir(parents=True, exist_ok=True)
    cek = subprocess.run(f'npx remotion still src/index.js {komposisi} "{png}" --frame=15 --props={props_pratinjau} --scale=0.5 --log=error{gl}',
                         shell=True, cwd=ANIMASI_DIR, capture_output=True, text=True, encoding="utf-8", errors="ignore")
    if cek.returncode != 0 or not png.exists():
        rusak = file.with_suffix(".jsx.rusak")
        file.replace(rusak)   # jangan sampai merusak render video lain
        raise RuntimeError(f"Aset tidak bisa dirender, disimpan sebagai {rusak.name}: {(cek.stderr or cek.stdout)[-500:]}")
    return ringkas, png


CLAUDE_TEKS_MENIT = 30   # batas waktu satu langkah teks (storyboard dll.) yang dikerjakan Claude Code


ISTIRAHAT_CLAUDE = 0.0   # waktu (epoch) sampai Claude boleh dipakai lagi setelah limit habis


def atur_istirahat(teks):
    """Baca 'resets 10:30pm' dari pesan limit → jangan pakai Claude sampai jam itu (cadangan: 20 menit)."""
    global ISTIRAHAT_CLAUDE
    sampai = time.time() + 5 * 60   # tanpa jam reset jelas (mis. server sibuk) → cukup jeda 5 menit
    m = re.search(r"resets?\s+(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)", teks or "", re.I)
    if m:
        import datetime as _dt
        j = int(m.group(1)) % 12 + (12 if m.group(3).lower() == "pm" else 0)
        now = _dt.datetime.now()
        t = now.replace(hour=j, minute=int(m.group(2) or 0), second=0, microsecond=0)
        if t <= now:
            t += _dt.timedelta(days=1)
        if t.timestamp() - time.time() < 6 * 3600:   # limit Claude reset ≤5 jam; jam yang sudah lewat → anggap sudah reset
            sampai = t.timestamp() + 60
    if sampai > ISTIRAHAT_CLAUDE:
        ISTIRAHAT_CLAUDE = sampai
        globals()["_CEK_LIMIT_TERAKHIR"] = time.time()
        alasan = POLA_LIMIT.search(teks or "")
        cuplik = (teks or "")[max(0, alasan.start() - 60):alasan.end() + 60] if alasan else (teks or "")[-120:]
        print(f"  ⏸ Claude istirahat sampai {time.strftime('%H:%M', time.localtime(sampai))} — pesan Claude: {' '.join(cuplik.split())}")


_CEK_LIMIT_TERAKHIR = 0.0


def claude_istirahat():
    """Sedang istirahat karena limit? Tiap 10 menit dicek pakai pesan super pendek —
    kalau limit sudah dipulihkan lebih awal (mis. reset manual), langsung lanjut kerja."""
    global ISTIRAHAT_CLAUDE, _CEK_LIMIT_TERAKHIR
    if time.time() >= ISTIRAHAT_CLAUDE:
        return False
    if time.time() - _CEK_LIMIT_TERAKHIR < 10 * 60:
        return True
    _CEK_LIMIT_TERAKHIR = time.time()
    try:
        r = subprocess.run([CLAUDE_CODE, "-p", "Balas satu kata: OK", "--max-turns", "1", "--tools", ""],
                           capture_output=True, text=True, encoding="utf-8", errors="ignore", timeout=120)
        keluar = (r.stdout or "") + (r.stderr or "")
        if r.returncode == 0 and not POLA_LIMIT.search(keluar):
            ISTIRAHAT_CLAUDE = 0.0
            print("  ▶ Limit Claude sudah pulih — lanjut kerja")
            return False
    except Exception:
        pass
    return True


POLA_LIMIT = re.compile(r"usage limit|limit reached|rate.?limit|hit your (?:usage )?limit|out of (?:extra )?usage|"
                        r"session limit|weekly limit|5-hour limit|quota|overloaded|resets? (?:at|in) ", re.I)


TOKOH_CHANNEL = {"raka", "raka_tudung", "pijar", "sekar", "bimo", "ratna", "darto", "oyen"}
ALIAS_TOKOH = {"bu_ratna": "ratna", "pak_darto": "darto"}


def rapikan_tokoh(sb):
    """Tokoh channel (Raka, Pijar, dll.) WAJIB tampil dengan desain resminya. Kalau storyboard hanya memberi
    warna baju tanpa "tokoh", renderer menggambar figuran polos — jadi di sini dipasang "tokoh" otomatis."""
    kar = sb.get("karakter") if isinstance(sb.get("karakter"), dict) else {}
    ids = set(kar)
    for a in sb.get("adegan", []):
        for c in a.get("karakter", []) or []:
            if isinstance(c, dict) and c.get("id"):
                ids.add(c["id"])
    for i in ids:
        nama = ALIAS_TOKOH.get(str(i).lower(), str(i).lower())
        cfg = kar.get(i) if isinstance(kar.get(i), dict) else {}
        if cfg.get("tokoh") or cfg.get("aset") or cfg.get("model"):
            continue
        if nama in TOKOH_CHANNEL:
            # pertahankan kostum bila ada, buang warna baju (desain resmi punya warnanya sendiri)
            kar[i] = {k: v for k, v in cfg.items() if k in ("kostum", "tinggi")} | {"tokoh": nama}
    sb["karakter"] = kar


# Permukaan tempat benda kecil diletakkan: tinggi permukaan (m) & setengah ukuran tapak (x, z)
ALAS = {"kasur": (0.5, 1.05, 0.6), "meja": (0.79, 0.7, 0.4), "kursi": (0.47, 0.25, 0.25), "meja_kasir": (0.9, 0.7, 0.35)}
# Benda yang selalu berdiri di lantai / melayang sendiri (tidak ditumpuk)
TIDAK_DITUMPUK = ("papan", "label_harga", "rak", "kulkas", "lemari", "pohon", "truk", "mobil", "motor", "kasir",
                  "ikon_", "diagram", "grafik", "gelembung", "awan", "kilat", "tanda_", "siluet", "jendela", "lampu_sirene")
# Tinggi label di atas benda kecil (relatif titik dasar benda)
LABEL_Y = {"gelas": 0.55, "boba": 0.55, "buku": 0.45, "hp": 0.5, "piring": 0.45, "makanan": 0.45, "uang": 0.4,
           "kotak": 0.85, "kardus": 0.85, "jam_weker": 0.5, "susu_karton": 0.6, "kaleng_makanan": 0.5}


def rapikan_benda(sb):
    """Benda kecil yang berdiri di atas kasur/meja diangkat ke permukaannya (bukan tenggelam ke lantai),
    dan label tulisan yang berdekatan dikecilkan + dibuat berundak supaya tidak saling tumpuk."""
    for a in sb.get("adegan", []):
        ps = [p for p in (a.get("properti") or []) if isinstance(p, dict) and p.get("jenis")]
        alas = [p for p in ps if p["jenis"] in ALAS]
        for p in ps:
            j = p["jenis"]
            if j in ALAS or p.get("y") is not None or any(j.startswith(t) for t in TIDAK_DITUMPUK):
                continue
            px, pz = float(p.get("x") or 0), float(p.get("z") or 0)
            for b in alas:
                h, hx, hz = ALAS[b["jenis"]]
                if b.get("hadap") in ("depan", "belakang"):
                    hx, hz = hz, hx
                sk = float(b.get("skala") or 1)
                if abs(px - float(b.get("x") or 0)) <= hx * sk and abs(pz - float(b.get("z") or 0)) <= hz * sk:
                    p["y"] = round(h * sk, 2)
                    break
        # label: lebar sesuai panjang teks; yang berdekatan dibuat berundak
        lab = sorted([p for p in ps if p.get("teks") and p["jenis"] not in ("rak", "rak_minimarket", "label_harga", "kasir", "papan")],
                     key=lambda p: float(p.get("x") or 0))
        for p in lab:
            n = len(str(p["teks"]))
            p.setdefault("teks_lebar", round(min(1.2, 0.22 + 0.075 * n), 2))
            p.setdefault("teks_tinggi", 0.3)
            p.setdefault("teks_y", LABEL_Y.get(p["jenis"], 1.6))
        for k in range(1, len(lab)):
            a1, a2 = lab[k - 1], lab[k]
            jarak = abs(float(a2.get("x") or 0) - float(a1.get("x") or 0))
            if jarak < (a1["teks_lebar"] + a2["teks_lebar"]) / 2 + 0.05:
                ya = float(a1.get("y") or 0) + a1["teks_y"]
                yb = float(a2.get("y") or 0) + a2["teks_y"]
                if abs(ya - yb) < 0.36:
                    a2["teks_y"] = round(a2["teks_y"] + (ya + 0.38 - yb), 2)


def satu_putaran_claude():
    """Langkah teks yang dirutekan ke "claude:<model>" (mis. Studio Animasi) dikerjakan Claude Code memakai langganan Claude."""
    if not CLAUDE_CODE or claude_istirahat():
        return False
    job = api("jobClaude").get("job")
    if not job:
        return False
    model = (job.get("model") or "").strip()
    print(f"→ {job['divisi']} untuk tugas {job['id_tugas']} (Claude Code{' ' + model if model else ''})")
    try:
        prompt = (job.get("system") or "") + "\n\n=== TUGAS & HASIL DIVISI SEBELUMNYA ===\n" + (job.get("user") or "") + \
            "\n\nJawab langsung dengan hasil kerjamu persis sesuai format yang diminta di atas (tanpa basa-basi, tanpa memakai alat)."
        cmd = [CLAUDE_CODE, "-p", "Kerjakan semua instruksi pada teks input ini dan balas hanya dengan hasilnya.",
               "--output-format", "text", "--max-turns", "3", "--tools", ""]
        if model and model not in ("claude", "langganan", "default"):
            cmd += ["--model", model]
        r = subprocess.run(cmd, input=prompt, capture_output=True, text=True, encoding="utf-8", errors="ignore",
                           cwd=str(Path(__file__).parent), timeout=CLAUDE_TEKS_MENIT * 60)
        teks = (r.stdout or "").strip()
        semua = (teks + "\n" + (r.stderr or "")).strip()
        # Token/limit Claude habis → kadang keluar kode 0 dengan teks pendek, jadi cek isinya juga
        if (r.returncode != 0 or len(teks) < 500) and POLA_LIMIT.search(semua):
            print(f"  ⏸ token Claude habis — langkah ditahan, dicoba lagi nanti (maks 5 jam lalu pindah ke AI cadangan)")
            atur_istirahat(semua)
            api("claudeTunda", id=job["id"], alasan=semua[-300:])
            return True
        if r.returncode != 0 or len(teks) < 50:
            raise RuntimeError(f"Claude Code gagal: {semua[-400:]}")
        api("claudeSelesai", id=job["id"], output=teks, model="claude:" + (model or "langganan"))
        print("  ✓ selesai")
    except subprocess.TimeoutExpired:
        print("  ✗ Claude Code kelamaan — dipindah ke AI cadangan")
        api("claudeTunda", id=job["id"], alasan="timeout", langsung=True)
    except Exception as e:
        print(f"  ✗ {e} — dipindah ke AI cadangan")
        api("claudeTunda", id=job["id"], alasan=str(e)[-300:], langsung=True)
    return True


def satu_putaran_aset():
    if not (CLAUDE_CODE and ANIMASI_AKTIF) or claude_istirahat():
        return False
    job = api("jobAset").get("job")
    if not job:
        return False
    print(f"→ ASET '{job['nama']}' ({job.get('jenis')})")
    try:
        ringkas, png = buat_aset(job)
        api("asetSelesai", id=job["id"], catatan=ringkas, file=lampiran(png, "image/png"))
        kirim_daftar_model()
        print("  ✓ aset selesai")
    except Exception as e:
        if POLA_LIMIT.search(str(e)):
            # token habis → aset ditahan, dibuat lagi setelah limit reset (maks 5 jam, lalu video jalan tanpa aset ini)
            atur_istirahat(str(e))
            api("asetTunda", id=job["id"], alasan=str(e)[-300:])
        else:
            print(f"  ✗ {e}")
            api("asetSelesai", id=job["id"], catatan=f"Gagal: {e}"[:1800], gagal=True)
    return True


def kirim_daftar_model():
    """Beri tahu Studio Animasi model .glb apa saja yang ada di laptop (animasi/src/model.json)."""
    f = ANIMASI_DIR / "src" / "model.json"
    try:
        daftar = json.loads(f.read_text(encoding="utf-8"))
        ringkas = {k: {"jenis": v.get("jenis"), "keterangan": v.get("keterangan", ""), "aksi": list((v.get("aksi") or {}).keys())}
                   for k, v in daftar.items() if isinstance(v, dict) and v.get("file")
                   and (ANIMASI_DIR / "public" / v["file"]).exists()}
        for nama, meta in aset_buatan().items():
            ringkas[nama] = {"jenis": meta["jenis"], "keterangan": meta["keterangan"], "aksi": [], "tipe": "aset"}
        for nama, meta in aset_buatan_2d().items():
            ringkas[nama] = {"jenis": meta["jenis"], "keterangan": meta["keterangan"], "aksi": [], "tipe": "aset2d"}
        ft = ANIMASI_DIR / "src" / "tokoh" / "daftar.json"
        if ft.exists():
            for nama, v in json.loads(ft.read_text(encoding="utf-8")).items():
                ringkas[nama] = {"jenis": "karakter", "keterangan": f"{v.get('nama', nama)}: {v.get('keterangan', '')}", "aksi": [], "tipe": "tokoh"}
        label = {"darto": "Pak Darto", "ratna": "Bu Ratna", "bimo": "Bimo", "sekar": "Sekar", "pijar": "Pijar", "oyen": "Oyen"}
        ringkas["_suara"] = [label.get(k, k.title()) for k, v in suara_tokoh().items() if v and k != "raka"]
        api("modelLaptop", model=ringkas)
        print(f"  Aset/model 3D terdaftar: {', '.join(ringkas) or '-'}")
    except Exception as e:
        print(f"  (Daftar model 3D tidak terkirim: {e})")


OUTRO_UCAPAN = "Follow biar nggak ketinggalan fakta berikutnya!"


def buat_branding():
    """Render intro & outro channel ke folder branding/. Outro diberi suara Pijar (ElevenLabs) kalau kuncinya ada."""
    siapkan_animasi()
    keluar = Path(__file__).parent / "branding"
    keluar.mkdir(exist_ok=True)
    audio = ANIMASI_DIR / "public" / "brand" / "audio"
    props = {"vo": False, "voDetik": 0}
    if kunci_eleven():
        try:
            suara = suara_tokoh().get("pijar") or ELEVEN_VOICE
            mp3, _ = eleven_tts(OUTRO_UCAPAN, suara)
            (audio / "outro_vo.mp3").write_bytes(mp3)
            props = {"vo": True, "voDetik": round(durasi_audio(audio / "outro_vo.mp3"), 2)}
            print(f"  ✓ Suara Pijar untuk outro ({props['voDetik']} detik)")
        except Exception as e:
            print(f"  ! Suara outro gagal, outro tetap dibuat dengan jingle saja: {e}")
    else:
        print("  ! Kunci ElevenLabs tidak ada, outro dibuat dengan jingle saja")
    f_props = keluar / "outro_props.json"
    f_props.write_text(json.dumps(props), encoding="utf-8")
    gl = f" --gl={ANIMASI_GL}" if ANIMASI_GL else ""
    if ANIMASI_BROWSER:
        gl += f' --browser-executable="{ANIMASI_BROWSER}"'
    for nama, extra in (("Intro", ""), ("Outro", f' --props="{f_props}"')):
        out = keluar / f"{nama.lower()}.mp4"
        print(f"  … Render {nama}")
        subprocess.run(f'npx remotion render src/index.js {nama} "{out}" --log=error{extra}{gl}', shell=True, cwd=ANIMASI_DIR, check=True)
    for nama in ("Profil", "Banner"):
        out = keluar / ("foto_profil.png" if nama == "Profil" else "banner_youtube.png")
        subprocess.run(f'npx remotion still src/index.js {nama} "{out}" --log=error{gl}', shell=True, cwd=ANIMASI_DIR, check=True)
    print(f"  ✓ Branding siap di {keluar}")


def pindah_hasil_lama():
    """Sekali jalan: pindahkan isi folder hasil lokal ke Google Drive, buang file antara animasi.mp4."""
    if HASIL == LOKAL_HASIL or not LOKAL_HASIL.exists():
        return
    lama = [d for d in LOKAL_HASIL.iterdir() if d.is_dir()]
    if not lama:
        return
    print(f"  … Memindahkan {len(lama)} folder hasil ke Google Drive ({HASIL})")
    for d in lama:
        try:
            (d / "animasi.mp4").unlink(missing_ok=True)
            tujuan = HASIL / d.name
            if tujuan.exists():
                for f in d.rglob("*"):
                    if f.is_file():
                        t = tujuan / f.relative_to(d)
                        t.parent.mkdir(parents=True, exist_ok=True)
                        if not t.exists():
                            shutil.move(str(f), str(t))
                shutil.rmtree(d, ignore_errors=True)
            else:
                shutil.move(str(d), str(tujuan))
        except Exception as e:
            print(f"  ! {d.name} gagal dipindah (dibiarkan di laptop): {e}")
    print("  ✓ Hasil lama sudah di Google Drive")


def main():
    if "TEMPEL" in WEBAPP_URL or "TEMPEL" in TOKEN:
        sys.exit("Isi WEBAPP_URL dan TOKEN di bagian PENGATURAN worker.py dulu.")
    HASIL.mkdir(parents=True, exist_ok=True)
    pindah_hasil_lama()
    rapikan_folder_lama()
    if "--suara" in sys.argv:
        return daftar_suara_eleven()
    if "--branding" in sys.argv:
        return buat_branding()
    sekali = "--sekali" in sys.argv
    print("Worker Lentera jalan. Ctrl+C untuk berhenti.")
    if ANIMASI_AKTIF:
        kirim_daftar_model()
        print(f"  Claude Code untuk aset baru: {CLAUDE_CODE or 'tidak ditemukan (aset baru tidak akan diajukan)'}")
    try:
        lepas = api("lepasKlaim").get("dilepas") or []
        if lepas:
            print(f"  Langkah yang ditinggal worker sebelumnya dikembalikan ke antrean: {', '.join(lepas)}")
    except Exception as e:
        print(f"  (cek langkah tertinggal gagal: {e})")
    while True:
        try:
            ada = satu_putaran() or satu_putaran_claude() or satu_putaran_aset()
        except Exception as e:
            print(f"Koneksi bermasalah: {e}")
            ada = False
        if sekali:
            break
        if not ada:
            time.sleep(JEDA)


if __name__ == "__main__":
    main()
