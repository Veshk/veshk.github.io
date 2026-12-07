import {matches} from './model.mjs?v=20261207-2';
export const fontSample='Идеи обретают форму';
export const fonts=[
 {id:'lato',name:'Lato',role:'Основной текст',className:'lato',body:'Основная гарнитура для текста. Regular и Bold.',download:'https://fonts.google.com/specimen/Lato'},
 {id:'roboto',name:'Roboto',role:'Дополнительная гарнитура',className:'roboto',body:'Для материалов, в которых используется Roboto.',download:'https://fonts.google.com/specimen/Roboto'},
 {id:'qanelas',name:'Qanelas',role:'Заголовки и соцсети',className:'qanelas',body:'Выразительные заголовки и материалы социальных сетей.',download:null},
 {id:'handwritten',name:'Рукописный акцент',role:'Пример рукописного курсива',className:'handwritten-example',body:'Демонстрационный пример. Это не лицензионный шрифт ВЭШ.',download:null,example:true},
];
const groups=[['Основные','Основа визуального языка'],['Акцентные','Для смысловых акцентов'],['Фоновые','Для фонов и подложек'],['Дополнительные','Для отдельных задач и расширения палитры']];
export function colorGroup(value){const text=String(value||'').trim();return ({'Основной':'Основные','Основные':'Основные','Акцентный':'Акцентные','Акцентные':'Акцентные','Фоновый':'Фоновые','Фоновые':'Фоновые','Дополнительный':'Дополнительные','Дополнительные':'Дополнительные'})[text]||text||'Без группы';}
export function groupedPalette(items){const order=[...groups.map(g=>g[0]),...new Set(items.map(c=>colorGroup(c.group)).filter(g=>!groups.some(a=>a[0]===g)))];return order.map(name=>({name,description:groups.find(g=>g[0]===name)?.[1]||'',items:items.filter(c=>colorGroup(c.group)===name)})).filter(g=>g.items.length);}
export function packName(icon){return icon.pack||(icon.native?'Фирменные ВЭШ':'Бизнес · пример');}
export function iconTopics(icon){return icon.topics?.length?icon.topics:[icon.native?'Фирменная графика':'Бизнес'];}
export function filterIcons(items,{query='',pack='',topic=''}={}){return items.filter(i=>matches({...i,tags:[...(i.tags||[]),packName(i),...iconTopics(i)]},query)&&(!pack||packName(i)===pack)&&(!topic||iconTopics(i).includes(topic)));}
export function iconPacks(items){return [...new Set(items.map(packName))];}
export function iconThemes(items,pack=''){return [...new Set(items.filter(i=>!pack||packName(i)===pack).flatMap(iconTopics))];}

export function logoVariant(logo,{color='color',signature='signed'}={}){return logo.variants?.[color+'-'+signature]||logo.variants?.['color-signed'];}

export function logoRasterSize(viewBox,scale=2){
 const values=String(viewBox).trim().split(/[ ,]+/).map(Number),[,,w,h]=values;
 if(values.length!==4||!values.every(Number.isFinite)||w<=0||h<=0||!Number.isFinite(scale)||scale<=0)throw new TypeError('Некорректные размеры логотипа');
 const ratio=Math.min(scale,4096/w,4096/h);return {width:Math.max(1,Math.round(w*ratio)),height:Math.max(1,Math.round(h*ratio))};
}
