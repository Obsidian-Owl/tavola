"""Build R3 index.html: inline fonts and static SVG charts into the template."""
import base64, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from charts import *

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "index.html")

def font(file, family, weight, style="normal", extra=""):
    b = base64.b64encode(open(os.path.join(HERE, "fonts", file), "rb").read()).decode()
    return (f'@font-face{{font-family:"{family}";src:url(data:font/woff2;base64,{b}) format("woff2");'
            f'font-weight:{weight};font-style:{style};font-display:swap;{extra}}}')

FONTS = "\n".join([
    font("fraunces-latin-opsz-normal.woff2", "Fraunces", "100 900"),
    font("fraunces-latin-opsz-italic.woff2", "Fraunces", "100 900", "italic"),
    font("inter-tight-latin-wght-normal.woff2", "Inter Tight", "100 900"),
    font("jetbrains-mono-latin-500-normal.woff2", "JetBrains Mono", "500"),
])

UP = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
DOWN = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2v8M2.5 6.5 6 10l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'

KPI = [
    ("Revenue", "412.6", "AUD m", "up", "+18.0%", "AUD 349.7 m in Q2", REVENUE, ("Jan", "Sep")),
    ("EBIT margin", "9.8", "%", "down", "−1.6 pts", "11.4% in Q2", [11.4, 9.8], ("Q2", "Q3")),
    ("On-time delivery", "95.4", "%", "up", "+2.3 pts", "93.1% in Q2", [93.1, 95.4], ("Q2", "Q3")),
    ("Active customers", "3,115", "", "up", "+9.7%", "2,840 in Q2", [2840, 3115], ("Q2", "Q3")),
]
def kpis():
    o = []
    for k, v, u, d, ch, was, series, cap in KPI:
        word = "up" if d == "up" else "down"
        o.append(f'<article class="card kpi {d} rise reveal" aria-label="{k}: {v}{" " + u if u else ""}, {word} {ch} on Q2">'
                 f'<div class="kpi-k">{k}</div>'
                 f'<div class="kpi-v num"><span data-count="{v}">{v}</span>{f"<small>{u}</small>" if u else ""}</div>'
                 f'<div class="kpi-d"><span class="chip">{UP if d == "up" else DOWN}{ch}</span><span>{was}</span></div>'
                 + spark_svg(series, "")
                 + f'<div class="spark-cap" aria-hidden="true"><span>{cap[0]}</span><span>{cap[1]}</span></div></article>')
    return "\n".join(o)

def bars():
    o = []
    for i, (name, ab, v, key) in enumerate(REGIONS):
        lead = i == 0
        o.append(f'<li class="bar{" lead" if lead else ""}" id="region-{key}" tabindex="0" style="--v:{v}">'
                 f'<span class="bar-n">{name}{"<span class=bar-flag>Largest</span>" if lead else ""}</span>'
                 f'<span class="bar-t"><span class="bar-f"></span></span>'
                 f'<span class="bar-v">{v:.1f}</span>'
                 f'<span class="bar-tip" aria-hidden="true">{name} · <b>AUD {v:.1f} m</b></span></li>')
    return "\n".join(o)

COLORS = {"wages": "var(--teal)", "fuel": "var(--flare)", "lease": "var(--lease)", "depots": "var(--sand)", "other": "var(--stone)"}
def legend():
    return "\n".join(f'<li class="lg-{k}{" top" if i == 0 else ""}" data-key="{k}" tabindex="0" style="--c:{COLORS[k]}"><i></i><span>{n}</span><b>{v}%</b></li>'
                     for i, (n, v, k) in enumerate(COSTS))
def donut_alts():
    return "\n".join(f'<div class="alt alt-{k}" data-key="{k}"><b>{v}%</b><span>{n}</span></div>' for n, v, k in COSTS)
def donut_has():
    o = []
    for n, v, k in COSTS:
        o.append(f'.donut-wrap:has(.seg-{k}:hover) .seg-{k}, .donut-wrap:has(.lg-{k}:hover) .seg-{k}{{opacity:1; stroke-width:38}}'
                 f'.donut-wrap:has(.seg-{k}:hover) .alt-{k}, .donut-wrap:has(.lg-{k}:hover) .alt-{k}{{opacity:1}}'
                 f'.donut-wrap:has(.seg-{k}:hover) .lg-{k}{{background:var(--paper-2)}}')
    return "\n".join(o)

HARBOUR = '''<svg class="harbour" viewBox="0 0 520 300" aria-hidden="true">
<circle class="sun" cx="404" cy="96" r="38"/>
<g class="crane"><path d="M84 280V64M84 64h170M84 96l40-32M118 64v34M150 64v12"/><path d="M150 76v52" stroke-width="1.6"/><rect x="138" y="128" width="24" height="10" rx="1" fill="#e8e1d3" stroke="none"/></g>
<g>
<rect class="c4" x="180" y="214" width="78" height="30" rx="2"/><rect class="c1" x="260" y="214" width="78" height="30" rx="2"/><rect class="c2" x="340" y="214" width="78" height="30" rx="2"/><rect class="c3" x="420" y="214" width="78" height="30" rx="2"/>
<rect class="c2" x="220" y="182" width="78" height="30" rx="2"/><rect class="c5" x="300" y="182" width="78" height="30" rx="2"/><rect class="c1" x="380" y="182" width="78" height="30" rx="2"/>
<rect class="c3" x="260" y="150" width="78" height="30" rx="2"/><rect class="c4" x="340" y="150" width="78" height="30" rx="2"/>
<rect class="c1" x="300" y="118" width="78" height="30" rx="2"/>
<path class="rib" d="M196 218v22M212 218v22M228 218v22M244 218v22M276 218v22M292 218v22M308 218v22M324 218v22M356 218v22M372 218v22M388 218v22M404 218v22M436 218v22M452 218v22M468 218v22M484 218v22M236 186v22M252 186v22M268 186v22M284 186v22M316 186v22M332 186v22M348 186v22M364 186v22M396 186v22M412 186v22M428 186v22M444 186v22M276 154v22M292 154v22M308 154v22M324 154v22M356 154v22M372 154v22M388 154v22M404 154v22M316 122v22M332 122v22M348 122v22M364 122v22"/>
</g>
<path d="M150 246h370v6H164z" fill="#e8e1d3" opacity=".9"/>
<path class="sea" d="M0 262c40-8 80-8 120 0s80 8 120 0 80-8 120 0 80 8 120 0 40-4 40-4v42H0z"/>
<path class="wave" d="M0 272c40-8 80-8 120 0s80 8 120 0 80-8 120 0 80 8 120 0 40-4 40-4"/>
</svg>'''

t = open(os.path.join(HERE, "template.html")).read()
rep = {
    "{{FONTS}}": FONTS, "{{KPIS}}": kpis(), "{{BARS}}": bars(), "{{LEGEND}}": legend(),
    "{{DONUT}}": donut_svg(), "{{DONUT_ALTS}}": donut_alts(), 
    "{{REV_D}}": revenue_svg(860, 420, False),
    "{{FUEL_D}}": fuel_svg(1140, 440, False), "{{APP}}": open(os.path.join(HERE, "app.js")).read(),
    "{{HARBOUR}}": HARBOUR, "{{UP}}": UP, "{{DOWN}}": DOWN,
}
for k, v in rep.items():
    t = t.replace(k, v)
assert "{{" not in t, t[t.index("{{"):t.index("{{") + 40]
open(OUT, "w").write(t)
print("wrote", OUT, len(t))
