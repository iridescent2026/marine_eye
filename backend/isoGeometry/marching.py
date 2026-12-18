import numpy as np
import pyvista as pv
from pyproj import Transformer

from backend.core import data_source

to_ecef = Transformer.from_crs("EPSG:4979", "EPSG:4978", always_xy=True)
to_geo = Transformer.from_crs("EPSG:4978", "EPSG:4979", always_xy=True)


def triangle_area(a, b, c):
    return 0.5 * np.linalg.norm(np.cross(b - a, c - a))


def find_non_collinear_points(verts_ecef, min_area=1e3):
    n = len(verts_ecef)
    if n < 3:
        raise ValueError("Not enough vertices")

    idx0, idx1, idx2 = 0, n // 3, 2 * n // 3
    p0, p1, p2 = verts_ecef[idx0], verts_ecef[idx1], verts_ecef[idx2]

    if triangle_area(p0, p1, p2) > min_area:
        return np.array([p0, p1, p2]), [idx0, idx1, idx2]

    step = max(1, n // 50)
    for i in range(0, n, step):
        for j in range(i + 1, n, step):
            for k in range(j + 1, n, step):
                a, b, c = verts_ecef[i], verts_ecef[j], verts_ecef[k]
                if triangle_area(a, b, c) > min_area:
                    return np.array([a, b, c]), [i, j, k]

    raise ValueError("Could not find non-collinear points")


def build_valid_cell_mask(valid_xyz):
    return (
        valid_xyz[:-1, :-1, :-1]
        & valid_xyz[1:, :-1, :-1]
        & valid_xyz[:-1, 1:, :-1]
        & valid_xyz[1:, 1:, :-1]
        & valid_xyz[:-1, :-1, 1:]
        & valid_xyz[1:, :-1, 1:]
        & valid_xyz[:-1, 1:, 1:]
        & valid_xyz[1:, 1:, 1:]
    )


def run_marching_cubes_ecef(
    time_idx,
    iso_value,
    variable="temperature",
    region="global",
    verbose=True,
):
    raw_vol = data_source.get_field(variable, time_idx, region).astype(np.float32)
    lon, lat, depth = data_source.get_coords(variable, region)
    depth = depth.astype(np.float64)
    lat = lat.astype(np.float64)
    lon = lon.astype(np.float64)

    nz, ny, nx = raw_vol.shape

    field_xyz = raw_vol.transpose(2, 1, 0)  # (nx, ny, nz)
    valid_xyz = np.isfinite(field_xyz)
    field_xyz_filled = np.where(valid_xyz, field_xyz, iso_value).astype(np.float32)

    lon3, lat3, depth3 = np.meshgrid(lon, lat, depth, indexing="ij")
    height3 = -depth3
    x, y, z = to_ecef.transform(
        lon3.ravel(order="F"), lat3.ravel(order="F"), height3.ravel(order="F")
    )
    points = np.column_stack([x, y, z]).astype(np.float64)

    grid = pv.StructuredGrid()
    grid.dimensions = (nx, ny, nz)
    grid.points = points
    grid.point_data["field"] = field_xyz_filled.ravel(order="F")

    valid_cell = build_valid_cell_mask(valid_xyz)
    invalid_cell_ids = np.flatnonzero((~valid_cell).ravel(order="F"))
    if len(invalid_cell_ids) > 0:
        grid = grid.hide_cells(invalid_cell_ids)

    mesh = grid.contour(isosurfaces=[float(iso_value)], scalars="field")
    if mesh.n_points == 0 or mesh.n_cells == 0:
        raise ValueError(f"Empty contour mesh for iso_value={iso_value}, time_idx={time_idx}")

    mesh = mesh.triangulate()
    mesh = mesh.clean(tolerance=0.0)

    verts_ecef = np.asarray(mesh.points, dtype=np.float64)
    faces_raw = mesh.faces.reshape(-1, 4)
    if not np.all(faces_raw[:, 0] == 3):
        raise ValueError("Contour mesh contains non-triangle faces.")
    faces = faces_raw[:, 1:4].astype(np.uint32)

    center = verts_ecef.mean(axis=0).astype(np.float64)
    radius = float(np.linalg.norm(verts_ecef - center, axis=1).max())

    control_src, control_indices = find_non_collinear_points(verts_ecef)
    control_dst = control_src.copy()

    if verbose:
        lon_v, lat_v, h_v = to_geo.transform(
            verts_ecef[:, 0], verts_ecef[:, 1], verts_ecef[:, 2]
        )
        print("[MARCHING CUBES] volume:", raw_vol.shape)
        print("  geo range lon:", float(np.nanmin(lon_v)), float(np.nanmax(lon_v)),
              "lat:", float(np.nanmin(lat_v)), float(np.nanmax(lat_v)))
        print("  vertices:", len(verts_ecef), "faces:", len(faces))
        print("  bounding sphere center:", center, "radius:", radius)

    meta = {
        "frame": "ECEF",
        "bounding_sphere": {"center": center.tolist(), "radius": radius},
        "vertices": int(len(verts_ecef)),
        "faces": int(len(faces)),
        "control_points": [
            {
                "id": int(i),
                "vertex_index": int(control_indices[i]),
                "source_ecef": control_src[i].tolist(),
                "target_ecef": control_dst[i].tolist(),
            }
            for i in range(3)
        ],
        "note": "ECEF StructuredGrid contour with invalid cells hidden",
    }

    return verts_ecef, faces, meta
