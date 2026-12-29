"""Decode EXP-23 judge runs with the packet keys. Usage: python3 -I score.py <packets_dir> <results_dir>..."""
import sys, json, pathlib, statistics as st
packets = pathlib.Path(sys.argv[1])
rows = []
for rdir in sys.argv[2:]:
    for f in sorted(pathlib.Path(rdir).glob("*.json")):
        res = json.loads(f.read_text()); key = json.loads((packets / f.stem / "key.json").read_text())["key"]
        rank = [key[l] for l in res["rank"]]
        for l, sc in res["scores"].items():
            rows.append({"judge": pathlib.Path(rdir).name, "run": f.stem, "brief": f.stem.split("-")[0], "rung": key[l], "mean6": sum(sc[:6]) / 6, "motion": sc[6], "pos": rank.index(key[l]) + 1})
        print(f.stem, " > ".join(rank))
rungs = ["R1", "R2", "R3", "R4", "T0", "T1", "T2"]
print("\nrung  mean6  motion  mean-rank")
for r in rungs:
    x = [y for y in rows if y["rung"] == r]
    if x: print(f"{r:4}  {st.mean(y['mean6'] for y in x):5.2f}  {st.mean(y['motion'] for y in x):5.2f}  {st.mean(y['pos'] for y in x):5.2f}")
docs = {"B1", "B2", "B3", "B4", "B5", "B6"}
runs = {(y["judge"], y["run"]) for y in rows if y["brief"] in docs}
pos = {(y["judge"], y["run"], y["rung"]): y["pos"] for y in rows}
ge = sum(pos[(j, r, "T1")] < pos[(j, r, "R2")] for j, r in runs)
print(f"\ncriterion 1: T1 above R2 in {ge} of {len(runs)} document judgements")
m = lambda r: st.mean(y["mean6"] for y in rows if y["rung"] == r and y["brief"] in docs)
if runs: print(f"criterion 2: T1 {m('T1'):.2f} vs R3 {m('R3'):.2f} (gap {m('R3') - m('T1'):.2f})")
