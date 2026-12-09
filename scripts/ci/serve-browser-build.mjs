// Serve the bundled application and the modules imported by browser-side fixtures
// from the same build. Both consumers must share React and the application stores.
import {mkdtemp,readdir,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {build,preview} from 'vite';

const port=Number(process.argv[2]);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid browser server port');
const require=createRequire(import.meta.url);
const fixtures=new Map();
const files=await readdir('e2e',{recursive:true,withFileTypes:true});
for(const file of files){
  if(!file.isFile()||!/\.m?js$/.test(file.name))continue;
  const source=await readFile(join(file.parentPath,file.name),'utf8');
  for(const match of source.matchAll(/\bimport\(\s*['"](\/src\/[\w./-]+)['"]\s*\)/g)){
    fixtures.set(match[1],resolve('.'+match[1]));
  }
}
fixtures.set('/node_modules/.vite/deps/react.js',require.resolve('react'));
fixtures.set('/node_modules/.vite/deps/react-dom_client.js',require.resolve('react-dom/client'));

const input={index:resolve('index.html')};
const imports={};
for(const [url,source] of fixtures){
  const entry='browser-fixtures'+url;
  input[entry]=source;
  imports[url]='/'+entry+'.js';
}
const outDir=await mkdtemp(join(tmpdir(),'dqa-browser-build-'));
try{
  await build({
    build:{outDir,rolldownOptions:{
      input,preserveEntrySignatures:'strict',
      output:{entryFileNames:chunk=>chunk.name.startsWith('browser-fixtures/')?'[name].js':'assets/[name]-[hash].js'},
    }},
    plugins:[{name:'browser-fixture-import-map',transformIndexHtml:{
      order:'post',handler:()=>[{tag:'script',attrs:{type:'importmap'},children:JSON.stringify({imports}),injectTo:'head-prepend'}],
    }}],
  });
  const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port,strictPort:true}});
  server.printUrls();
  server.httpServer.once('close',()=>rm(outDir,{recursive:true,force:true}));
}catch(error){
  await rm(outDir,{recursive:true,force:true});
  throw error;
}
