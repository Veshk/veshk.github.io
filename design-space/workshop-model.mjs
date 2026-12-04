import {icons} from './data.mjs?v=20261204-3';

export const CARD={width:1197,height:657,avatar:190,radius:30};
export const entities={
  expert:{name:'Эксперт ВЭШ',background:'#FFFAFA',accent:'#A3081C',avatar:'#F8EEEF',ink:'#000000',font:'Lato',weight:700,size:50,lineHeight:63.5,opacity:.05,motif:'vesh-arcs'},
  experience:{name:'Опыт из первых рук',background:'#F5FBFF',accent:'#226D8D',avatar:'#D7E5EB',ink:'#2F242E',font:'DesignInter',weight:600,size:50,lineHeight:59.5,opacity:.1,motif:'vesh-ribbons'},
  partner:{name:'Вебинар от партнеров',background:'#FFFCF4',accent:'#A87A08',avatar:'#ECE3CF',ink:'#2F242E',font:'DesignInter',weight:600,size:52,lineHeight:63.44,opacity:.1,motif:'vesh-rays'},
};
const shortWords=new Set('а и но да не ни ли же бы в во на к ко с со у о об обо от до из из-за из-под за по под над для при про без перед через между после около'.split(' '));
const isShort=word=>shortWords.has(word.replace(/^[«„“"'([{]+/u,'').toLocaleLowerCase('ru'));
export function protectShortWords(text) {
  return String(text).split(/\r?\n/).map(line=>{
    const parts=line.split(/([ \t\u00a0]+)/);
    for(let i=0;i<parts.length-2;i+=2)if(isShort(parts[i])&&parts[i+2])parts[i+1]=parts[i+1].replace(/[ \t]/g,'\u00a0');
    return parts.join('');
  }).join('\n');
}
export function validateCustomEntities(items=[]) {
  if(!Array.isArray(items)||items.length>50)throw new Error('Можно сохранить до 50 своих сущностей.');
  const ids=new Set(),names=new Set(Object.values(entities).map(t=>t.name.toLocaleLowerCase('ru')));
  return items.map(item=>{
    if(!item||!/^custom-[a-z0-9-]{8,64}$/i.test(item.id)||ids.has(item.id)||!Object.hasOwn(entities,item.base))throw new Error('Некорректная сущность.');
    const name=typeof item.name==='string'?item.name.trim():'';
    if(!name||name.length>48||names.has(name.toLocaleLowerCase('ru')))throw new Error('Укажите уникальное название сущности, до 48 знаков.');
    const result={id:item.id,base:item.base,name,motif:entities[item.base].motif};
    for(const key of ['background','accent','ink','avatar']){
      if(typeof item[key]!=='string'||!/^#[a-f\d]{6}$/i.test(item[key]))throw new Error('Цвета сущности должны быть в формате #RRGGBB.');
      result[key]=item[key].toUpperCase();
    }
    ids.add(item.id);names.add(name.toLocaleLowerCase('ru'));return result;
  });
}
export function entityTheme(p) {
  if(Object.hasOwn(entities,p.entity))return {...entities[p.entity],base:p.entity};
  const custom=p.customEntities?.find(t=>t.id===p.entity);
  if(!custom)throw new Error('Выберите доступную сущность.');
  return {...entities[custom.base],...custom};
}
export function initialProject() {
  return {customEntities:[],entity:'expert',format:'announcement',title:protectShortWords('Как превращать идеи в результат'),subtitle:'',speaker:'Имя Фамилия',topic:'менеджмент',date:'2026-12-10',time:'12:00',motif:'auto',cutout:'',portrait:'',cutoutTransparent:false,cutoutZoom:1,cutoutX:0,portraitZoom:1,portraitX:50,portraitY:30};
}
export function effectiveIcon(project) {return icons.find(i=>i.id===(project.motif==='auto'?entityTheme(project).motif:project.motif));}
export function portraitBox(p) {const base=entityTheme(p).base;return {x:base==='expert'?40:base==='experience'?51:45,y:base==='expert'?414:434,width:190,height:190};}
export function badgeInk(p) {
  if(Object.hasOwn(entities,p.entity))return '#FFFFFF';
  const rgb=entityTheme(p).accent.slice(1).match(/../g).map(c=>parseInt(c,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?'#000000':'#FFFFFF';
}
// Fit the visible cutout into the photo column; every adjustment stays on the bottom edge.
export function announcementPhotoRect(width,height,zoom=1,position=0,base='expert') {
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw new TypeError('Некорректный размер фото');
  const left=base==='experience'?820:775,right=CARD.width-CARD.radius,top=112;
  const factor=Math.min((right-left)/width,(CARD.height-top)/height)*Math.min(1,Math.max(.8,Number.isFinite(zoom)?zoom:1));
  const w=width*factor,h=height*factor,space=Math.max(0,right-left-w);
  const x=Math.min(100,Math.max(-100,Number.isFinite(position)?position:0));
  return {x:left+space*(x+100)/200,y:CARD.height-h,width:w,height:h,horizontalSpace:space};
}
export function alphaBounds(bytes,width,height) {
  if(bytes.length!==width*height*4)throw new TypeError('Некорректные пиксели фото');
  let left=width,top=height,right=-1,bottom=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(bytes[(y*width+x)*4+3]>=16){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
  return right<0?null:{x:left,y:top,width:right-left+1,height:bottom-top+1};
}
export function cardFileName(format,title) {
  const labels={announcement:'Анонс МК',recording:'Запись МК',both:'Карточки МК'};
  if(!Object.hasOwn(labels,format))throw new TypeError('Неизвестный формат карточки');
  const clean=String(title).normalize('NFC').replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().replace(/[. ]+$/g,'');
  const name=Array.from(clean).slice(0,110).join('').replace(/[. ]+$/g,'')||'Мастер-класс';
  return labels[format]+' '+name+(format==='both'?'.zip':'.png');
}
export function formatDate(value) {
  if(!/^\d{4}-\d\d-\d\d$/.test(value))return '';
  const date=new Date(value+'T12:00:00Z');
  if(Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==value)return '';
  return new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',timeZone:'UTC'}).format(date);
}
export function wrapText(text,measure,width) {
  const lines=[];
  const paragraphs=protectShortWords(String(text).trim()).split(/\r?\n/);
  for(let i=0;i<paragraphs.length-1;i++){
    const groups=paragraphs[i].trim().split(/[ \t]+/),carry=[];
    while(groups.length&&groups.at(-1).split('\u00a0').every(isShort))carry.unshift(groups.pop());
    if(carry.length){paragraphs[i]=groups.join(' ');paragraphs[i+1]=protectShortWords(carry.join(' ')+' '+paragraphs[i+1].trim());}
  }
  for(const paragraph of paragraphs) {
    let line='';
    for(const word of paragraph.trim().split(/[ \t]+/).filter(Boolean)) {
      if(measure(word)>width)return null;
      const next=line?line+' '+word:word;
      if(measure(next)>width){lines.push(line);line=word;}else line=next;
    }
    if(line)lines.push(line);
  }
  return lines.length?lines:null;
}
export function textLayout(project,format,measure) {
  const theme=entityTheme(project),recorded=format==='recording';
  const entity=theme.base;
  const x=recorded?(entity==='expert'?40:entity==='experience'?51:45):45;
  const y=recorded?(entity==='expert'?209:entity==='experience'?211:240):(entity==='experience'?228:222);
  const width=recorded?CARD.width-x-25:(entity==='expert'?711:entity==='experience'?765:707);
  const bottom=recorded?(entity==='expert'?400:409):476;
  const base=recorded&&entity==='experience'?51:theme.size;
  for(let size=base;size>=34;size-=1) {
    const font=`${theme.weight} ${size}px ${theme.font}`,lineHeight=theme.lineHeight*size/theme.size;
    const lines=wrapText(project.title.toLocaleUpperCase('ru'),t=>measure(t,font),width);
    if(!lines)continue;
    const subtitleSize=52*size/base,subtitleFont=`400 ${subtitleSize}px DesignInter`,subtitleLineHeight=63.5*size/base;
    const subtitle=project.subtitle.trim()?wrapText(project.subtitle,t=>measure(t,subtitleFont),width):[];
    if(!subtitle)continue;
    const subtitleY=y+lines.length*lineHeight+(project.subtitle.trim()?-6*size/base:0);
    const heightEnd=subtitle.length?subtitleY+subtitle.length*subtitleLineHeight:y+lines.length*lineHeight;
    if(heightEnd<=bottom+.01)return {x,y,width,font,size,lineHeight,lines,subtitle,subtitleFont,subtitleY,subtitleLineHeight,bottom};
  }
  return null;
}
export function coverRect(width,height,box,zoom=1,x=50,y=50) {
  if(!(width>0&&height>0))throw new TypeError('Некорректные размеры фото');
  const scale=Math.max(box.width/width,box.height/height)*Math.max(1,zoom),w=width*scale,h=height*scale;
  return {x:box.x-(w-box.width)*x/100,y:box.y-(h-box.height)*y/100,width:w,height:h};
}
export function projectErrors(project,format,{photo=true,cutoutTransparent=project.cutoutTransparent,layout=true}={}) {
  const errors=[];
  if(!project.title.trim())errors.push('Добавьте название мастер-класса.');
  else if(!layout)errors.push(`Название не помещается ${format==='announcement'?'в анонс':'в обложку видеозаписи'}. Сократите текст или дополнение.`);
  if(!project.speaker.trim())errors.push('Добавьте имя и фамилию ведущего.');
  if(!project.topic.replace(/^#+/,'').trim())errors.push('Добавьте тему.');
  if(format==='announcement') {
    if(!formatDate(project.date))errors.push('Укажите корректную дату мастер-класса.');
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(project.time))errors.push('Укажите время мастер-класса.');
    if(!photo)errors.push('Загрузите обтравленное фото для анонса.');
    else if(!cutoutTransparent)errors.push('У фото для анонса нет прозрачного фона. Загрузите готовую обтравку PNG или WebP.');
  }else if(!photo)errors.push('Загрузите фото для видеозаписи или используйте обтравку.');
  return errors;
}

function crc32(bytes) {
  let crc=0xffffffff;
  for(const b of bytes){crc^=b;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  return (crc^0xffffffff)>>>0;
}
// Store-only ZIP avoids extra dependencies and multiple-download prompts.
export function zipFiles(files) {
  const local=[],central=[];let offset=0;
  for(const file of files) {
    const name=new TextEncoder().encode(file.name),bytes=file.bytes,crc=crc32(bytes);
    const header=new Uint8Array(30+name.length),view=new DataView(header.buffer);
    view.setUint32(0,0x04034b50,true);view.setUint16(4,20,true);view.setUint16(6,0x800,true);view.setUint16(12,33,true);view.setUint32(14,crc,true);view.setUint32(18,bytes.length,true);view.setUint32(22,bytes.length,true);view.setUint16(26,name.length,true);header.set(name,30);
    const record=new Uint8Array(46+name.length),r=new DataView(record.buffer);
    r.setUint32(0,0x02014b50,true);r.setUint16(4,20,true);r.setUint16(6,20,true);r.setUint16(8,0x800,true);r.setUint16(14,33,true);r.setUint32(16,crc,true);r.setUint32(20,bytes.length,true);r.setUint32(24,bytes.length,true);r.setUint16(28,name.length,true);r.setUint32(42,offset,true);record.set(name,46);
    local.push(header,bytes);central.push(record);offset+=header.length+bytes.length;
  }
  const centralSize=central.reduce((n,b)=>n+b.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
  const result=new Uint8Array(offset+centralSize+22);let cursor=0;
  for(const part of [...local,...central,end]){result.set(part,cursor);cursor+=part.length;}
  return result;
}
