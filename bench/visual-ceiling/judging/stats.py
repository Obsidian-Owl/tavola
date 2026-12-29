"""EXP-23 report numbers: rubric means with 95% intervals, ranks, criteria, judge agreement.
Usage: python3 -I stats.py (from judging/)."""
import json, glob, os, statistics as st, math
DOCS = {"B1", "B2", "B3", "B4", "B5", "B6"}
RUNGS = ["R1", "R2", "R3", "R4", "T0", "T1", "T2"]
DIMS = ["first", "type", "layout", "graphics", "polish", "brand", "motion"]
rows = []
for judge in ("claude", "gpt"):
    for f in sorted(glob.glob(f"results/{judge}/*.json")):
        run = os.path.basename(f)[:-5]; key = json.load(open(f"packets-keys/{run}.json"))["key"]
        res = json.load(open(f)); rank = [key[l] for l in res["rank"]]
        for l, sc in res["scores"].items():
            rows.append(dict(judge=judge, run=run, brief=run.split("-")[0], rung=key[l], sc=sc, pos=rank.index(key[l]) + 1))
def ci(xs):
    m = st.mean(xs); h = 1.96 * st.stdev(xs) / math.sqrt(len(xs)) if len(xs) > 1 else 0
    return f"{m:.2f} ± {h:.2f}"
for grp, bs in (("Documents B1-B6", DOCS), ("Apps B7-B8", {"B7", "B8"})):
    print(f"\n### {grp}\n\n| Rung | Mean of 6 (95% CI) | " + " | ".join(DIMS) + " | Mean rank |\n|---|---|" + "---|" * len(DIMS) + "---|")
    for r in RUNGS:
        x = [y for y in rows if y["rung"] == r and y["brief"] in bs]
        print(f"| {r} | {ci([sum(y['sc'][:6]) / 6 for y in x])} | " + " | ".join(f"{st.mean(y['sc'][i] for y in x):.2f}" for i in range(7)) + f" | {st.mean(y['pos'] for y in x):.2f} |")
for judge in ("claude", "gpt", None):
    x = [y for y in rows if (judge is None or y["judge"] == judge) and y["brief"] in DOCS]
    runs = {(y["judge"], y["run"]) for y in x}; pos = {(y["judge"], y["run"], y["rung"]): y["pos"] for y in x}
    c1 = sum(pos[(j, r, "T1")] < pos[(j, r, "R2")] for j, r in runs)
    m = lambda rg: st.mean(sum(y["sc"][:6]) / 6 for y in x if y["rung"] == rg)
    print(f"\n{judge or 'both'}: criterion 1 T1 at or above R2 in {c1} of {len(runs)}; criterion 2 T1 {m('T1'):.2f} vs R3 {m('R3'):.2f}, gap {m('R3') - m('T1'):.2f}")
# Judge agreement: Spearman rho between Claude and GPT ranks for the same packet.
rhos = []
for f in sorted(glob.glob("results/claude/*.json")):
    run = os.path.basename(f)[:-5]
    if not os.path.exists(f"results/gpt/{run}.json"): continue
    a = {y["rung"]: y["pos"] for y in rows if y["judge"] == "claude" and y["run"] == run}
    b = {y["rung"]: y["pos"] for y in rows if y["judge"] == "gpt" and y["run"] == run}
    n = len(a); d2 = sum((a[k] - b[k]) ** 2 for k in a); rhos.append(1 - 6 * d2 / (n * (n * n - 1)))
print(f"\nClaude vs GPT rank agreement: mean Spearman rho {st.mean(rhos):.2f} (min {min(rhos):.2f}) over {len(rhos)} packets")
# Order effect: same judge, two orders.
od = []
for judge in ("claude", "gpt"):
    for b in sorted({y["brief"] for y in rows}):
        a = {y["rung"]: y["pos"] for y in rows if y["judge"] == judge and y["run"] == f"{b}-o1"}
        c = {y["rung"]: y["pos"] for y in rows if y["judge"] == judge and y["run"] == f"{b}-o2"}
        if a and c: n = len(a); od.append(1 - 6 * sum((a[k] - c[k]) ** 2 for k in a) / (n * (n * n - 1)))
print(f"Same judge, two orders: mean Spearman rho {st.mean(od):.2f} (min {min(od):.2f})")
