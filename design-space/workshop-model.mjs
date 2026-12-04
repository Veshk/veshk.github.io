import {icons} from './data.mjs?v=20261204';

export const CARD={width:1197,height:657,avatar:190,radius:30};
export const entities={
  expert:{name:'Эксперт ВЭШ',background:'#FFFAFA',accent:'#A3081C',avatar:'#F8EEEF',ink:'#000000',font:'Lato',weight:700,size:50,lineHeight:63.5,opacity:.05,motif:'vesh-arcs'},
  experience:{name:'Опыт из первых рук',background:'#F5FBFF',accent:'#226D8D',avatar:'#D7E5EB',ink:'#2F242E',font:'DesignInter',weight:600,size:50,lineHeight:59.5,opacity:.1,motif:'vesh-ribbons'},
  partner:{name:'Вебинар от партнеров',background:'#FFFCF4',accent:'#A87A08',avatar:'#ECE3CF',ink:'#2F242E',font:'DesignInter',weight:600,size:52,lineHeight:63.44,opacity:.1,motif:'vesh-rays'},
};
export function initialProject() {
  return {version:1,entity:'expert',format:'announcement',title:'Как превращать идеи в результат',subtitle:'',speaker:'Имя Фамилия',topic:'менеджмент',date:'2026-12-10',time:'12:00',motif:'auto',cutout:'',portrait:'',cutoutTransparent:false,cutoutZoom:1,cutoutX:0,cutoutY:0,portraitZoom:1,portraitX:50,portraitY:30};
}
export function effectiveIcon(project) {return icons.find(i=>i.id===(project.motif==='auto'?entities[project.entity].motif:project.motif));}
export function formatDate(value) {
  if(!/^\d{4}-\d\d-\d\d$/.test(value))return '';
  const date=new Date(value+'T12:00:00Z');
  if(Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==value)return '';
  return new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',timeZone:'UTC'}).format(date);
}
export function wrapText(text,measure,width) {
  const lines=[];
  for(const paragraph of String(text).trim().split(/\r?\n/)) {
    let line='';
    for(const word of paragraph.trim().split(/\s+/).filter(Boolean)) {
      if(measure(word)>width)return null;
      const next=line?line+' '+word:word;
      if(measure(next)>width){lines.push(line);line=word;}else line=next;
    }
    if(line)lines.push(line);
  }
  return lines.length?lines:null;
}
export function textLayout(project,format,measure) {
  const theme=entities[project.entity],recorded=format==='recording';
  const x=recorded?(project.entity==='expert'?40:project.entity==='experience'?51:45):45;
  const y=recorded?(project.entity==='expert'?209:project.entity==='experience'?211:240):(project.entity==='experience'?228:222);
  const width=recorded?CARD.width-x-25:(project.entity==='expert'?711:project.entity==='experience'?765:707);
  const bottom=recorded?(project.entity==='expert'?400:409):476;
  const base=recorded&&project.entity==='experience'?51:theme.size;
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
export function parseProject(value) {
  if(!value||value.version!==1||!entities[value.entity]||!['announcement','recording'].includes(value.format))throw new Error('Это не проект карточек МК версии 1.');
  const p=initialProject();
  for(const [key,max] of Object.entries({title:240,subtitle:180,speaker:80,topic:64,date:10,time:5})) {
    if(typeof value[key]!=='string'||value[key].length>max)throw new Error('Некорректное поле проекта: '+key);
    p[key]=value[key];
  }
  p.entity=value.entity;p.format=value.format;
  if(value.motif!=='auto'&&!icons.some(i=>i.id===value.motif))throw new Error('Иконка проекта отсутствует в библиотеке.');
  p.motif=value.motif;
  for(const key of ['cutout','portrait']) {
    if(typeof value[key]!=='string'||value[key].length>18_000_000||(value[key]&&!/^data:image\/png;base64,[a-z\d+/=]+$/i.test(value[key])))throw new Error('Некорректное фото в проекте.');
    p[key]=value[key];
  }
  for(const [key,min,max] of [['cutoutZoom',.6,1.8],['cutoutX',-180,180],['cutoutY',-180,180],['portraitZoom',1,3],['portraitX',0,100],['portraitY',0,100]]) {
    if(!Number.isFinite(value[key])||value[key]<min||value[key]>max)throw new Error('Некорректное положение фото.');
    p[key]=value[key];
  }
  // Transparency is rechecked from decoded pixels; never trust a flag in imported JSON.
  p.cutoutTransparent=false;
  return p;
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
