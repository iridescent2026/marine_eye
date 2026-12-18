"""从 Natural Earth 1:10m 海岸线生成各重点区域 GeoJSON。

对每个海湾：bbox 内岸线点 + 湾口两端点 → concave_hull 生成贴合岸线的凹多边形。
"""
import json
import os

from shapely import concave_hull
from shapely.geometry import MultiPoint

BASE = os.path.dirname(os.path.abspath(__file__))
COAST = json.load(open(os.path.join(BASE, "ne_10m_coastline.json"), encoding="utf-8"))
OUT = os.path.join(BASE, "..", "static", "regions")

all_pts = []
for f in COAST["features"]:
    for a, b in f["geometry"]["coordinates"]:
        all_pts.append((a, b))


def coastline_in(bbox):
    lon0, lat0, lon1, lat1 = bbox
    return [(a, b) for (a, b) in all_pts if lon0 <= a <= lon1 and lat0 <= b <= lat1]


def make_polygon(bbox, mouths=None, ratio=0.18):
    pts = coastline_in(bbox)
    if mouths:
        pts = pts + mouths
    if len(pts) < 4:
        return None
    poly = concave_hull(MultiPoint(pts), ratio=ratio)
    if poly.geom_type != "Polygon" or not poly.is_valid:
        return None
    return poly


# (id, name, kind, bbox, [湾口两端点])
REGIONS = [
    ("hangzhou_bay", "杭州湾", "海湾", (120.5, 29.6, 122.0, 31.0), [(121.9, 30.9), (121.8, 29.9)]),
    ("xiangshan_bay", "象山港", "海湾", (121.3, 29.3, 122.1, 29.75), [(122.0, 29.6), (122.0, 29.5)]),
    ("sanmen_bay", "三门湾", "海湾", (121.3, 28.75, 122.0, 29.25), [(121.9, 29.1), (121.8, 28.9)]),
    ("aiwan_bay", "隘顽湾", "海湾", (121.35, 28.45, 121.85, 28.95), [(121.7, 28.75), (121.65, 28.65)]),
    ("pubagang_bay", "浦坝港", "海湾", (121.35, 28.25, 121.95, 28.7), [(121.75, 28.6), (121.7, 28.45)]),
    ("jiantiaogang_bay", "健跳港", "海湾", (121.35, 28.15, 121.95, 28.6), [(121.75, 28.5), (121.7, 28.35)]),
    ("haimen_bay", "椒江口（台州湾）", "海湾", (121.35, 28.45, 121.95, 28.9), [(121.75, 28.75), (121.7, 28.6)]),
    ("yueqing_bay", "乐清湾", "海湾", (120.85, 27.9, 121.45, 28.45), [(121.25, 28.2), (121.05, 28.15)]),
    ("oujiang_bay", "温州湾（瓯江口）", "海湾", (120.45, 27.6, 121.25, 28.25), [(121.0, 28.0), (120.8, 27.8)]),
    ("feiyun_bay", "飞云江口", "海湾", (120.35, 27.45, 120.95, 27.9), [(120.8, 27.8), (120.6, 27.65)]),
    ("aojiang_bay", "鳌江口", "海湾", (120.35, 27.35, 120.85, 27.7), [(120.7, 27.65), (120.55, 27.5)]),
    ("dongtou_bay", "洞头列岛海域", "海湾", (120.85, 27.55, 121.55, 28.1), [(121.3, 28.0), (121.0, 27.7)]),
    ("zhoushan", "舟山渔场", "渔场", (121.6, 29.4, 123.2, 30.6), None),
    ("ningde", "福建宁德大黄鱼养殖区", "养殖区", (119.5, 26.3, 120.4, 27.1), None),
    ("liaolu_coast", "辽宁山东近海渔场", "渔场", (118.0, 34.0, 123.5, 41.0), None),
]

os.makedirs(OUT, exist_ok=True)
for fid, name, kind, bbox, mouths in REGIONS:
    poly = make_polygon(bbox, mouths)
    if poly is None:
        print(f"[FAIL] {fid} -> no polygon")
        continue
    coords = list(poly.exterior.coords)
    gj = {
        "type": "FeatureCollection",
        "features": [{
            "type": "Feature",
            "properties": {"name": name, "kind": kind},
            "geometry": {"type": "Polygon", "coordinates": [coords]},
        }],
    }
    out_path = os.path.join(OUT, f"{fid}.geojson")
    json.dump(gj, open(out_path, "w", encoding="utf-8"))
    print(f"[OK] {fid:22s} verts={len(coords):4d}  area={poly.area:.4f}")
