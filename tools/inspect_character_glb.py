"""Parse browser-ready glTF binary header, skin attachments, geometry and clips."""
import argparse
import json
import struct
from pathlib import Path

def inspect(path):
    b = path.read_bytes()
    magic, version, size, json_size, kind = struct.unpack_from("<4sIIII", b)
    if (magic, version, size, kind) != (b"glTF", 2, len(b), 0x4E4F534A):
        raise ValueError("Invalid glTF 2 GLB container: " + str(path))
    j = json.loads(b[20 : 20 + json_size])
    skins = j.get("skins", [])
    if not skins:
        raise ValueError("Static geometry is not an acceptable character rig.")
    accessible = {n["mesh"] for n in j["nodes"] if "skin" in n and "mesh" in n}
    if not accessible:
        raise ValueError("No rendered mesh is attached to the skeleton.")
    clips = {a.get("name"): len(a.get("channels", [])) for a in j.get("animations", [])}
    if any(not clips.get(name) for name in ("Idle", "Walk", "Talk", "Gesture", "Guard")):
        raise ValueError("Missing gameplay movement clip.")
    positions = {
        p["attributes"]["POSITION"]
        for i in accessible
        for p in j["meshes"][i]["primitives"]
    }
    return {"file": path.name, "bytes": len(b), "joints": max(len(s["joints"]) for s in skins),
            "skinned_meshes": len(accessible),
            "skinned_vertices": sum(j["accessors"][i]["count"] for i in positions),
            "clips": clips}

if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("assets", type=Path, nargs="+")
    print(json.dumps([inspect(p) for p in a.parse_args().assets], indent=2))
