import {readFile,writeFile} from 'node:fs/promises';
const project = new URL('../',import.meta.url);
const replacements = {STYLE:'style.css', CLINICAL:'clinical.js', CONTENT:'content.js', UI:'ui.js'};
let page=await readFile(new URL('src/page.html',project),'utf8');
for(const [tag,file] of Object.entries(replacements)){
  const content=await readFile(new URL('src/'+file,project),'utf8');
  page=page.replace('/*'+tag+'*/',()=>content);
}
const output=new URL('index.html',project);
if(process.argv.includes('--check')){
  if(page!==await readFile(output,'utf8')) throw Error('index.html 与 src/ 不一致，请运行 node scripts/build.mjs');
}else await writeFile(output,page);
