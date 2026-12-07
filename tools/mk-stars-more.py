# Builds stars-more.json (v52): catalogue data for every star in data.js, loaded only when the search opens or a faint
# star is tapped. Source: HYG v4.1 (CC BY-SA 4.0, github.com/astronexus/HYG-Database, hyg/CURRENT/hygdata_v41.csv).
# Each data.js star is matched to HYG by position (< 0.05 deg) and magnitude (< 0.06): all 8,920 match (2026-12-08).
# Usage: python3 tools/mk-stars-more.py <hygdata_v41.csv> <data.js> <out.json>
import csv, json, math, subprocess, sys

hyg_csv, data_js, out_path = sys.argv[1:4]
js = subprocess.run(['node', '-e', f"global.window={{}};eval(require('fs').readFileSync({json.dumps(data_js)},'utf8'));"
                     "const D=window.ZENITH_DATA;process.stdout.write(JSON.stringify({s:D.stars,i:D.info}))"], capture_output=True, text=True, check=True).stdout
D = json.loads(js); stars, info = D['s'], D['i']
grid = {}
with open(hyg_csv, newline='') as f:
    for r in csv.DictReader(f):
        try: m = float(r['mag'])
        except ValueError: continue
        if m > 7.2: continue
        ra, dec = float(r['ra']) * 15, float(r['dec'])
        grid.setdefault((int(ra), int(dec + 90)), []).append((ra, dec, m, r))
GR = dict(Alp='α', Bet='β', Gam='γ', Del='δ', Eps='ε', Zet='ζ', Eta='η', The='θ', Iot='ι', Kap='κ', Lam='λ', Mu='μ', Nu='ν', Xi='ξ',
          Omi='ο', Pi='π', Rho='ρ', Sig='σ', Tau='τ', Ups='υ', Phi='φ', Chi='χ', Psi='ψ', Ome='ω')
cols = {'_src': 'HYG v4.1 (CC BY-SA 4.0) https://github.com/astronexus/HYG-Database', 'b': [], 's': [], 'ly': [], 'hr': [], 'hip': [], 'hd': [], 'f': [], 'p': []}
for i, s in enumerate(stars):
    best = None
    for dra in (-1, 0, 1):
        for dd in (-1, 0, 1):
            for (r2, d2, m2, r) in grid.get(((int(s[0]) + dra) % 360, int(s[1] + 90) + dd), []):
                dist = math.hypot((r2 - s[0]) * math.cos(math.radians(s[1])), d2 - s[1])
                if dist < 0.05 and abs(m2 - s[2]) < 0.06:
                    sc = dist * 10 + abs(m2 - s[2])
                    if best is None or sc < best[0]: best = (sc, r)
    if not best: sys.exit(f'star {i} not matched')
    r = best[1]
    cols['hr'].append(int(r['hr']) if r['hr'] else 0)
    cols['hip'].append(int(r['hip']) if r['hip'] else 0)
    cols['hd'].append(int(r['hd']) if r['hd'] else 0)
    cols['f'].append(int(r['flam']) if r['flam'] else 0)  # Flamsteed number; the constellation comes from the star
    if str(i) in info:  # already named in data.js: only the catalogue numbers are needed (for search)
        for k in ('b', 's', 'ly', 'p'): cols[k].append(0)
        continue
    g, _, n = (r['bayer'] or '').partition('-')
    cols['b'].append((GR.get(g, g) + n) if g else 0)
    cols['s'].append(r['spect'] or 0)
    pc = float(r['dist'] or 0); ly = pc * 3.26156 if 0 < pc < 100000 else 0
    cols['ly'].append(0 if not ly else round(ly, 1) if ly < 100 else round(ly) if ly < 1000 else round(ly, -1))
    cols['p'].append(r['proper'] or 0)
open(out_path, 'w').write(json.dumps(cols, ensure_ascii=False, separators=(',', ':')))
print('stars', len(stars), 'bytes', len(json.dumps(cols, ensure_ascii=False, separators=(',', ':')).encode()))
