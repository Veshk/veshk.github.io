import {logoVariant,logoRasterSize} from './library-model.mjs?v=20261207-2';
const sources=new Map();
export async function resolveLogoSource(logo,choice){
 const file=logoVariant(logo,choice);
 if(!/^assets\/logos\/[a-z-]+\.svg$/.test(file))throw new TypeError('Некорректный файл логотипа');
 if(!sources.has(file))sources.set(file,(async()=>{
  const response=await fetch(new URL(file,import.meta.url));if(!response.ok)throw new Error('Логотип недоступен');
  const doc=new DOMParser().parseFromString(await response.text(),'image/svg+xml'),root=doc.documentElement;
  if(doc.querySelector('parsererror')||root.localName!=='svg'||root.querySelector('script,foreignObject,image')||[root,...root.querySelectorAll('*')].some(n=>[...n.attributes].some(a=>/^on/i.test(a.localName)||(/href$/i.test(a.localName)&&!a.value.startsWith('#'))))||/@import|url\(\s*['"]?(?!#)/i.test(root.textContent))throw new Error('Некорректный SVG');
  const viewBox=root.getAttribute('viewBox');logoRasterSize(viewBox);
  return {text:new XMLSerializer().serializeToString(root),viewBox,file};
 })().catch(e=>{sources.delete(file);throw e;}));
 return sources.get(file);
}
export async function logoPng(logo,choice){
 const source=await resolveLogoSource(logo,choice),{width,height}=logoRasterSize(source.viewBox);
 const root=new DOMParser().parseFromString(source.text,'image/svg+xml').documentElement;
 root.setAttribute('width',width);root.setAttribute('height',height);
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml'}));
 try{
  const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Не удалось подготовить PNG'));img.src=url;});
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  canvas.getContext('2d').drawImage(image,0,0,width,height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('Не удалось подготовить PNG');
  return {blob,width,height,file:source.file};
 }finally{URL.revokeObjectURL(url);}
}
