# v65: more deep-sky objects with famous nicknames (and a photo each), appended to stars-more.json 'x'.
# Positions, types, sizes and magnitudes: OpenNGC (CC BY-SA 4.0, github.com/mattiaverga/OpenNGC).
# The 11th field is a one-line note shown on the object's card (why it has that name). Runs after mk-extras.py.
# Usage: python3 tools/mk-extras2.py <OpenNGC NGC.csv> <OpenNGC addendum.csv> <data.js> <stars-more.json>
import csv, json, subprocess, sys
ngc_csv, add_csv, data_js, more = sys.argv[1:5]
cons = json.loads(subprocess.run(['node', '-e', f"global.window={{}};eval(require('fs').readFileSync({json.dumps(data_js)},'utf8'));process.stdout.write(JSON.stringify(window.ZENITH_DATA.cons.map(c=>c.id)))"], capture_output=True, text=True, check=True).stdout)
conIdx = lambda c: cons.index(c) if c in cons else -1
# (OpenNGC name, shown id, Japanese name, English name, type override, search keys, note)
NEW = [
    ('NGC6334', 'NGC 6334', '猫の手星雲', "Cat's Paw Nebula", 'sfr', ['ねこのて', '猫', 'ねこ', "cat's paw", 'cats paw', 'キャッツポー'],
     '赤く光るガスの中に丸いふくらみが並び、猫の足あとのように見える、星が生まれている雲です。'),
    ('NGC6302', 'NGC 6302', 'バタフライ星雲', 'Butterfly Nebula', None, ['ちょう', '蝶', 'butterfly', 'bug nebula'],
     '一生を終えかけた星が吹き出したガスが、両側へ蝶の羽のように広がった惑星状星雲です。'),
    ('NGC3242', 'NGC 3242', '木星状星雲', "Ghost of Jupiter", None, ['もくせいじょう', "jupiter's ghost", 'ghost of jupiter'],
     '小さな望遠鏡で見ると、木星ほどの大きさの青緑色の円盤に見えることからこう呼ばれます。'),
    ('NGC3132', 'NGC 3132', '南のリング星雲', 'Southern Ring Nebula', None, ['みなみのりんぐ', 'southern ring', 'eight-burst', 'エイトバースト'],
     '中心に2つの星がある惑星状星雲。南の空に見える「環状星雲（M57）」の仲間です。'),
    ('NGC6537', 'NGC 6537', '赤い蜘蛛星雲', 'Red Spider Nebula', None, ['あかいくも', '蜘蛛', 'くも', 'red spider'],
     'とても熱い中心の星から吹く風で、ガスが蜘蛛の脚のような形に広がった惑星状星雲です。'),
    ('NGC2359', 'NGC 2359', 'トールの兜星雲', "Thor's Helmet", 'sfr', ['とーるのかぶと', "thor's helmet", 'thors helmet'],
     '重い星が吹き出す強い風がつくった泡。翼のついた北欧神話の雷神の兜に似た形です。'),
    ('NGC7635', 'NGC 7635', 'バブル星雲', 'Bubble Nebula', 'sfr', ['ばぶる', '泡', 'bubble'],
     '重い星の風が周りのガスを押し広げてできた、シャボン玉のような泡です。'),
    ('NGC4038', 'NGC 4038', 'アンテナ銀河', 'Antennae Galaxies', None, ['触角銀河', 'しょっかく', 'あんてな', 'antennae', 'ngc 4039'],
     'ぶつかり合っている2つの銀河。外へ伸びた長い星の流れが、昆虫の触角のように見えます。'),
    ('NGC4676A', 'NGC 4676', 'ネズミ銀河', 'Mice Galaxies', 'gal', ['ねずみ', 'mice', 'mouse'],
     '引き合いながらすれ違う2つの銀河。長く伸びた尾がネズミのしっぽのように見えます。'),
    ('NGC6888', 'NGC 6888', '三日月星雲', 'Crescent Nebula', 'sfr', ['みかづき', 'crescent'],
     '一生の終わりが近い重い星（ウォルフ・ライエ星）が吹き出したガスの殻です。'),
    ('IC0443', 'IC 443', 'クラゲ星雲', 'Jellyfish Nebula', None, ['くらげ', 'jellyfish'],
     '星が一生の最後に爆発した超新星の残骸。ふたご座の足もとに広がります。'),
    ('NGC1909', 'IC 2118', '魔女の横顔星雲', 'Witch Head Nebula', None, ['まじょ', '魔女', 'witch head', 'ngc 1909'],
     'リゲルの光を照り返して青く光る雲。とがった鼻とあごの、魔女の横顔のように見えます。'),
    ('NGC2174', 'NGC 2174', '猿の頭星雲', 'Monkey Head Nebula', 'sfr', ['さるのあたま', '猿', 'さる', 'monkey head'],
     '星が生まれている雲。写真では猿の横顔のような形に見えます。'),
    ('NGC6357', 'NGC 6357', 'ロブスター星雲', 'Lobster Nebula', 'sfr', ['ろぶすたー', 'lobster', 'war and peace', '戦争と平和'],
     '重い若い星がたくさん生まれている雲。写真の形からロブスター星雲、「戦争と平和星雲」とも呼ばれます。'),
    ('IC2944', 'IC 2944', '走るニワトリ星雲', 'Running Chicken Nebula', 'sfr', ['にわとり', 'running chicken', 'chicken'],
     '星が生まれている雲で、全体の形が走るニワトリに見えるといわれます。'),
    ('IC4628', 'IC 4628', 'エビ星雲', 'Prawn Nebula', 'sfr', ['えび', 'prawn'],
     'さそり座の尾の近くにある、星が生まれている赤い雲。形がエビに見えることから。'),
    ('NGC3628', 'NGC 3628', 'ハンバーガー銀河', 'Hamburger Galaxy', None, ['はんばーがー', 'hamburger', 'しし座の三つ子'],
     '真横から見た銀河。真ん中の黒いちりの帯が、具をはさんだパンのように見えます。M65・M66と並ぶ「しし座の三つ子」の一つ。'),
    ('NGC4631', 'NGC 4631', 'くじら銀河', 'Whale Galaxy', None, ['くじら', '鯨', 'whale'],
     '真横から見た細長い銀河。全体がくじらのような形に見えます。'),
    ('NGC7742', 'NGC 7742', '目玉焼き銀河', 'Fried Egg Galaxy', None, ['めだまやき', 'fried egg'],
     '明るい中心のまわりを、星が生まれている輪が囲む銀河。目玉焼きのような姿です。'),
    ('NGC6188', 'NGC 6188', 'さいだん座の竜', 'Fighting Dragons of Ara', 'sfr', ['りゅう', '竜', 'dragons', 'fighting dragons'],
     '星が生まれている雲。明るい縁と暗い雲が、向かい合う竜のように見えることから。'),
    ('NGC1977', 'NGC 1977', '走る人星雲', 'Running Man Nebula', 'sfr', ['はしるひと', 'running man'],
     'オリオン大星雲のすぐ北にある青い雲。暗い部分が走る人の姿に見えます。'),
    ('HCG092', 'HCG 92', 'ステファンの五つ子', "Stephan's Quintet", 'gal', ['すてふぁん', '五つ子', "stephan's quintet", 'ngc 7318', 'ngc 7319', 'ngc 7320'],
     '5つの銀河が集まって見える銀河群。そのうち1つ（NGC 7320）は、ずっと手前にある無関係の銀河です。'),
    ('NGC2467', 'NGC 2467', 'どくろ星雲', 'Skull and Crossbones Nebula', 'sfr', ['どくろ', 'skull'],
     '星が生まれている雲。写真の形がどくろに見えるといわれます。'),
]
TYPE = {'OCl': '散開星団', 'GCl': '球状星団', 'PN': '惑星状星雲', 'HII': 'sfr', 'Neb': 'sfr', 'SNR': '超新星残骸', 'G': 'gal', 'Cl+N': 'cln', 'RfN': 'rn', 'DrkN': 'dark', 'GGroup': 'gal'}
rows = {}
for p in (ngc_csv, add_csv):
    with open(p, newline='') as f:
        for r in csv.DictReader(f, delimiter=';'): rows[r['Name']] = r
