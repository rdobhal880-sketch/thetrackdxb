// Bundles and scrambles the source into dist/. Only dist/ is ever served: no source maps, no readable files, no debug handle.
import {build,transform} from 'esbuild';import fs from 'node:fs';import {createHash} from 'node:crypto';
const D='dist/',h=b=>createHash('sha256').update(b).digest('hex').slice(0,10);fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D+'a',{recursive:true});
const HOSTS=String.raw`/^(thetrackdxb(-[a-z0-9-]+)?\.vercel\.app|localhost|127\.0\.0\.1)$/`;
const r=await build({entryPoints:['js/main.js'],bundle:true,minify:true,format:'esm',target:'es2022',write:false,sourcemap:false,legalComments:'none',define:{__PROD__:'1','window.__manual':'false'},banner:{js:`if(!${HOSTS}.test(location.hostname))throw document.body.textContent='This copy is not the real site.';`}});
const js=r.outputFiles[0].contents,jn=`a/${h(js)}.js`;fs.writeFileSync(D+jn,js);
const r2=await build({entryPoints:['js/intro.js'],bundle:true,minify:true,format:'esm',target:'es2020',write:false,legalComments:'none',define:{'window.__manual':'false'}});const j2=r2.outputFiles[0].contents,jn2=`a/${h(j2)}.js`;fs.writeFileSync(D+jn2,j2);
const css=(await transform(fs.readFileSync('css/site.css','utf8'),{loader:'css',minify:true,legalComments:'none'})).code,cn=`a/${h(css)}.css`;fs.writeFileSync(D+cn,css);
let html=fs.readFileSync('index.html','utf8').replace(/<script type="importmap">[\s\S]*?<\/script>\s*/,'').replace('js/main.js',jn).replace('js/intro.js',jn2).replace('css/site.css',cn).replace(/<!--(?!\[)[\s\S]*?-->/g,'').replace(/<meta name="claude:search"[^>]*>\s*/,'').replace(/\n\s*/g,'\n');
if(/js\/main|js\/intro|importmap|jsdelivr|googleapis/.test(html))throw Error('page still points at source files');fs.writeFileSync(D+'index.html',html);
for(const d of['tex','font','film','snd'])fs.cpSync(d,D+d,{recursive:true});for(const f of['icon.svg','app.webmanifest','og.jpg','LICENCES.txt'])fs.copyFileSync(f,D+f);
console.log(jn,(js.length/1024|0)+' KB',cn);
