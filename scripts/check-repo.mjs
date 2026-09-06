import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const files=[...new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean))];
const assert=(condition,message)=>{if(!condition)throw new Error(message);};
const textExtensions=new Set(['.js','.mjs','.json','.md','.html','.css','.yml','.yaml','.txt']);
const required=['README.md','AGENTS.md','CONTRIBUTING.md','CHANGELOG.md','ASSET_SOURCES.md','docs/STATUS.md','.github/workflows/validate.yml','.github/pull_request_template.md','.openai/hosting.json','dist/index.html','dist/vendor/LICENSE','history/pre-github.bundle','history/manifest.json'];
for(const file of required)assert(existsSync(resolve(root,file)),`Missing ${file}`);

let modules=0,textFiles=0;
for(const file of files){
  const path=resolve(root,file);if(!existsSync(path)||!statSync(path).isFile())continue;
  const ext=extname(file);if(!textExtensions.has(ext)&&!file.split('/').at(-1).startsWith('.'))continue;
  const source=readFileSync(path,'utf8');textFiles++;
  assert(!source.includes(String.fromCodePoint(0x2014)),`Em dash in ${file}`);
  if(['.js','.mjs'].includes(ext)){
    execFileSync(process.execPath,['--check',path],{stdio:'pipe'});modules++;
    const imports=source.matchAll(/(?:from\s*|import\s*\()\s*['"](\.[^'"]+)['"]/g);
    for(const match of imports)assert(existsSync(resolve(dirname(path),match[1])),`Missing import in ${file}: ${match[1]}`);
  }
  if(ext==='.json')JSON.parse(source);
  if(file.endsWith('.md'))for(const match of source.matchAll(/\]\(([^)]+)\)/g)){
    const link=match[1].split('#')[0];if(!link||/^[a-z][a-z0-9+.-]*:/i.test(link))continue;
    assert(existsSync(resolve(dirname(path),link)),`Broken document link in ${file}: ${link}`);
  }
}
const html=readFileSync(resolve(root,'dist/index.html'),'utf8');
for(const match of html.matchAll(/(?:src|href)=["'](\.\/[^"']+)["']/g))assert(existsSync(resolve(root,'dist',match[1])),`Missing page asset ${match[1]}`);
const hosting=JSON.parse(readFileSync(resolve(root,'.openai/hosting.json'),'utf8'));
assert(hosting.static?.directory==='dist'&&hosting.project_id,'Missing Site identity or static output directory');
const manifest=JSON.parse(readFileSync(resolve(root,'dist/assets/manifest.json'),'utf8'));
let textureBytes=0,textures=0;
for(const asset of manifest.assets)for(const map of asset.maps){
  assert(map.path===`dist/assets/${map.filename}`,`Non-portable asset path: ${map.filename}`);
  const data=readFileSync(resolve(root,map.path));
  assert(data.length===map.bytes,`Asset size mismatch: ${map.filename}`);
  assert(createHash('sha256').update(data).digest('hex')===map.sha256,`Asset hash mismatch: ${map.filename}`);
  textureBytes+=data.length;textures++;
}
assert(textureBytes===manifest.total_texture_bytes,'Texture byte total mismatch');
const backup=JSON.parse(readFileSync(resolve(root,'history/manifest.json'),'utf8'));
const bundle=readFileSync(resolve(root,'history',backup.filename));
assert(bundle.length===backup.bytes&&createHash('sha256').update(bundle).digest('hex')===backup.sha256,'Original history bundle changed');
execFileSync('git',['bundle','verify',resolve(root,'history',backup.filename)],{cwd:root,stdio:'pipe'});
const refs=execFileSync('git',['bundle','list-heads',resolve(root,'history',backup.filename)],{cwd:root,encoding:'utf8'}).trim().split('\n');
assert(JSON.stringify(refs)===JSON.stringify(backup.refs),'Original history refs changed');
console.log(`Repository checks passed: ${modules} modules, ${textFiles} text files, ${textures} textures, original history bundle.`);
