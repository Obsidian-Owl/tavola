"""Static SVG chart generators for the R2 build (no script at run time)."""

MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"]
MONTHS_LONG = ["January", "February", "March", "April", "May", "June",
               "July", "August", "September"]
REVENUE = [101.2, 104.8, 109.9, 112.4, 116.3, 121.0, 129.5, 137.8, 145.3]
FUEL = [182, 185, 189, 196, 204, 211, 219, 226, 231]
SURCH = [100, 100, 101, 102, 104, 106, 108, 110, 112]
REGIONS = [("New South Wales", "NSW", 148.2, "nsw"), ("Victoria", "VIC", 121.7, "vic"),
           ("Queensland", "QLD", 84.9, "qld"), ("Western Australia", "WA", 39.4, "wa"),
           ("South Australia", "SA", 18.4, "sa")]
COSTS = [("Wages", 38, "wages"), ("Fuel", 31, "fuel"), ("Fleet lease", 17, "lease"),
         ("Depots", 9, "depots"), ("Other", 5, "other")]


def f(v):
    return f"{v:.1f}".rstrip("0").rstrip(".") if isinstance(v, float) else str(v)


def smooth_path(pts):
    """Monotone-ish cubic path through points (Catmull-Rom, tension 0.5)."""
    d = f"M{pts[0][0]:.1f},{pts[0][1]:.1f}"
    for i in range(len(pts) - 1):
        p0 = pts[i - 1] if i > 0 else pts[i]
        p1, p2 = pts[i], pts[i + 1]
        p3 = pts[i + 2] if i + 2 < len(pts) else p2
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f" C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}"
    return d


def tip(x, y, lines, W, cls="tip", above=True):
    """Tooltip group: rounded box with one bold and one plain line."""
    w = max(len(lines[0]) * 8.2, len(lines[1]) * 8.4) + 28
    h = 50
    if x > W * 0.8:
        bx, by = x - w - 16, y - h / 2
    else:
        bx = min(max(x - w / 2, 4), W - w - 4)
        by = y - h - 16 if above else y + 16
    return (f'<g class="{cls}" aria-hidden="true"><rect x="{bx:.1f}" y="{by:.1f}" width="{w:.1f}" height="{h}" rx="10"/>'
            f'<text x="{bx + 13:.1f}" y="{by + 21:.1f}" class="tip-k">{lines[0]}</text>'
            f'<text x="{bx + 13:.1f}" y="{by + 39:.1f}" class="tip-v">{lines[1]}</text></g>')


