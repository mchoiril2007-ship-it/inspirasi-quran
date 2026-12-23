"""Karosel Instagram "Peta Surat" (1080x1350) sebagai artboard .dc.html untuk kanvas Design.
Pola yang disetujui pemilik (Des 2026, contoh Al-Fatihah): sampul = gambar Peta Surat asli dari naskah,
lalu satu slide per bagian peta (pasangan A/A', B/B', pusat surat, dst., mengikuti naskah), hubungan surat sebelum & sesudah,
penutup = Golden Sentence penutup + QR code ke halaman surat. Semua kalimat dikutip persis dari content/surat/<slug>.json.

usage: python3 scripts/karosel/peta.py <slug> <outdir/project> <blob_url_gambar_peta> <Prefix>
  -> <outdir>/<Prefix>1.dc.html ... dan mencetak jumlah slide."""
import json, re, sys, os, qrcode
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
slug, OUT, PETA, PFX = sys.argv[1:5]
D = json.load(open(f"{ROOT}/content/surat/{slug}.json"))
SUR = {}
for line in open(f"{ROOT}/data/surah.tsv", encoding="utf-8"):
    c = line.rstrip("\n").split("\t")
    if c and c[0].isdigit(): SUR[int(c[0])] = (c[1], c[2])
nomor = D.get("number") or next(n for n, (nm, ar) in SUR.items() if re.sub(r"[^a-z]", "", nm.lower()) == re.sub(r"[^a-z]", "", D["title"].split("Surat")[-1].lower()))
NAMA, ARAB = SUR[nomor]

# --- ambil materi ---
# Paragraf "Bagian-Bagian Surat" berawalan kunci huruf, mis. "A dan A': ...", "C di tengah: ...", "B (ayat 4): ...", "D di antara dua bagian: ..."
KUNCI = re.compile(r"^([A-Z]['’]?(?: dan [A-Z]['’]?)?)(?: \(ayat [^)]*\))?( di tengah| di antara[^:]*)?: (.*)$")
sec = sub = ""; bagian = []; hub = []; golden = []
for b in D["blocks"]:
    if b["type"] == "h2": sec, sub = b["text"], ""
    if b["type"] == "h3": sub = b["text"]
    t = b.get("text", "")
    if "Peta" in sec and sub.startswith("Hubungan") and b["type"] == "p": hub.append(t)
    if "Peta" in sec and sub.startswith("Bagian"):
        m = KUNCI.match(t) if b["type"] == "p" else None
        if m: bagian.append({"kunci": m.group(1).replace("’", "'"), "tengah": bool(m.group(2)) and "tengah" in m.group(2), "label": (m.group(2) or "").strip(), "teks": m.group(3), "li": []})
        elif b["type"] == "li" and bagian: bagian[-1]["li"].append(t)
    if b["type"] == "callout" and b.get("variant") == "golden": golden.append(t)
assert bagian and golden, "materi Peta Surat (Bagian-Bagian Surat / golden) tidak lengkap"
up = lambda s: s[:1].upper() + s[1:]

# --- kerangka slide (sama dengan karosel Al-Ikhlas / Al-Fatihah) ---
URL = f"https://inspirasi-quran.vercel.app/surat/{slug}"
q = qrcode.QRCode(border=0, error_correction=qrcode.constants.ERROR_CORRECT_M); q.add_data(URL); q.make(fit=True)
M = q.get_matrix(); n = len(M)
QR = (f'<svg width="200" height="200" viewBox="-2 -2 {n+4} {n+4}" role="img" aria-label="Kode QR ke halaman {NAMA}" shape-rendering="crispEdges">'
      f'<rect x="-2" y="-2" width="{n+4}" height="{n+4}" fill="#FFFFFF"></rect><path d="' + "".join(f"M{x} {y}h1v1h-1z" for y, r in enumerate(M) for x, v in enumerate(r) if v) + '" fill="#0A1A3F"></path></svg>')
