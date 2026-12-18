import numpy as np
import trimesh


def z_up_to_gltf_y_up(vertices):
    vertices = np.asarray(vertices, dtype=np.float64)
    return np.column_stack([vertices[:, 0], vertices[:, 2], -vertices[:, 1]])


def duplicate_faces_for_double_sided(faces):
    faces = np.asarray(faces, dtype=np.uint32)
    reversed_faces = faces[:, [0, 2, 1]]
    return np.vstack([faces, reversed_faces]).astype(np.uint32)


def export_glb(vertices, faces, path, origin=None, double_sided=True):
    vertices = np.asarray(vertices, dtype=np.float64)
    faces = np.asarray(faces, dtype=np.uint32)

    if vertices.ndim != 2 or vertices.shape[1] != 3:
        raise ValueError(f"Invalid vertices shape: {vertices.shape}")
    if faces.ndim != 2 or faces.shape[1] != 3:
        raise ValueError(f"Invalid faces shape: {faces.shape}")
    if len(vertices) == 0:
        raise ValueError("Empty vertices")
    if len(faces) == 0:
        raise ValueError("Empty faces")
    if not np.all(np.isfinite(vertices)):
        raise ValueError("Vertices contain NaN or Inf")
    if not np.all(np.isfinite(faces)):
        raise ValueError("Faces contain NaN or Inf")

    if origin is not None:
        origin = np.asarray(origin, dtype=np.float64)
        vertices = vertices - origin

    gltf_vertices = z_up_to_gltf_y_up(vertices).astype(np.float32)
    export_faces = duplicate_faces_for_double_sided(faces) if double_sided else faces

    mesh = trimesh.Trimesh(vertices=gltf_vertices, faces=export_faces, process=False)
    mesh.visual.face_colors = [75, 110, 115, 170]
    mesh.export(path)
