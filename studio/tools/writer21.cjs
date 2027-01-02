// Build only the writing client. No V2 site config, content, environment files or credentials.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),source=path.join(root,'writer'),stage=path.join(root,'local/r35'),dest=path.join(stage,'writer');
const config=require('../writer/package.json');
const dependencies={...config.dependencies,...config.devDependencies};
const hash=v=>createHash('sha256').update(v).digest('hex');
function sourceHash(){
  const sources=fs.readdirSync(source,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()&&!e.parentPath.includes('node_modules')&&/\.(?:ts|tsx|css|json)$/.test(e.name)).map(e=>path.join(e.parentPath,e.name)).sort();
  return hash([__filename,...sources].map(f=>hash(fs.readFileSync(f))).join('\n'));
}
function compiled(){
  const manifest=JSON.parse(fs.readFileSync(path.join(dest,'build.json')));
  assert.equal(manifest.source,sourceHash(),'Rebuild the writing desk using node tools/writer21.cjs');
  return new Map(['writer.js','writer.css'].map(name=>{
    const data=fs.readFileSync(path.join(dest,name));
    assert.equal(hash(data),manifest[name],'Modified desk asset');
    return [name,data];
  }));
}
async function build(){
  // Use installed dependencies if available, otherwise use the repository root.
  const modules=fs.existsSync(path.join(source,'node_modules/vite')) ? source :
    process.env.SKYLARK_WRITER_ROOT || path.resolve(root,'..');
  for(const [name,version] of Object.entries(dependencies)){
    const installed=JSON.parse(fs.readFileSync(path.join(modules,'node_modules',name,'package.json')));
    assert.equal(installed.version,version,'Check installed version of '+name);
  }
  const load=createRequire(path.join(modules,'package.json'));
  const ts=load('typescript');
  const initial=sourceHash();
  const paths={};
  for(const name of Object.keys(config.dependencies)){
    const target=path.join(modules,'node_modules',/^react(-dom)?$/.test(name)?'@types/'+name:name);
    paths[name]=[target];paths[name+'/*']=[target+'/*'];
  }
  const opts={module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,moduleResolution:ts.ModuleResolutionKind.Bundler,
    jsx:ts.JsxEmit.ReactJSX,paths,skipLibCheck:true,noEmit:true,strict:true,types:[],noUncheckedSideEffectImports:false};
  const program=ts.createProgram([path.join(source,'main.tsx')],opts);
  const diagnostics=ts.getPreEmitDiagnostics(program);
  if(diagnostics.length)throw Error(ts.formatDiagnostics(diagnostics,{getCanonicalFileName:s=>s,getCurrentDirectory:()=>root,getNewLine:()=>'\n'}));
  const {build:bundle}=load('vite');
  const result=await bundle({configFile:false,envDir:false,root:modules,publicDir:false,cacheDir:path.join(dest,'cache'),
    resolve:{dedupe:Object.keys(config.dependencies)},logLevel:'error',oxc:{jsx:{runtime:'automatic'}},
    build:{write:false,copyPublicDir:false,cssCodeSplit:false,minify:true,sourcemap:false,target:'es2022',
      rolldownOptions:{input:path.join(source,'main.tsx'),preserveEntrySignatures:'strict',output:{format:'es',entryFileNames:'writer.js',assetFileNames:'writer[extname]'}}}});
  const files=new Map(result.output.map(e=>[e.fileName,Buffer.from(e.type==='asset'?e.source:e.code)]));
  assert.deepEqual([...files.keys()].sort(),['writer.css','writer.js']);
  assert.equal(initial,sourceHash(),'Desk source changed during build');
  fs.mkdirSync(dest,{recursive:true});
  const manifest={source:initial};
  for(const [name,bytes] of files){
    assert(bytes.length>500&&bytes.length<2500000);
    const code=bytes.toString();
    assert(!/file:\/\/\/|[A-Za-z]:[\\/](?:Users|VibeCoding|AI|TRANS)[\\/]|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:ghp_|github_pat_|sk-proj-)[\w-]{20,}|sourceMappingURL=|supabase\.co|VITE_SUPABASE/i.test(code),'Check local references in '+name);
    fs.writeFileSync(path.join(dest,name),bytes);manifest[name]=hash(bytes);
    console.log(name,bytes.length);
  }
  fs.writeFileSync(path.join(dest,'build.json'),JSON.stringify(manifest,null,2)+'\n');
  compiled();
}
module.exports={build,compiled,stage};
if(require.main===module)build().catch(e=>{console.error(e.message);process.exitCode=1});