def revenue_svg(W, H, main=True):
    mob = W < 500
    L, R, T, B = (36, 14, 58, 34) if mob else (56, 28, 70, 42)
    lo, hi = 90, 152
    pw, ph = W - L - R, H - T - B
    step = pw / 9
    X = lambda i: L + (i + 0.5) * step
    Y = lambda v: T + ph * (1 - (v - lo) / (hi - lo))
    pts = [(X(i), Y(v)) for i, v in enumerate(REVENUE)]
    line = smooth_path(pts)
    area = line + f" L{pts[-1][0]:.1f},{T + ph:.1f} L{pts[0][0]:.1f},{T + ph:.1f} Z"
    gid = "revG" + ("m" if mob else "d")
    o = [f'<svg class="chart chart-rev" viewBox="0 0 {W} {H}" role="img" aria-labelledby="{gid}t"'
         + (' id="revenue-chart"' if main else '') + '>',
         f'<title id="{gid}t">Line chart of monthly revenue, January to September FY2027, rising from AUD 101.2 m to AUD 145.3 m.</title>',
         f'<defs><linearGradient id="{gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="g-top"/><stop offset="1" class="g-bot"/></linearGradient></defs>']
    # quarter bands
    qlab = [("Q1", ""), ("Q2", "AUD 349.7 m"), ("Q3", "AUD 412.6 m · best on record")]
    if mob:
        qlab = [("Q1", ""), ("Q2", "349.7"), ("Q3", "412.6")]
    for q in range(3):
        x0 = L + q * 3 * step
        o.append(f'<rect class="band band-{q}" x="{x0:.1f}" y="{T - 30}" width="{3 * step:.1f}" height="{ph + 30}"/>')
        if q: o.append(f'<line class="q-sep" x1="{x0:.1f}" x2="{x0:.1f}" y1="{T - 30}" y2="{T + ph}"/>')
        o.append(f'<text class="q-lab{" q-now" if q == 2 else ""}" x="{x0 + 10:.1f}" y="{T - 10}"><tspan class="q-n">{qlab[q][0]}</tspan>'
                 + (f'<tspan dx="8">{qlab[q][1]}</tspan>' if qlab[q][1] else '') + '</text>')
    for t in (100, 120, 140):
        o.append(f'<line class="grid" x1="{L}" x2="{W - R}" y1="{Y(t):.1f}" y2="{Y(t):.1f}"/>'
                 f'<text class="ax ax-y" x="{L - 8}" y="{Y(t) + 4:.1f}">{t}</text>')
    o.append(f'<text class="ax ax-unit" x="{L - 8}" y="{T - 44 if not mob else T - 40}">AUD m</text>')
    o.append(f'<path class="area" d="{area}" fill="url(#{gid})"/>')
    o.append(f'<path class="line draw" pathLength="1" d="{line}"/>')
    for i, m in enumerate(MONTHS):
        o.append(f'<text class="ax ax-x" x="{X(i):.1f}" y="{H - 12}">{m if not mob else m[0]}</text>')
    # annotation (Sep, named point)
    sx, sy = pts[-1]
    if not mob:
        ax, ay = sx - 34, sy - 2
        o.append(f'<g class="annot"><path d="M{sx - 10:.1f},{sy:.1f} L{ax + 8:.1f},{sy:.1f}"/>'
                 f'<text x="{ax:.1f}" y="{ay - 14:.1f}" text-anchor="end" class="annot-k">September</text>'
                 f'<text x="{ax:.1f}" y="{ay + 10:.1f}" text-anchor="end" class="annot-v">AUD 145.3 m</text></g>')
    else:
        ax, ay = sx - 4, T + ph - 34
        o.append(f'<g class="annot"><path d="M{sx:.1f},{sy + 9:.1f} V{ay - 30:.1f}"/>'
                 f'<text x="{ax:.1f}" y="{ay - 12:.1f}" text-anchor="end" class="annot-k">Sep</text>'
                 f'<text x="{ax:.1f}" y="{ay + 8:.1f}" text-anchor="end" class="annot-v">145.3</text></g>')
    # points with hover targets
    for i, (x, y) in enumerate(pts):
        last = i == 8
        gid_attr = ' id="revenue-sep"' if (main and last) else ''
        o.append(f'<g class="pt{" pt-last" if last else ""}" tabindex="0" aria-label="{MONTHS_LONG[i]}: AUD {f(REVENUE[i])} m">'
                 f'<rect class="hit" x="{x - step / 2:.1f}" y="{T - 30}" width="{step:.1f}" height="{ph + 30}"/>'
                 f'<line class="guide" x1="{x:.1f}" x2="{x:.1f}" y1="{y:.1f}" y2="{T + ph}"/>'
                 + (f'<circle class="pulse" cx="{x:.1f}" cy="{y:.1f}" r="7"/>' if last else '')
                 + f'<circle class="dot" cx="{x:.1f}" cy="{y:.1f}" r="{6 if last else 4.5}"{gid_attr}/>'
                 + tip(x, y, [MONTHS_LONG[i], f"AUD {REVENUE[i]:.1f} m"], W)
                 + '</g>')
    o.append('</svg>')
    return "".join(o)


