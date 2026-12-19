import {mkdtempSync,readdirSync,cpSync,readFileSync,writeFileSync,symlinkSync,mkdirSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const baseline=path.resolve(process.argv[2]||process.cwd());
const output=path.resolve(process.argv[3]||'dist-gold');
const shared=process.argv[4]?path.resolve(process.argv[4]):null;
const repo=path.dirname(fileURLToPath(import.meta.url));
const build=mkdtempSync(path.join(tmpdir(),'veyr-gold-runtime-'));
for(const file of ['index.html','vite.config.js','package.json','web3d','tools/materialize-models.mjs']){
 mkdirSync(path.dirname(path.join(build,file)),{recursive:true});
 cpSync(path.join(baseline,file),path.join(build,file),{recursive:true});
}
symlinkSync(realpathSync(path.join(baseline,'node_modules')),path.join(build,'node_modules'));
const game=path.join(build,'web3d','game.js');
cpSync(path.join(repo,'gold','signal-data.json'),path.join(build,'web3d','gold-signal.json'));
cpSync(path.join(repo,'gold','brace-data.json'),path.join(build,'web3d','gold-brace.json'));
let s=readFileSync(game,'utf8');
function once(from,to){if(s.split(from).length!==2)throw new Error('gold source anchor changed: '+from);s=s.replace(from,to);}
once("const key='veyr-web3d-save-v1';","const key='veyr-gold-no-persistence';");
once("try{const raw=localStorage.getItem(key);if(raw){state=restore(JSON.parse(raw));hasSave=true;}}catch{}","/* Proof view intentionally ignores production saves. */");
once("const save=()=>{try{localStorage.setItem(key,JSON.stringify({...state,battle:null,route:state.route==='çatışma'&&!state.outcome?null:state.route}));}catch{}refresh();};","const save=()=>refresh();");
once("try{silent=localStorage.getItem('veyr-silent')==='1';}catch{}","silent=true; // Proof iframe does not change the player's audio preference.");
once("try{localStorage.setItem('veyr-silent',silent?'1':'0');}catch{}","/* proof audio is local to this iframe */");
once("import * as T from 'three';","import * as T from 'three';\nimport goldSignal from './gold-signal.json';\nimport goldBrace from './gold-brace.json';");
once("for(const c of [hero,mira,guard]){restorePortrait","restoreGoldSignal();\n for(const c of [hero,mira,guard]){restorePortrait");
once("turnBody(hero,turnStep);turnBody(mira,miraStep);","turnBody(hero,turnStep);turnBody(mira,miraStep);applyGoldSignal();");
const hook=readFileSync(path.join(repo,'gold','bridge.txt'),'utf8');
once("boot().catch(e=>","\n"+hook+"\nboot().catch(e=>");
writeFileSync(game,s);
execFileSync('npm',shared?['run','build','--','--base','/']:['run','build'],{cwd:build,stdio:'inherit'});
mkdirSync(output,{recursive:true});
if(shared){
 mkdirSync(path.join(output,'oyun'),{recursive:true});mkdirSync(path.join(shared,'assets'),{recursive:true});
 cpSync(path.join(build,'dist','index.html'),path.join(output,'oyun','index.html'));
 for(const file of readdirSync(path.join(build,'dist','assets'))){const target=path.join(shared,'assets',file),source=path.join(build,'dist','assets',file);try{if(readFileSync(target).equals(readFileSync(source)))continue;throw new Error('asset filename already exists with different bytes: '+file);}catch(e){if(e.code!=='ENOENT')throw e;}cpSync(source,target);}
}else cpSync(path.join(build,'dist'),path.join(output,'oyun'),{recursive:true});
for(const file of ['index.html','stage.css','stage.mjs'])cpSync(path.join(repo,'gold',file),path.join(output,file));
console.log('gold prepared '+output);
