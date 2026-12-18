"""Pack opaque base-color maps in a GLB for the web, preserving all other buffers."""
import argparse
import copy
import io
import json
from pathlib import Path
import struct
from PIL import Image

def align(data, char=b"\0"):
    return data + char * (-len(data) % 4)

def pack(source, output, max_size=1024):
    b=source.read_bytes()
    magic,ver,_,sz,kind=struct.unpack_from("<4s4I",b)
    assert (magic,ver,kind)==(b"glTF",2,0x4E4F534A)
    j=json.loads(b[20:20+sz]); views=j["bufferViews"]; binary=b[28+sz:]
    textures=j.get("textures",[])
    images=j.get("images",[])
    color=set()
    other=set()
    def scan(node, key=""):
        if isinstance(node,dict):
            if "index" in node and (key.endswith("Texture") or key=="normalMap"):
                i=node["index"]
                if 0<=i<len(textures) and "source" in textures[i]:
                    (color if key=="baseColorTexture" else other).add(textures[i]["source"])
            for k,obj in node.items():
                scan(obj,k)
        elif isinstance(node,list):
            for child in node:
                scan(child,key)
    scan(j.get("materials",[]))
    replacements={}
    for i in sorted(color-other):
        im=images[i]
        if im.get("mimeType")!="image/png" or "bufferView" not in im:
            continue
        idx=im["bufferView"]; v=views[idx]; offset=v.get("byteOffset",0)
        pic=Image.open(io.BytesIO(binary[offset:offset+v["byteLength"]]))
        if pic.convert("RGBA").getchannel("A").getextrema()!=(255,255):
            continue
        pic=pic.convert("RGB")
        pic.thumbnail((max_size,max_size),Image.Resampling.LANCZOS)
        buf=io.BytesIO();pic.save(buf,"JPEG",quality=91,subsampling=0,optimize=True)
        value=buf.getvalue()
        if len(value)>=v["byteLength"]:
            continue
        replacements[idx]=value;im["mimeType"]="image/jpeg"
    if not replacements:
        output.write_bytes(b)
        return []
    c=copy.deepcopy(views);out=bytearray()
    for i,v in enumerate(c):
        assert v.get("buffer",0)==0 and "extensions" not in v
        offset=v.get("byteOffset",0);data=replacements.get(i,binary[offset:offset+v["byteLength"]])
        views[i]["byteOffset"]=len(out)
        views[i]["byteLength"]=len(data)
        out.extend(align(data))
    j["buffers"][0]["byteLength"]=len(out)
    a=align(json.dumps(j,separators=(",",":")).encode(),b" ")
    output.write_bytes(struct.pack("<4s4I",b"glTF",2,28+len(a)+len(out),len(a),0x4E4F534A)+a+struct.pack("<2I",len(out),0x004E4942)+out)
    return sorted(replacements)

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("source",type=Path);p.add_argument("output",type=Path)
    p.add_argument("--max-size",type=int,default=1024);a=p.parse_args()
    print("Packed views:",pack(a.source,a.output,a.max_size),"bytes:",a.output.stat().st_size)