def fuel_svg(W, H, main=True):
    mob = W < 500
    L, R, T, B = (40, 40, 44, 34) if mob else (60, 66, 50, 42)
    lo, hi = 172, 258
    k = 1.82  # surcharge index 100 sits at January fuel price, 182 c
    pw, ph = W - L - R, H - T - B
    step = pw / 9
    X = lambda i: L + (i + 0.5) * step
    Y = lambda v: T + ph * (1 - (v - lo) / (hi - lo))
    fp = [(X(i), Y(v)) for i, v in enumerate(FUEL)]
    sp = [(X(i), Y(v * k)) for i, v in enumerate(SURCH)]
    gid = "fuel" + ("m" if mob else "d")
    o = [f'<svg class="chart chart-fuel" viewBox="0 0 {W} {H}" role="img" aria-labelledby="{gid}t"'
         + (' id="fuel-chart"' if main else '') + '>',
         f'<title id="{gid}t">Two-line chart. Fuel rose from 182 to 231 cents per litre; the surcharge index rose from 100 to 112. The lines start together in January and the gap widens to September.</title>',
         f'<defs><pattern id="{gid}h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" class="hatch"/></pattern></defs>']
    for t in (180, 200, 220, 240):
        o.append(f'<line class="grid" x1="{L}" x2="{W - R}" y1="{Y(t):.1f}" y2="{Y(t):.1f}"/>'
                 f'<text class="ax ax-y" x="{L - 8}" y="{Y(t) + 4:.1f}">{t}</text>')
    for t in (100, 110, 120, 130):
        o.append(f'<text class="ax ax-y2" x="{W - R + 8}" y="{Y(t * k) + 4:.1f}">{t}</text>')
    o.append(f'<text class="ax ax-unit2 fuel-c" x="{L - 30 if mob else L - 40}" y="{T - 26}">{"c/L" if mob else "cents per litre"}</text>')
    o.append(f'<text class="ax ax-unit sur-c" x="{W - R + 30 if mob else W - R + 40}" y="{T - 26}">index</text>')
    # risk line 250
    o.append(f'<g class="risk"><line x1="{L}" x2="{W - R}" y1="{Y(250):.1f}" y2="{Y(250):.1f}"/>'
             f'<text x="{L + 8}" y="{Y(250) - 7:.1f}">{"Risk: 250 c by Dec" if mob else "Risk: fuel could reach 250 cents by December"}</text></g>')
    gap = smooth_path(fp) + " L" + " L".join(f"{x:.1f},{y:.1f}" for x, y in reversed(sp)) + " Z"
    o.append(f'<path class="gap" d="{gap}" fill="url(#{gid}h)"/>')
    o.append(f'<path class="line line-sur draw" pathLength="1" d="{smooth_path(sp)}"/>')
    o.append(f'<path class="line line-fuel draw" pathLength="1" d="{smooth_path(fp)}"/>')
    for i, m in enumerate(MONTHS):
        o.append(f'<text class="ax ax-x" x="{X(i):.1f}" y="{H - 12}">{m if not mob else m[0]}</text>')
    # gap annotation at September
    x, yf = fp[-1]
    ys = sp[-1][1]
    bx = x + (14 if not mob else 9)
    o.append(f'<g class="gap-annot"><path d="M{bx - 4:.1f},{yf:.1f} h4 V{ys:.1f} h-4"/>')
    if not mob:
        mid = (yf + ys) / 2
        o.append(f'<text x="{x - 22:.1f}" y="{mid - 4:.1f}" text-anchor="end" class="gap-k">The gap</text>'
                 f'<text x="{x - 22:.1f}" y="{mid + 14:.1f}" text-anchor="end" class="gap-v">Fuel rose faster</text>'
                 f'<text x="{x - 22:.1f}" y="{mid + 30:.1f}" text-anchor="end" class="gap-v">than our surcharge</text>')
    else:
        mid = (yf + ys) / 2
        o.append(f'<text x="{bx - 10:.1f}" y="{mid + 5:.1f}" text-anchor="end" class="gap-k gap-k-m">Gap</text>')
    o.append('</g>')
    # end labels
    if not mob:
        o.append(f'<text class="end-lab fuel-c" x="{x - 10:.1f}" y="{yf - 14:.1f}" text-anchor="end">Fuel 231 c</text>')
        o.append(f'<text class="end-lab sur-c" x="{x - 10:.1f}" y="{ys + 24:.1f}" text-anchor="end">Surcharge 112</text>')
    for i in range(9):
        o.append(f'<g class="pt" tabindex="0" aria-label="{MONTHS_LONG[i]}: fuel {FUEL[i]} cents per litre, surcharge index {SURCH[i]}">'
                 f'<rect class="hit" x="{X(i) - step / 2:.1f}" y="{T}" width="{step:.1f}" height="{ph}"/>'
                 f'<line class="guide" x1="{X(i):.1f}" x2="{X(i):.1f}" y1="{fp[i][1]:.1f}" y2="{T + ph}"/>'
                 f'<circle class="dot dot-sur" cx="{X(i):.1f}" cy="{sp[i][1]:.1f}" r="{5 if i == 8 else 3.5}"/>'
                 f'<circle class="dot dot-fuel" cx="{X(i):.1f}" cy="{fp[i][1]:.1f}" r="{5 if i == 8 else 3.5}"/>'
                 + tip(X(i), fp[i][1], [MONTHS_LONG[i], f"Fuel {FUEL[i]} c · index {SURCH[i]}"], W)
                 + '</g>')
    o.append('</svg>')
    return "".join(o)


