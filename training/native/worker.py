"""Run only inside the local read-restricted renderer sandbox."""

import ast, json, sys, math
import bpy, sand3d as s
from mathutils import Matrix
from sand3d import solids

original = solids.revolve


def revolve(name, profile, angle=360):
    o = original(name, profile, angle)
    if angle == 360:
        pts, _, loops, _ = solids._in_plane(profile).mesh()
        if len(loops) == 1:
            o.data["profile"] = json.dumps([[*pts[i]] for i in loops[0]])
            o.data["segments"] = s._core.segments(max(x for x, y in pts), angle)
    return o


solids.revolve = s.revolve = revolve


def run(row):
    s.empty_scene()
    tree = ast.parse(row["program"])
    for n in ast.walk(tree):
        if isinstance(n, (ast.Import, ast.ImportFrom)):
            libs = (
                [a.name for a in n.names] if isinstance(n, ast.Import) else [n.module]
            )
            if any(
                lib
                not in [
                    "sand3d",
                    "math",
                    "random",
                    "itertools",
                    "functools",
                    "collections",
                ]
                for lib in libs
            ):
                raise ValueError("import")
        if isinstance(n, ast.Attribute) and (
            n.attr.startswith("_") or n.attr in ["export", "empty_scene"]
        ):
            raise ValueError("attribute")
        if isinstance(n, ast.Name) and (
            n.id.startswith("_" + "_")
            or n.id
            in "eval exec open compile getattr setattr globals vars locals breakpoint input help delattr".split()
        ):
            raise ValueError("builtin")
    ns = {}
    exec(compile(tree, "recipe", "exec"), ns)
    root = ns[row["entry"]]().root
    bpy.context.view_layer.update()
    scale = s._core.MM / 1000
    parts = []
    for ob in root.children_recursive:
        if ob.type == "EMPTY":
            continue
        if ob.type != "MESH" or ob.modifiers or len(ob.data.materials) > 1:
            raise ValueError("complex part")
        m = ob.data
        if not m.vertices or len(m.vertices) > 6000 or len(parts) >= 48:
            raise ValueError("complexity")
        mat = ob.active_material
        rgb = mat.diffuse_color[:3] if mat else [0.6] * 3
        if mat and mat.node_tree:
            bs = next(
                (n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None
            )
            if bs:
                rgb = bs.inputs["Base Color"].default_value[:3]
        color = "#" + "".join(
            "%02x"
            % round(
                255
                * min(
                    1,
                    max(
                        0,
                        12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055,
                    ),
                )
            )
            for x in rgb
        )
        t = (
            Matrix.Rotation(-math.pi / 2, 4, "X")
            @ ob.matrix_world
            @ Matrix.Rotation(math.pi / 2, 4, "X")
        )
        t.translation *= scale
        if t.to_3x3().determinant() <= 0:
            raise ValueError("reflected")
        p = dict(
            name=ob.name,
            color=color,
            matrix=[x for col in t.col for x in col],
            vertices=[[x * scale for x in v.co] for v in m.vertices],
            triangles=[list(f.vertices) for f in m.loop_triangles],
        )
        if "profile" in m:
            p.update(
                profile=[[x * scale, y * scale] for x, y in json.loads(m["profile"])],
                segments=m["segments"],
            )
        parts.append(p)
    if not parts:
        raise ValueError("empty")
    return parts


with open("output", "w") as out:
    for row in json.load(open("input")):
        try:
            line = json.dumps(dict(id=row["id"], parts=run(row)), allow_nan=False)
        except Exception as e:
            line = json.dumps(dict(id=row["id"], error=str(e)[:120]))
        print(line, file=out, flush=True)