def deg(ra, dec):
    h, m, s = map(float, ra.split(':')); d0, dm, ds = dec[1:].split(':')
    return (h + m / 60 + s / 3600) * 15, (1 if dec[0] == '+' else -1) * (float(d0) + float(dm) / 60 + float(ds) / 3600)
# OpenNGC gives the star cluster's size for these, not the glowing cloud's: no size shown rather than a wrong one
NO_SIZE = {'NGC6334', 'NGC6357', 'IC2944', 'NGC1977', 'NGC2467'}
M = json.load(open(more))
ids = {n[1] for n in NEW}
x = [e for e in M['x'] if e[0] not in ids]
for name, sid, ja, en, typ, keys, note in NEW:
    r = rows[name]; ra, dec = deg(r['RA'], r['Dec'])
    v = r['V-Mag'] or ''; mag = float(v) if v else None
    x.append([sid, ja, typ or TYPE[r['Type']], mag, round(ra, 4), round(dec, 4), conIdx(r['Const']), en, float(r['MajAx']) if r['MajAx'] and name not in NO_SIZE else None, keys, note])
# cats: the Cat's Eye Nebula is found by 猫 / ねこ too
for e in x:
    if e[0] == 'NGC 6543':
        e[9] = list(dict.fromkeys(e[9] + ['猫の目星雲', '猫', 'ねこ']))
M['x'] = x
open(more, 'w').write(json.dumps(M, ensure_ascii=False, separators=(',', ':')))
print('deep-sky', len(x))
