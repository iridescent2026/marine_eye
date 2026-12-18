import os
import json
import hashlib
import shutil
import traceback
from typing import Any

import numpy as np

from backend.isoGeometry.marching import run_marching_cubes_ecef
from backend.isoExport.gltf_export import export_glb
from backend.isoExport.b3dm_export import glb_to_b3dm
from backend.isoExport.tileset import build_tileset

BASE_URL = "http://localhost:5002"
CACHE_VERSION = "marine_eye_v3"

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PROJECT_ROOT = os.path.abspath(os.path.join(BACKEND_DIR, ".."))
TILES_ROOT = os.path.join(PROJECT_ROOT, "tiles")


def to_py(obj: Any):
    if isinstance(obj, np.ndarray):
        return obj.tolist()
    if isinstance(obj, (np.floating, np.integer)):
        return obj.item()
    return obj


def make_tileset_key(time_index, iso_value, variable, region):
    text = f"{CACHE_VERSION}_{variable}_{region}_{int(time_index)}_{float(iso_value):.6f}"
    return hashlib.md5(text.encode("utf-8")).hexdigest()


def _build_result(key, glb_path, b3dm_path, tileset_path, cached):
    return {
        "cache_key": key,
        "tileset_url": f"{BASE_URL}/tiles/{key}/tileset.json",
        "b3dm_url": f"{BASE_URL}/tiles/{key}/iso.b3dm",
        "cached": cached,
        "paths": {"glb": glb_path, "b3dm": b3dm_path, "tileset": tileset_path},
    }


def _validate_mesh(verts_ecef, faces):
    verts_ecef = np.asarray(verts_ecef, dtype=np.float64)
    faces = np.asarray(faces, dtype=np.uint32)
    if verts_ecef.ndim != 2 or verts_ecef.shape[1] != 3:
        raise ValueError(f"Invalid verts_ecef shape: {verts_ecef.shape}")
    if faces.ndim != 2 or faces.shape[1] != 3:
        raise ValueError(f"Invalid faces shape: {faces.shape}")
    if len(verts_ecef) == 0 or len(faces) == 0:
        raise ValueError("Empty vertices or faces")
    if not np.all(np.isfinite(verts_ecef)) or not np.all(np.isfinite(faces)):
        raise ValueError("Vertices or faces contain NaN or Inf")
    if faces.max() >= len(verts_ecef):
        raise ValueError(f"Face index out of range: max={faces.max()}, vertices={len(verts_ecef)}")
    return verts_ecef, faces


def _get_bounding_sphere_from_meta(meta):
    bounding_sphere = meta.get("bounding_sphere")
    if not bounding_sphere:
        raise ValueError("Missing meta['bounding_sphere']")
    center_ecef = np.asarray(bounding_sphere["center"], dtype=np.float64)
    radius = float(bounding_sphere["radius"])
    if center_ecef.shape != (3,):
        raise ValueError(f"Invalid center_ecef shape: {center_ecef.shape}")
    if not np.all(np.isfinite(center_ecef)) or not np.isfinite(radius) or radius <= 0:
        raise ValueError("Invalid bounding sphere")
    return center_ecef, radius


def build_tileset_service(time_index, iso_value, variable="temperature", region="global"):
    time_index = int(time_index)
    iso_value = float(iso_value)

    key = make_tileset_key(time_index, iso_value, variable, region)
    out_dir = os.path.join(TILES_ROOT, key)
    glb_path = os.path.join(out_dir, "iso.glb")
    b3dm_path = os.path.join(out_dir, "iso.b3dm")
    tileset_path = os.path.join(out_dir, "tileset.json")

    if (
        os.path.isfile(glb_path)
        and os.path.isfile(b3dm_path)
        and os.path.isfile(tileset_path)
    ):
        print("[TILESET] cache hit:", key)
        return _build_result(key, glb_path, b3dm_path, tileset_path, cached=True)

    os.makedirs(out_dir, exist_ok=True)
    try:
        print("[TILESET] building:", time_index, iso_value, variable, region)
        verts_ecef, faces, meta = run_marching_cubes_ecef(
            time_idx=time_index,
            iso_value=iso_value,
            variable=variable,
            region=region,
            verbose=True,
        )
        verts_ecef, faces = _validate_mesh(verts_ecef, faces)
        center_ecef, radius = _get_bounding_sphere_from_meta(meta)

        local_vertices = verts_ecef - center_ecef
        if not np.all(np.isfinite(local_vertices)):
            raise ValueError("Local vertices contain NaN or Inf")

        export_glb(vertices=local_vertices, faces=faces, path=glb_path, origin=None, double_sided=True)
        if not os.path.isfile(glb_path):
            raise FileNotFoundError(f"GLB was not created: {glb_path}")

        with open(glb_path, "rb") as f:
            glb_bytes = f.read()
        b3dm_bytes = glb_to_b3dm(glb_bytes)
        with open(b3dm_path, "wb") as f:
            f.write(b3dm_bytes)

        tileset = build_tileset(
            b3dm_uri="iso.b3dm",
            center_ecef=center_ecef,
            radius=radius,
            geometric_error=radius,
        )
        tileset = json.loads(json.dumps(tileset, default=to_py))
        with open(tileset_path, "w", encoding="utf-8") as f:
            json.dump(tileset, f, indent=2)

    except Exception as e:
        traceback.print_exc()
        if os.path.exists(out_dir):
            shutil.rmtree(out_dir)
        raise RuntimeError(f"Failed to build tileset: {e}") from e

    return _build_result(key, glb_path, b3dm_path, tileset_path, cached=False)
