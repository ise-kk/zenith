# Adds the 'n' (nearby faint stars) and 'x' (deep-sky beyond Messier) lists to stars-more.json (v52).
# Stars: HYG v4.1 (CC BY-SA 4.0), J2000 positions + proper motion (mas/yr; pmra already includes cos dec).
# Deep sky: OpenNGC (CC BY-SA 4.0, github.com/mattiaverga/OpenNGC), except the Magellanic Clouds (NED positions; magnitudes
# from SIMBAD/Wikipedia: LMC 0.9, SMC 2.7) and the Coma Star Cluster magnitude (1.8, not in OpenNGC).
# Usage: python3 tools/mk-extras.py <hygdata_v41.csv> <OpenNGC NGC.csv> <OpenNGC addendum.csv> <data.js> <stars-more.json>
import csv, json, subprocess, sys
hyg_csv, ngc_csv, add_csv, data_js, more = sys.argv[1:6]
cons = json.loads(subprocess.run(['node', '-e', f"global.window={{}};eval(require('fs').readFileSync({json.dumps(data_js)},'utf8'));process.stdout.write(JSON.stringify(window.ZENITH_DATA.cons.map(c=>c.id)))"], capture_output=True, text=True, check=True).stdout)
conIdx = lambda c: cons.index(c) if c in cons else -1
STARS = [('Proxima Centauri', 'プロキシマ・ケンタウリ', '太陽にいちばん近い恒星。小さく暗い赤色矮星で、惑星が見つかっています。'),
         ("Barnard's Star", 'バーナード星', '星空の中をいちばん速く動いて見える恒星。1年に約10秒角（月の直径を約180年で横切る速さ）。'),
         ('Wolf 359', 'ウォルフ359', '太陽から3番目に近い恒星系の一つ。とても暗い赤色矮星です。'),
         ('Lalande 21185', 'ラランド21185', '北半球から見える、太陽にいちばん近い赤色矮星の一つ。双眼鏡で見える明るさです。'),
         ('Ross 128', 'ロス128', '近くにある赤色矮星で、地球に近い大きさの惑星が見つかっています。'),
         ("Luyten's Star", 'ルイテン星', 'こいぬ座にある近くの赤色矮星。プロキオンのすぐ近くの宇宙にあります。'),
         ("Kapteyn's Star", 'カプタイン星', '天の川の円盤とは逆向きに回る、とても古い星。動きの速さで知られます。'),
         ("Van Maanen's Star", 'ファン・マーネン星', '一つだけでぽつんとある白色矮星として、いちばん近いもの。'),
         ('Groombridge 34', 'グルームブリッジ34', '2つの赤色矮星が回り合う近くの連星です。'),
         ('Lacaille 9352', 'ラカイユ9352', '南の空の近くの赤色矮星。双眼鏡で見える明るさです。')]
by = {}
with open(hyg_csv, newline='') as f:
    for r in csv.DictReader(f):
        if r['proper'] in {s[0] for s in STARS}: by[r['proper']] = r
nlist = []
for en, ja, note in STARS:
    r = by[en]; ra, dec = float(r['ra']) * 15, float(r['dec'])
    pmdec = 10328.12 if en == "Barnard's Star" else float(r['pmdec'])  # HYG clips it at 9999.99; Hipparcos (van Leeuwen 2007)
    nlist.append([ja, en, round(ra, 5), round(dec, 5), round(float(r['pmra']), 1), round(pmdec, 1), float(r['mag']),
                  round(float(r['dist']) * 3.26156, 2), r['spect'] or '', r['gl'] or '', conIdx(r['con']), note])