N = 1 + len(bagian) + (1 if len(hub) >= 2 else 0) + 1
HEAD = '''<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Peta {nama} – Slide {i}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;family=Amiri:wght@400;700&amp;display=swap" rel="stylesheet">
<style>
body{{margin:0}}
a{{color:#1C3F8F}}a:hover{{color:#0A1A3F}}
</style>
</helmet>
'''
TAIL = '''</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1080,"height":1350}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
'''
def foot(i, dark=False):
    nav = f"{i} / {N}" + ("  ·  Geser →" if i < N else "")
    if dark:
        return f'<div style="display: flex; justify-content: space-between; align-items: center; height: 48px"><div style="display: flex; align-items: center; gap: 14px"><span style="font-size: 44px; line-height: 1; font-weight: 800; color: #FFFFFF">Q</span><span style="font-size: 26px; font-weight: 500; color: #C9D6F2">@quran.insp</span></div><span style="font-size: 26px; font-weight: 500; color: #C9D6F2">{nav}</span></div>\n'
    return f'<div style="display: flex; justify-content: space-between; align-items: center; height: 48px"><div style="display: flex; align-items: center; gap: 14px"><span style="font-size: 40px; line-height: 1; font-weight: 800; letter-spacing: -0.035em; background: linear-gradient(90deg, #0A1A3F 0%, #1C3F8F 100%); -webkit-background-clip: text; background-clip: text; color: transparent">Q</span><span style="font-size: 24px; font-weight: 500; color: #6E6E73">@quran.insp</span></div><span style="font-size: 24px; font-weight: 500; color: #86868B">{nav}</span></div>\n'
def wrap(i, bg, inner, dark=False):
    col = "#FFFFFF" if dark else "#1D1D1F"
    return (HEAD.format(i=i, nama=NAMA) + f'<div style="width: 1080px; height: 1350px; box-sizing: border-box; background: {bg}; font-family: Inter, -apple-system, sans-serif; color: {col}; padding: 72px 80px 64px; display: flex; flex-direction: column">\n'
            f'<div style="flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 40px">\n' + inner + '</div>\n' + foot(i, dark) + '</div>\n' + TAIL)
LBL = 'font-size: 26px; font-weight: 600; letter-spacing: 0.14em; color: #1C3F8F'
NAVY = "linear-gradient(180deg, #163478 0%, #0A1A3F 100%)"
def kartu(h, teks, gelap=False):
    bg, bd, tc = ("#163478", "#0A1A3F", "#FFFFFF") if gelap else ("#EEF1F8", "#163478", "#1D1D1F")
    return (f'<div style="position: relative; border: 3px solid {bd}; border-radius: 28px; background: {bg}; padding: 32px 36px 32px 100px">'
            f'<span style="position: absolute; left: 22px; top: 30px; min-width: 54px; height: 54px; box-sizing: border-box; padding: 0 8px; border-radius: 27px; background: #2A55B0; color: #FFFFFF; font-size: {(26 if len(h) <= 2 else 20)}px; font-weight: 800; display: flex; align-items: center; justify-content: center">{h}</span>'
            f'<p style="margin: 0; font-size: 40px; line-height: 1.25; font-weight: 700; letter-spacing: -0.02em; color: {tc}">{teks}</p></div>\n')
S = []
# 1. sampul: gambar peta asli
S.append(HEAD.format(i=1, nama=NAMA) + f'''<div style="width: 1080px; height: 1350px; box-sizing: border-box; background: #FFFFFF; font-family: Inter, -apple-system, sans-serif; color: #1D1D1F; padding: 56px 40px 64px; display: flex; flex-direction: column; gap: 16px">
<div style="padding: 0 40px; display: flex; align-items: flex-end; justify-content: space-between; gap: 24px">
<div style="display: flex; flex-direction: column; gap: 8px"><span style="font-size: 24px; font-weight: 600; letter-spacing: 0.14em; color: #1C3F8F">PETA SURAT</span><h1 style="margin: 0; font-size: 84px; line-height: 0.95; font-weight: 800; letter-spacing: -0.05em; color: #0A1A3F">{NAMA}</h1></div>
<span lang="ar" dir="rtl" style="font-family: Amiri, serif; font-weight: 700; font-size: 72px; line-height: 1.3; color: #163478">{ARAB}</span>
</div>
<div style="flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center"><img src="{PETA}" alt="Peta struktur Surat {NAMA}" style="display: block; max-width: 100%; max-height: 1010px; object-fit: contain"></div>
<div style="padding: 0 40px">{foot(1)}</div></div>
''' + TAIL)
# 2..: satu slide per bagian, urut seperti di naskah
def pecah(k, teks):
    """'A dan A'' dengan pola 'A, x. A', y' / 'A x. A' y' -> dua kartu; selain itu satu kartu berisi teks utuh."""
    if " dan " not in k: return None
    a, b = k.split(" dan ")
    m = re.match(rf"^{re.escape(a)}[,:]? (.*?) {re.escape(b)}[,:]? (.*)$", teks)
    return (up(m.group(1)), up(m.group(2))) if m else None
