"""Export the data of the network section of the dashboard.

Same steps as notebooks/04_network_analysis.ipynb (same features, threshold, Louvain seed and
random networks), run for the two periods. The result is saved in
site/network_data.js, which index.html loads next to network_section.js.

Run from anywhere:  python scripts/export_network_data.py
"""
import json
import random
from pathlib import Path

import networkx as nx
import pandas as pd
from networkx.algorithms import bipartite

HERE = Path(__file__).resolve().parent
DATA = HERE.parent / "data" / "clean" / "Big Dataset.csv"
OUT = HERE.parent / "site" / "network_data.js"

big_df_raw = pd.read_csv(DATA)
regions = [r for r in big_df_raw[big_df_raw["Sex"] == "Total"]["Region"].unique() if r != "Not specified"]

NORTH = ["Piemonte", "Valle d'Aosta", "Liguria", "Lombardia", "Trentino-Alto Adige",
         "Veneto", "Friuli-Venezia Giulia", "Emilia-Romagna"]
CENTRE = ["Toscana", "Umbria", "Marche", "Lazio"]
MACRO = {r: ("North" if r in NORTH else "Centre" if r in CENTRE else "South & islands") for r in regions}
MACRO_ORDER = ["North", "Centre", "South & islands"]
geo_groups = [{r for r in regions if MACRO[r] == m} for m in MACRO_ORDER]

features_5 = ["Physical violence", "Psychological violence", "Economic violence", "Sexual violence", "Threats"]
features_6 = features_5 + ["Stalking"]

# (longitude, latitude), used to place the regions "on the map"
GEO = {"Piemonte": (7.9, 45.05), "Valle d'Aosta": (7.4, 45.75), "Liguria": (8.6, 44.3), "Lombardia": (9.8, 45.6),
       "Trentino-Alto Adige": (11.2, 46.45), "Veneto": (12.0, 45.6), "Friuli-Venezia Giulia": (13.1, 46.1),
       "Emilia-Romagna": (11.0, 44.5), "Toscana": (11.0, 43.35), "Umbria": (12.5, 42.95), "Marche": (13.2, 43.35),
       "Lazio": (12.75, 41.95), "Abruzzo": (13.9, 42.25), "Molise": (14.6, 41.68), "Campania": (14.85, 40.9),
       "Puglia": (16.5, 41.05), "Basilicata": (16.0, 40.45), "Calabria": (16.35, 39.0), "Sicilia": (14.1, 37.55),
       "Sardegna": (9.0, 40.05)}

net_df = big_df_raw[(big_df_raw["Sex"] == "Total") & (big_df_raw["Region"].isin(regions))]


def project(B):
    # similarity S = I / min(d) between regions, keep only the strong links (S >= 2/3)
    P = bipartite.overlap_weighted_projected_graph(B, regions, jaccard=False)
    G = nx.Graph()
    G.add_nodes_from(regions)
    # P gives its links in a different order at every run: sorted, Louvain always gets the same network
    for u, v, d in sorted(P.edges(data=True)):
        if d["weight"] >= 2 / 3 - 1e-9:
            G.add_edge(u, v, weight=d["weight"])
    return G


def fake_italy(B, seed):
    # swap the partners of two random edges, 400 times: degrees stay the same
    rng = random.Random(seed)
    F = B.copy()
    edges = [(r, f) for r in regions for f in F[r]]
    for _ in range(400):
        (r1, f1), (r2, f2) = rng.sample(edges, 2)
        if r1 != r2 and f1 != f2 and not F.has_edge(r1, f2) and not F.has_edge(r2, f1):
            F.remove_edge(r1, f1); F.remove_edge(r2, f2)
            F.add_edge(r1, f2); F.add_edge(r2, f1)
            edges.remove((r1, f1)); edges.remove((r2, f2))
            edges += [(r1, f2), (r2, f1)]
    return F


def modularity_of(B):
    G = project(B)
    comms = nx.community.louvain_communities(G, weight="weight", seed=1)
    return nx.community.modularity(G, comms, weight="weight")


def build(years, features, label):
    period = net_df[net_df["Year"].isin(years)]
    counts = period.groupby("Region")[features].sum()
    shares = counts.div(counts.sum(axis=1), axis=0)
    italy = counts.sum() / counts.values.sum()

    # bipartite network: a region is linked to the types it reports more than Italy as a whole
    B = nx.Graph()
    B.add_nodes_from(regions, bipartite=0)
    B.add_nodes_from(features, bipartite=1)
    for r in regions:
        for f in features:
            if shares.loc[r, f] > italy[f]:
                B.add_edge(r, f)

    G = project(B)
    comms = nx.community.louvain_communities(G, weight="weight", seed=1)
    M = nx.community.modularity(G, comms, weight="weight")
    M_geo = nx.community.modularity(G, geo_groups, weight="weight")
    fake = [modularity_of(fake_italy(B, s)) for s in range(300)]
    share = sum(m >= M for m in fake) / len(fake)
    kk = nx.kamada_kawai_layout(G)
    groups = sorted([sorted(c) for c in comms], key=lambda c: (-len(c), c[0]))

    print(f"{label}: {G.number_of_edges()} links, modularity {M:.2f} vs North/Centre/South {M_geo:.2f}, "
          f"random networks doing as well {share:.0%}")
    return {
        "label": label,
        "types": features,
        "italy": {f: round(float(italy[f]), 4) for f in features},
        "shares": {r: {f: round(float(shares.loc[r, f]), 4) for f in features} for r in regions},
        "above": {r: sorted(B[r]) for r in regions},
        "edges": [[u, v, round(d["weight"], 3)] for u, v, d in G.edges(data=True)],
        "groups": groups,
        "M": round(M, 4), "M_geo": round(M_geo, 4),
        "fake": [round(m, 4) for m in fake], "share": share,
        "kk": {r: [round(float(x), 4), round(float(y), 4)] for r, (x, y) in kk.items()},
    }


data = {
    "regions": regions, "macro": MACRO, "geo": GEO,
    "periods": {
        "covid": build([2020, 2021], features_5, "COVID-19 · 2020–21"),
        "after": build([2023, 2024], features_6, "After COVID · 2023–24"),
    },
}

OUT.write_text("// Made by scripts/export_network_data.py, do not edit by hand.\n"
               "window.NETWORK_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")
print("saved", OUT)
