"""Karosel Instagram "1 Menit Memahami" (format lama, sama dengan karosel Al-Ikhlas/At-Tahrim), 1080x1350,
sebagai artboard .dc.html untuk kanvas Design. Isinya = materi Story di web (lib/story.ts), dikutip persis:
sampul (tagline) -> esensi (callout key) -> satu slide per Golden Sentence ayat (maks. 6, tanpa teks Arab; terjemahan Kemenag ayatnya di atas Golden Sentence)
-> penutup (Golden Sentence penutup) + QR code ke halaman surat. Tanpa peta surat, tanpa hubungan surat.

usage: python3 scripts/karosel/menit.py <slug> <folder>/project <Prefix>"""
import json, re, sys, os, qrcode
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
slug, OUT, PFX = sys.argv[1:4]
D = json.load(open(f"{ROOT}/content/surat/{slug}.json"))
SUR = {}
for line in open(f"{ROOT}/data/surah.tsv", encoding="utf-8"):
    c = line.rstrip("\n").split("\t")
    if c and c[0].isdigit(): SUR[int(c[0])] = (c[1], c[2])
NAMA, ARAB = SUR[D["number"]]
UP = NAMA.upper()

# materi Story: inti (callout key), golden per ayat (Bedah Surat), golden penutup
sec = ""; inti = ""; golden = []; penutup = ""; ayah = None
for b in D["blocks"]:
    if b["type"] == "h2": sec = b["text"]
    if b["type"] == "callout" and b.get("variant") == "key" and not inti: inti = b["text"].strip()
    if b["type"] == "ayah" and "Bedah" in sec: ayah = b
    if b["type"] == "callout" and b.get("variant") == "golden":
        if "Penutup" in sec: penutup = b["text"].strip()
        elif ayah is not None:
            m = re.search(r":\s*([\d\-–]+)", ayah.get("ref", ""))
            ar = re.sub(r"\s*﴿[^﴾]*﴾\s*", " ", ayah.get("arabic", "")).strip()
            golden.append((m.group(1) if m else "", ayah.get("translation", "").strip(), b["text"].strip()))
assert inti and golden and penutup, "materi Story (inti / golden ayat / golden penutup) tidak lengkap"
if len(golden) > 6:  # sama dengan pilihGolden di lib/story.ts: sebar merata
    idx = sorted({round(i * (len(golden) - 1) / 5) for i in range(6)}); golden = [golden[i] for i in idx]
kal = re.split(r"(?<=\.)\s+", inti, maxsplit=1)

URL = f"https://inspirasi-quran.vercel.app/surat/{slug}"
q = qrcode.QRCode(border=0, error_correction=qrcode.constants.ERROR_CORRECT_M); q.add_data(URL); q.make(fit=True)
M = q.get_matrix(); n = len(M)
QR = (f'<svg width="200" height="200" viewBox="-2 -2 {n+4} {n+4}" role="img" aria-label="Kode QR ke halaman {NAMA}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="{n+4}" height="{n+4}" fill="#FFFFFF"></rect><path d="'
      + "".join(f"M{x} {y}h1v1h-1z" for y, r in enumerate(M) for x, v in enumerate(r) if v) + '" fill="#0A1A3F"></path></svg>')
N = 2 + len(golden) + 1
HEAD = '''<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>{nama} – Slide {i}</title>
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
            '<div style="flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 40px">\n' + inner + '</div>\n' + foot(i, dark) + '</div>\n' + TAIL)
LBL = 'font-size: 26px; font-weight: 600; letter-spacing: 0.14em; color: #1C3F8F'
S = [wrap(1, "linear-gradient(180deg, #163478 0%, #0A1A3F 100%)", f'''<span style="font-size: 26px; font-weight: 600; letter-spacing: 0.14em; color: #C9D6F2">1 MENIT MEMAHAMI</span>
<span lang="ar" dir="rtl" style="font-family: Amiri, serif; font-size: 150px; line-height: 1.15; color: #C9D6F2; text-align: left">{ARAB}</span>
<h1 style="margin: 0; font-size: 150px; line-height: 0.95; font-weight: 800; letter-spacing: -0.05em; color: #FFFFFF">{NAMA}</h1>
<p style="margin: 0; font-size: 44px; line-height: 1.25; color: #C9D6F2">{D.get("tagline", "")}</p>
''', True)]
isi2 = (f'<p style="margin: 0; font-size: 50px; line-height: 1.3; font-weight: 700; letter-spacing: -0.02em; color: #1D1D1F">{kal[0]}'
        + (f' <span style="color: #6E6E73; font-weight: 500">{kal[1]}</span>' if len(kal) > 1 else "") + '</p>\n')
S.append(wrap(2, "#FFFFFF", f'<span style="{LBL}">ESENSI SURAT {UP}</span>\n' + isi2))
for k, (ay, ar, g) in enumerate(golden):
    i = k + 3
    # pemilik (Des 2026): tanpa tulisan Arab; terjemahan Kemenag ayatnya di atas, sebelum Golden Sentence (inspirasi)
    arab = (f'<p style="margin: 0; font-size: 36px; line-height: 1.4; font-weight: 500; color: #424245">“{ar}” <span style="color: #6E6E73; font-size: 28px; white-space: nowrap">(QS. {NAMA}: {ay})</span></p>\n') if ar else ""
    S.append(wrap(i, "#F5F5F7", f'<span style="{LBL}">{UP} · AYAT {ay}</span>\n' + arab +
        f'<span style="{LBL}; margin-bottom: -16px">INSPIRASI</span>\n'
        f'<div style="display: flex; gap: 32px"><span style="width: 6px; flex-shrink: 0; border-radius: 3px; background: #1C3F8F"></span>\n'
        f'<p style="margin: 0; font-size: {68 if len(g) < 110 else 56}px; line-height: 1.15; font-weight: 800; letter-spacing: -0.035em; color: #1D1D1F">{g}</p></div>\n'))
S.append(wrap(N, "#FFFFFF", f'''<div style="display: flex; flex-direction: column; align-items: center; text-align: center; gap: 34px">
<span style="width: 72px; height: 3px; background: #1C3F8F"></span>
<p style="margin: 0; font-size: 60px; line-height: 1.2; font-weight: 800; letter-spacing: -0.035em; color: #0A1A3F">{penutup}</p>
<span style="width: 72px; height: 3px; background: #1C3F8F"></span>
<div style="display: flex; align-items: center; gap: 32px; margin-top: 24px; padding: 28px 36px; background: #F5F5F7; border-radius: 32px; text-align: left">
<div style="padding: 14px; background: #FFFFFF; border-radius: 20px; display: flex">{QR}</div>
<div style="display: flex; flex-direction: column; gap: 10px"><span style="font-size: 34px; font-weight: 700; color: #1D1D1F">Pahami selengkapnya</span><span style="font-size: 28px; font-weight: 600; color: #1C3F8F">inspirasi-quran.vercel.app</span><span style="font-size: 24px; color: #6E6E73">Scan QR, atau klik link di bio</span></div>
</div></div>
'''))
os.makedirs(OUT, exist_ok=True)
for k, h in enumerate(S, 1): open(f"{OUT}/{PFX}{k}.dc.html", "w").write(h)
print(N, [g[0] for g in golden])