def spark_svg(values, cls, w=240, h=44, labels=None):
    lo, hi = min(values), max(values)
    pad = 5
    n = len(values)
    X = lambda i: pad + i * (w - 2 * pad) / (n - 1)
    Y = lambda v: pad + (h - 2 * pad) * (1 - (v - lo) / ((hi - lo) or 1))
    pts = [(X(i), Y(v)) for i, v in enumerate(values)]
    d = smooth_path(pts) if n > 2 else f"M{pts[0][0]:.1f},{pts[0][1]:.1f} L{pts[1][0]:.1f},{pts[1][1]:.1f}"
    o = [f'<svg class="spark {cls}" viewBox="0 0 {w} {h}" aria-hidden="true">']
    if n > 2:
        o.append(f'<path class="spark-area" d="{d} L{pts[-1][0]:.1f},{h} L{pts[0][0]:.1f},{h} Z"/>')
    o.append(f'<path class="spark-line draw" pathLength="1" d="{d}"/>')
    if n == 2:
        o.append(f'<circle class="spark-dot0" cx="{pts[0][0]:.1f}" cy="{pts[0][1]:.1f}" r="3"/>')
    o.append(f'<circle class="spark-dot" cx="{pts[-1][0]:.1f}" cy="{pts[-1][1]:.1f}" r="3.5"/></svg>')
    return "".join(o)


def donut_svg(size=260):
    import math
    r, sw = 96, 30
    c = size / 2
    circ = 2 * math.pi * r
    o = [f'<svg class="donut-svg" viewBox="0 0 {size} {size}" role="img" aria-labelledby="donutT">'
         '<title id="donutT">Donut chart of the Q3 cost mix: wages 38%, fuel 31%, fleet lease 17%, depots 9%, other 5%.</title>'
         f'<circle class="donut-track" cx="{c}" cy="{c}" r="{r}"/>']
    acc = 0
    gap = 2.2
    for name, v, key in COSTS:
        seg = circ * v / 100
        o.append(f'<circle class="seg seg-{key}" data-key="{key}" tabindex="0" aria-label="{name}: {v}%" style="--i:{len([1 for x in COSTS if x[1] > v])}" cx="{c}" cy="{c}" r="{r}" stroke-width="{sw}" '
                 f'stroke-dasharray="{seg - gap:.2f} {circ - seg + gap:.2f}" stroke-dashoffset="{-acc:.2f}" '
                 f'transform="rotate(-90 {c} {c})"/>')
        acc += seg
    o.append('</svg>')
    return "".join(o)
