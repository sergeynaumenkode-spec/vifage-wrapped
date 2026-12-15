// Zero-dependency offline demo packer, deliberately limited to this repository's
// static, single-line named imports and exported functions/variables. Not a JS bundler.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const root = new URL('../',import.meta.url);
const modules=['src/core.js','src/art.js','src/i18n.js','src/styles.js','src/player.js','demo/data.js','demo/main.js'];
const slot=n=>'module'+n;
export async function buildHTML() {
  const source=[];
  for(const [i,name] of modules.entries()) {
    const file=new URL(name,root);
    const raw=await readFile(file,'utf8');
    const names=[];
    const code=raw.replace(/^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"];$/gm,(_,bindings,ref) => {
      const dependency=modules.findIndex(m => new URL(m,root).href===new URL(ref,file).href);
      if(dependency<0 || dependency>=i) throw new Error('Unsupported dependency: '+ref);
      return 'const {'+bindings+'} = '+slot(dependency)+';';
    }).replace(/^export (function|const) (\w+)/gm,(_,type,identifier) => {
      names.push(identifier);
      return type+' '+identifier;
    });
    if (/^(import|export)\s/m.test(code) || /<\/script/i.test(code)) throw new Error('Unsupported source: '+name);
    source.push('const '+slot(i)+'=(()=>{\n'+code+'\nreturn {'+names.join(',')+'};})();');
  }
  const html=await readFile(new URL('index.html',root),'utf8');
  const tag='<script type="module" src="./demo/main.js"></script>';
  if(!html.includes(tag)) throw new Error('Demo entry missing');
  return html.replace(tag,()=>'<script>\n(()=>{\n"use strict";\n'+source.join('\n')+'\n})();\n</script>');
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  await mkdir(new URL('dist/',root),{recursive:true});
  await writeFile(new URL('dist/vifage-wrapped.html',root),await buildHTML());
  console.log('Offline demo: dist/vifage-wrapped.html');
}
