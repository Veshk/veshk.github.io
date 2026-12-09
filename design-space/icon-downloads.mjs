import {zipFiles} from './archive.mjs?v=20261209';
import {packName} from './library-model.mjs?v=20261209';
import {validHex} from './model.mjs?v=20261209';

// Resolve stable identifiers against the full catalog, independently of UI filters.
export function downloadItems(catalog,{selection=[],pack=''}={}){
  const ids=new Set(selection),seen=new Set();
  return catalog.filter(icon=>{
    if(icon.workshopOnly||seen.has(icon.id)||!(pack?packName(icon)===pack:ids.has(icon.id)))return false;
    seen.add(icon.id);return true;
  });
}
export function safeFilePart(value){
  return String(value).normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f\x7f·•∙⋅]/g,' ').replace(/\s+/g,' ').replace(/^[. ]+|[. ]+$/g,'').slice(0,100).trim()||'Иконки';
}
export async function buildIconArchive(items,{color,resolve,progress=()=>{}}){
  if(!items.length)throw new Error('Выберите иконки');
  if(!validHex(color))throw new TypeError('Некорректный цвет');
  const files=[],seen=new Set();
  for(const icon of items){
    if(seen.has(icon.id))continue;
    seen.add(icon.id);
    const svg=await resolve(icon,color,512);
    files.push({name:safeFilePart(icon.name)+' — '+safeFilePart(icon.id)+'.svg',bytes:new TextEncoder().encode(svg)});
    progress(files.length,items.length);
  }
  // Download starts only after every source is prepared. Never return a partial pack.
  return zipFiles(files);
}
