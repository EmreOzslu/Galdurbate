// The repository stores new character GLBs as gzip archives. Vite serves plain GLB.
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';
for(const n of ['mira-human','izci-human','izci-form','mira-atlas','mira-veyrliman','ferry-cabin']){
 const base=new URL('../web3d/assets/'+n+'.glb',import.meta.url);
 const revision=gunzipSync(readFileSync(new URL(base.href+'.gz')));
 if(revision.readUInt32LE(0)!==0x46546c67||revision.readUInt32LE(8)!==revision.length)throw new Error('Invalid GLB: '+n);
 writeFileSync(base,revision);
}
