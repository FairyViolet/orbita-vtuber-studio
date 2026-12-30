// Construcción opcional de la aplicación web de Misakago para el editor local.
// Solo lee el checkout del commit anotado en docs/SKILLS.md. No ejecuta los plugins de servidor.
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const base=fileURLToPath(new URL('../',import.meta.url)), root=path.join(base,'renders/langcore-src');
const salida=path.join(base,'estudio/langcore-app');
const rev='4016a01d9fa67bad5205a3f3e9937d7177afc4e7';
if(execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()!==rev)throw Error('Versión de LangCore no comprobada');
const req=createRequire(path.join(root,'package.json'));
const modulo=n=>import(pathToFileURL(req.resolve(n)));
const {build}=await modulo('vite');
const {default:react}=await modulo('@vitejs/plugin-react');
const {default:tailwind}=await modulo('@tailwindcss/vite');
const registro={
 name:'orbita',enforce:'pre',
 transform(code,id){
   if(!id.endsWith('/src/characters/registry.ts'))return;
   const r=code.replace(/const menuAvatars = import.meta.glob[\s\S]*?\n\}\);/,'const menuAvatars = {};')
     .replace(/const rawPackModules = import.meta.glob[\s\S]*?\n\}\);/,'const rawPackModules = window.paquetesOrbita;')
     .replace('rigUrl: `${assetBase}/${rigFile}`','rigUrl: window.modeloOrbita');
   if(!r.includes('window.paquetesOrbita')||!r.includes('window.modeloOrbita'))throw Error('Cambió el registro de personajes');
   return r;
 }
};
process.chdir(root);
await build({root,configFile:false,publicDir:false,base:'./',envFile:false,plugins:[registro,react(),tailwind()],
 define:{'import.meta.env.HAS_DEFAULT_MUSIC':'false','import.meta.env.HAS_SAR_ART':'false'},
 worker:{format:'es'},build:{outDir:salida,emptyOutDir:false,cssCodeSplit:false,rollupOptions:{
  input:path.join(root,'src/main.tsx'),output:{entryFileNames:'studio.js',assetFileNames:a=>a.name?.endsWith('.css')?'studio.css':'assets/[name]-[hash][extname]'}
 }}});
fs.cpSync(path.join(root,'public/mediapipe'),path.join(salida,'mediapipe'),{recursive:true});
fs.copyFileSync(path.join(root,'LICENSE'),path.join(salida,'LICENSE.txt'));
console.log('LangCore compilado para Órbita',rev);