DSO = [('NGC0869', '二重星団 h', ['二重星団', 'にじゅうせいだん', 'double cluster']), ('NGC0884', '二重星団 χ', ['二重星団', 'にじゅうせいだん', 'double cluster']),
       ('NGC2237', 'ばら星雲', ['ばら', 'rosette']), ('NGC7000', '北アメリカ星雲', ['north america']), ('IC5070', 'ペリカン星雲', ['pelican']),
       ('NGC6960', '網状星雲 西', ['網状星雲', 'あみじょう', 'veil']), ('NGC6992', '網状星雲 東', ['網状星雲', 'あみじょう', 'veil']),
       ('NGC7293', 'らせん星雲', ['helix']), ('NGC2024', '炎星雲', ['ほのお', 'flame']), ('B033', '馬頭星雲', ['うまあたま', 'ばとう', 'horsehead']),
       ('NGC6543', 'キャッツアイ星雲', ["cat's eye", 'cats eye']), ('NGC2392', 'エスキモー星雲', ['eskimo']), ('NGC7009', '土星状星雲', ['saturn nebula']),
       ('NGC7662', '青い雪玉星雲', ['blue snowball']), ('NGC6826', 'まばたき星雲', ['blinking']), ('NGC5139', 'オメガ星団', ['ω cen', 'omega centauri']),
       ('NGC0104', 'きょしちょう座47', ['47 tuc']), ('NGC3372', 'イータカリーナ星雲', ['カリーナ星雲', 'carina nebula']), ('NGC4755', '宝石箱星団', ['宝石箱', 'jewel box']),
       ('NGC0253', 'ちょうこくしつ座銀河', ['sculptor galaxy', 'silver coin']), ('NGC5128', 'ケンタウルス座A', ['centaurus a', 'cen a']),
       ('NGC4565', '針状銀河', ['needle galaxy']), ('NGC0891', 'NGC 891', []), ('NGC2264', 'クリスマスツリー星団', ['christmas tree', 'コーン星雲', 'cone']),
       ('NGC1499', 'カリフォルニア星雲', ['california']), ('IC1805', 'ハート星雲', ['heart']), ('IC1848', '胎児星雲', ['soul nebula', 'たいじ']),
       ('IC5146', 'まゆ星雲', ['cocoon']), ('IC1396', '象の鼻星雲', ['象の鼻', 'elephant', 'ic1396']), ('NGC0457', 'ふくろう星団', ['owl cluster', 'et cluster']),
       ('NGC7789', 'カロラインのばら星団', ["caroline's rose"]), ('NGC2261', 'ハッブルの変光星雲', ["hubble's variable nebula"]),
       ('NGC2070', 'タランチュラ星雲', ['tarantula', '30 dor']), ('Mel111', 'かみのけ座星団', ['coma star cluster', 'メロッテ111'])]
TYPE = {'OCl': '散開星団', 'GCl': '球状星団', 'PN': '惑星状星雲', 'HII': 'sfr', 'Neb': 'sfr', 'SNR': '超新星残骸', 'G': 'gal', 'Cl+N': 'cln', 'RfN': 'rn', 'DrkN': 'dark'}
rows = {}
for p in (ngc_csv, add_csv):
    with open(p, newline='') as f:
        for r in csv.DictReader(f, delimiter=';'): rows[r['Name']] = r
def deg(ra, dec):
    h, m, s = map(float, ra.split(':')); d0, dm, ds = dec[1:].split(':')
    return (h + m / 60 + s / 3600) * 15, (1 if dec[0] == '+' else -1) * (float(d0) + float(dm) / 60 + float(ds) / 3600)
pretty = lambda n: n.replace('NGC0', 'NGC ').replace('NGC', 'NGC ').replace('NGC  ', 'NGC ').replace('IC', 'IC ').replace('B0', 'B').replace('Mel', 'Mel ')
xlist = []
for name, ja, keys in DSO:
    r = rows[name]; ra, dec = deg(r['RA'], r['Dec'])
    v = r['V-Mag'] or ''; mag = float(v) if v else (1.8 if name == 'Mel111' else None)
    en = (r['Common names'] or '').split(',')[0]
    xlist.append([pretty(name), ja, TYPE[r['Type']], mag, round(ra, 4), round(dec, 4), conIdx(r['Const']), en, float(r['MajAx']) if r['MajAx'] else None, keys])
xlist.append(['LMC', '大マゼラン雲', 'i', 0.9, 80.8938, -69.7561, conIdx('Dor'), 'Large Magellanic Cloud', 645, ['だいまぜらん', 'magellanic', 'マゼラン']])
xlist.append(['SMC', '小マゼラン雲', 'i', 2.7, 13.1867, -72.8286, conIdx('Tuc'), 'Small Magellanic Cloud', 320, ['しょうまぜらん', 'magellanic', 'マゼラン']])
M = json.load(open(more)); M['n'] = nlist; M['x'] = xlist
M['_src'] = 'HYG v4.1 (CC BY-SA 4.0) github.com/astronexus/HYG-Database; OpenNGC (CC BY-SA 4.0) github.com/mattiaverga/OpenNGC; LMC/SMC: NED'
open(more, 'w').write(json.dumps(M, ensure_ascii=False, separators=(',', ':')))
print('stars', len(nlist), 'deep-sky', len(xlist))
