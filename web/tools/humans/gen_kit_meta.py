"""Regenerate src/scene/humans/kitMeta.ts from out/human_*_meta.json."""
import json, sys, os
out_dir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'out')
dst = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '../../src/scene/humans/kitMeta.ts')
head = '''/**
 * Generated from blender/out/human_*_meta.json (tools/humans/gen_kit_meta.py).
 * Per-part triangle counts (full / low-tier LOD), the default colours of the
 * accent slots of body/legs/feet parts, and the fixed palette colours
 * (eyes, stripes, metal...) that live from palette slot 32 up.
 */

export interface HumanPartMeta { kind: string; style: string; defaults: Record<string, string>; tris: number; trisLow: number }
export interface HumanKitMeta { fixed: string[]; clips: string[]; parts: Record<string, HumanPartMeta> }
'''
body = head
for g in ('male', 'female'):
    d = json.load(open(os.path.join(out_dir, f'human_{g}_meta.json')))
    m = {'fixed': d['fixed'], 'clips': d['clips'], 'parts': d['parts']}
    body += f"\nexport const {g.upper()}_KIT_META: HumanKitMeta = " + json.dumps(m, indent=1) + ";\n"
open(dst, 'w').write(body)
print('wrote', dst)
