import {mkdtempSync,copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';import path from 'node:path';import {gunzipSync} from 'node:zlib';
const dst=mkdtempSync(path.join(tmpdir(),'veyr-godot-proof-'));mkdirSync(path.join(dst,'assets','atlas'),{recursive:true});
for(const f of ['bench.gd','benchmark.tscn','project.godot'])copyFileSync(new URL(f,import.meta.url),path.join(dst,f));
const asset=new URL('../../web3d/assets/',import.meta.url);
writeFileSync(path.join(dst,'assets','mira.glb'),gunzipSync(readFileSync(new URL('mira-atlas.glb.gz',asset))));
for(const f of ['quay-diffuse.webp','quay-normal.webp','quay-rough.webp'])copyFileSync(new URL('atlas/'+f,asset),path.join(dst,'assets','atlas',f));
console.log(dst);
