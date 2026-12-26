"""QA: parse every staged GLB, verify meshopt + embedded textures + stats."""
import struct,json,os,glob
ROOT=os.path.expanduser("~/workspace/scrapyard-hardening-2026-12-26/laneD")
stats=json.load(open(f"{ROOT}/qa/stats.json"))
rows=[]
for path in sorted(glob.glob(f"{ROOT}/models/*.glb")):
    name=os.path.basename(path)[:-4]; d=open(path,"rb").read()
    assert d[:4]==b"glTF", name
    ln=struct.unpack("<I",d[12:16])[0]; j=json.loads(d[20:20+ln])
    ext=j.get("extensionsUsed",[])
    imgs=j.get("images",[])
    assert "EXT_meshopt_compression" in ext, (name,ext)
    assert all("bufferView" in i for i in imgs), name  # embedded, no external refs
    assert not any("uri" in i for i in imgs), name
    nodes=[n.get("name","") for n in j.get("nodes",[])]
    png=f"{ROOT}/renders/{name}.png"; assert os.path.getsize(png)>10000, png
    s=stats[name]
    rows.append((name,len(d),s["tris"],s["draw_calls"],len(j.get("materials",[])),
                 len(imgs),s["dims_m"]))
    print(f"{name:28s} {len(d)/1024:7.0f} KiB tris={s['tris']:6d} draws={s['draw_calls']:2d} "
          f"mats={len(j.get('materials',[])):2d} imgs={len(imgs)} dims={s['dims_m']} nodes={len(nodes)}")
base=[r for r in rows if "_t1_" not in r[0] and "_t3_" not in r[0]]
print(f"\nBASE 10 total {sum(r[1] for r in base)/1048576:.2f} MiB, "
      f"avg {sum(r[1] for r in base)/len(base)/1024:.0f} KiB, "
      f"max tris {max(r[2] for r in base)}, max draws {max(r[3] for r in base)}")
print(f"ALL {len(rows)} GLBs total {sum(r[1] for r in rows)/1048576:.2f} MiB")
print("QA PASS: meshopt + embedded textures + renders present for all")