for bg in bagian:
    i = len(S) + 1; k = bg["kunci"]
    judul = f"{k} · PUSAT SURAT" if bg["tengah"] else ("PASANGAN " + k.upper() if " dan " in k else "BAGIAN " + k) + (" · " + bg["label"].upper() if bg["label"] else "")
    dua = pecah(k, bg["teks"])
    if bg["tengah"] and not dua:
        isi = (f'<span style="width: 120px; height: 120px; border-radius: 50%; background: #2A55B0; color: #FFFFFF; font-size: 56px; font-weight: 800; display: flex; align-items: center; justify-content: center">{k.split(" dan ")[0]}</span>\n'
               f'<p style="margin: 0; font-size: 56px; line-height: 1.2; font-weight: 800; letter-spacing: -0.03em; color: #FFFFFF">{up(bg["teks"])}</p>\n')
        isi += "".join(f'<p style="margin: 0; font-size: 34px; line-height: 1.35; color: #C9D6F2">{x}</p>\n' for x in bg["li"])
        S.append(wrap(i, NAVY, f'<span style="font-size: 26px; font-weight: 600; letter-spacing: 0.14em; color: #C9D6F2">{judul}</span>\n' + isi, True))
        continue
    if dua:
        a, b = k.split(" dan ")
        isi = kartu(a, dua[0]) + ('<div style="display: flex; align-items: center; gap: 18px; padding-left: 52px"><span style="width: 4px; height: 64px; border-radius: 2px; background: #2A55B0"></span>'
              '<span style="font-size: 26px; font-weight: 700; color: #2A55B0">berpasangan</span></div>\n') + kartu(b, dua[1], True)
    else:
        isi = kartu(k.split(" dan ")[0] if " dan " not in k else k.replace(" dan ", "·"), up(bg["teks"]), bg["tengah"])
    isi += "".join(f'<p style="margin: 0; font-size: 32px; line-height: 1.4; color: #424245">{x}</p>\n' for x in bg["li"])
    S.append(wrap(i, "#F5F5F7", f'<span style="{LBL}">{judul}</span>\n' + isi))
# hubungan
if len(hub) >= 2:
    sb = SUR.get(nomor - 1, ("—", ""))[0]; ss = SUR.get(nomor + 1, ("—", ""))[0]
    def blok(lbl, nama, teks, gelap):
        bg, tc, sc = ("#163478", "#FFFFFF", "#C9D6F2") if gelap else ("#EEF1F8", "#1D1D1F", "#2A55B0")
        isi = f'<p style="margin: 0; font-size: 32px; line-height: 1.35; font-weight: 600; color: {tc}">{teks}</p>' if teks else ""
        return f'<div style="border-radius: 28px; background: {bg}; padding: 28px 36px; display: flex; flex-direction: column; gap: 10px"><span style="font-size: 22px; font-weight: 700; letter-spacing: 0.1em; color: {sc}">{lbl}</span><span style="font-size: 48px; line-height: 1.05; font-weight: 800; letter-spacing: -0.03em; color: {tc}">{nama}</span>{isi}</div>\n'
    panah = '<div style="display: flex; justify-content: center"><svg width="36" height="44" viewBox="0 0 36 44" fill="none" stroke="#2A55B0" stroke-width="5" aria-hidden="true"><path d="M18 4v32M6 26l12 12 12-12"></path></svg></div>\n'
    i = len(S) + 1
    S.append(wrap(i, "#FFFFFF", f'<span style="{LBL}">HUBUNGAN DENGAN SURAT SEBELUM DAN SESUDAH</span>\n'
        + blok("SEBELUMNYA", sb, hub[0], False) + panah + blok("SURAT INI", NAMA, "", True) + panah + blok("SESUDAHNYA", ss, hub[1], False)))
# penutup
i = len(S) + 1
S.append(wrap(i, "#FFFFFF", f'''<div style="display: flex; flex-direction: column; align-items: center; text-align: center; gap: 34px">
<span style="width: 72px; height: 3px; background: #1C3F8F"></span>
<p style="margin: 0; font-size: 62px; line-height: 1.2; font-weight: 800; letter-spacing: -0.035em; color: #0A1A3F">{golden[-1]}</p>
<span style="width: 72px; height: 3px; background: #1C3F8F"></span>
<div style="display: flex; align-items: center; gap: 32px; margin-top: 24px; padding: 28px 36px; background: #F5F5F7; border-radius: 32px; text-align: left">
<div style="padding: 14px; background: #FFFFFF; border-radius: 20px; display: flex">{QR}</div>
<div style="display: flex; flex-direction: column; gap: 10px"><span style="font-size: 34px; font-weight: 700; color: #1D1D1F">Lihat petanya utuh</span><span style="font-size: 28px; font-weight: 600; color: #1C3F8F">inspirasi-quran.vercel.app</span><span style="font-size: 24px; color: #6E6E73">Scan QR, atau klik link di bio</span></div>
</div></div>
'''))
assert len(S) == N
os.makedirs(OUT, exist_ok=True)
for k, h in enumerate(S, 1): open(f"{OUT}/{PFX}{k}.dc.html", "w").write(h)
print(N)
