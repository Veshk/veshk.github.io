import {iconSvg,validHex} from './model.mjs?v=20261209';

const sources=new Map();
async function source(icon) {
  if(!/^assets\/[a-z\d/._-]+\.svg$/i.test(icon.file)||icon.file.includes('..'))throw new Error('Некорректный источник иконки');
  if(!sources.has(icon.file))sources.set(icon.file,fetch(icon.file).then(r=>{if(!r.ok)throw new Error('Иконка недоступна');return r.text();}).catch(error=>{sources.delete(icon.file);throw error;}));
  return sources.get(icon.file);
}

// The same published icon catalog is used by the Library and Workshop.
// Original Figma files stay unchanged; Library copies are recolored without the background effect.
export async function resolveIconSvg(icon,color,size=64) {
  if(!validHex(color)||!Number.isInteger(size)||size<1||size>4096)throw new TypeError('Некорректные параметры SVG');
  if(icon.body)return iconSvg(icon,icon.recolor===false?(icon.color||'#226D8D'):color,size);
  const document=new DOMParser().parseFromString(await source(icon),'image/svg+xml');
  if(document.querySelector('parsererror')||document.documentElement.localName!=='svg')throw new Error('Некорректный SVG');
  const root=document.documentElement;
  if(root.querySelector('script,foreignObject,image,use,style')||[root,...root.querySelectorAll('*')].some(e=>[...e.attributes].some(a=>/^on|href$/i.test(a.localName))))throw new Error('Небезопасный SVG');
  root.querySelectorAll('defs,filter').forEach(e=>e.remove());
  for(const node of [root,...root.querySelectorAll('*')]) {
    node.removeAttribute('filter');
    if(icon.recolor===false)continue;
    for(const attr of ['fill-opacity','stroke-opacity','opacity'])if(node.hasAttribute(attr))node.setAttribute(attr,'1');
    for(const attr of ['fill','stroke'])if(node.hasAttribute(attr)&&node.getAttribute(attr)!=='none')node.setAttribute(attr,color.toUpperCase());
  }
  root.setAttribute('width',size);root.setAttribute('height',size);
  return new XMLSerializer().serializeToString(root);
}
