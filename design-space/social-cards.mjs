import {SOCIAL_FORMATS,entityTheme,badgeInk,formatDate,wrapText,photoAdjustment,motifAdjustment,motifTransform} from './workshop-model.mjs?v=20261223-3';

const assetRoot='assets/workshop/social/';
const INTER='DesignInter';
const BANNER_LEFT=96;
const layouts={
  youtube:{
    title:{x:171,y:659,width:1450,height:500,size:92},
    badge:{x:172,y:458,width:457,height:82,size:44.275,end:1448,rule:'youtube-rule.svg',ruleHeight:5},
    motif:{file:'youtube-motif.svg',x:1464,y:-14},
    photo:{x:1456,y:280,width:1056,height:1160},
    speaker:{x:172,y:1222,width:1200,size:62,uppercase:true},
    logo:{x:171,y:87,width:823,height:266},border:true,
  },
  mail:{
    overline:{x:BANNER_LEFT,y:50,width:1100,size:40},
    title:{x:BANNER_LEFT,y:279,width:1242,height:260,size:70},
    badge:{x:BANNER_LEFT,y:156,width:293,height:61,size:30,end:1117,rule:'entity-rule.svg',ruleHeight:4},
    motif:{file:'banner-motif.svg',x:1218,y:-14},
    photo:{x:1259,y:153,width:640,height:706},
    date:{x:BANNER_LEFT,y:563,width:1030,size:40,gap:35,divider:'date-divider.svg',dividerWidth:3,dividerHeight:25},
    glass:{x:1163,y:666,width:773,height:150,radius:13,right:1883,textWidth:700,descriptionHeight:96,nameSize:36,descriptionSize:24,paddingY:9,gap:5},
    register:{x:BANNER_LEFT,y:679,width:668,height:116,radius:15,size:50},
  },
  banner:{
    overline:{x:BANNER_LEFT,y:60,width:1100,size:40},
    title:{x:BANNER_LEFT,y:339,width:1198,height:265,size:65},
    badge:{x:BANNER_LEFT,y:186,width:293,height:61,size:30,end:1119,rule:'entity-rule.svg',ruleHeight:4},
    motif:{file:'banner-motif.svg',x:1218,y:-14},
    photo:{x:1259,y:115,width:640,height:703},
    date:{x:BANNER_LEFT,y:633,width:1030,size:40,gap:35,divider:'date-divider.svg',dividerWidth:3,dividerHeight:25},
    glass:{x:1163,y:606,width:773,height:167,radius:13,right:1883,textWidth:700,descriptionHeight:108,nameSize:36,descriptionSize:24,paddingY:9,gap:5},
  },
  portrait:{
    overline:{x:63,y:50,width:940,size:40},
    title:{x:63,y:246,width:997,height:280,size:70},
    badge:{x:59,y:126,width:293,height:61,size:30,end:1080,rule:'entity-rule.svg',ruleHeight:4},
    motif:{file:'portrait-motif.svg',x:254,y:202},
    photo:{x:429,y:540,width:735,height:810},
    date:{x:101,y:645,width:340,size:40,step:78,divider:'vertical-divider.svg',dividerX:61,dividerY:654,dividerWidth:6,dividerHeight:187},
    speaker:{x:59,y:1119,width:434,size:36,labelY:1051,labelSize:40,descriptionY:1176,descriptionHeight:164,descriptionSize:24},
  },
  square:{
    overline:{x:63,y:50,width:940,size:40},
    title:{x:59,y:226,width:1001,height:211,size:65},
    badge:{x:59,y:136,width:293,height:61,size:30,end:1080,rule:'entity-rule.svg',ruleHeight:4},
    motif:{file:'square-motif.svg',x:254,y:42},
    photo:{x:467,y:435,width:608,height:645},
    date:{x:101,y:502,width:340,size:40,step:78,divider:'vertical-divider.svg',dividerX:61,dividerY:511,dividerWidth:6,dividerHeight:187},
    speaker:{x:59,y:859,width:460,size:36,labelY:791,labelSize:40,descriptionY:916,descriptionHeight:145,descriptionSize:24},
  },
  story:{
    overline:{x:54,y:58,width:940,size:40},
    title:{x:59,y:326,width:1001,height:405,size:85},
    badge:{x:59,y:160,width:293,height:61,size:30,end:1080,rule:'entity-rule.svg',ruleHeight:4},
    motif:{file:'story-motif.svg',x:228,y:567},
    photo:{x:300,y:745,width:1070,height:1175},
    date:{x:111,y:912,width:340,size:40,step:78,divider:'vertical-divider.svg',dividerX:71,dividerY:921,dividerWidth:6,dividerHeight:187},
    speaker:{x:59,y:1588,width:312,size:36,labelY:1520,labelSize:40,descriptionY:1645,descriptionHeight:203,descriptionSize:24},
  },
  small:{
    overline:{x:21,y:11.93,width:235,size:7.952},
    title:{x:20.38,y:63.39,width:238.15,height:57,size:13},
    badge:{x:21.17,y:36.97,width:58.25,height:12.13,size:5.964,end:224.14,rule:'small-rule.svg',ruleHeight:1},
    motif:{file:'small-motif.svg',x:273,y:-2.78},
    photo:{x:271.97,y:22,width:127.23,height:138},
    date:{x:24.23,y:125.7,width:223,size:7.952,gap:6.96,divider:'small-divider.svg',dividerWidth:1,dividerHeight:5},
    glass:{x:248.89,y:120.47,width:153.67,height:33.2,radius:2.584,right:392.02,textWidth:139.15,descriptionHeight:22,nameSize:7.156,descriptionSize:4.771,paddingY:1.9,gap:1},
  },
};

const font=(size,weight=400,family=INTER)=>`${weight} ${size}px ${family}`;
const textValue=value=>String(value??'').trim();
const formatSize=(size,factor)=>Math.round(size*factor*100)/100;

function fitSingle(value,size,width,weight,measure,minRatio=.65){
  const text=textValue(value);
  for(let factor=1;factor>=minRatio-.001;factor-=.025){
    const s=formatSize(size,factor),f=font(s,weight);
    if(measure(text,f)<=width)return {text,font:f,size:s,lineHeight:s*1.2};
  }
  return null;
}

function fitBlock(value,box,measure,weight=400,minRatio=.67,leading=1.2){
  const text=textValue(value);
  if(!text)return {lines:[],lineHeight:0,font:font(box.size,weight)};
  for(let factor=1;factor>=minRatio-.001;factor-=.025){
    const size=formatSize(box.size,factor),f=font(size,weight),lineHeight=size*leading;
    const lines=wrapText(text,t=>measure(t,f),box.width);
    if(lines&&lines.length*lineHeight<=box.height+.01)return {lines,font:f,lineHeight,size};
  }
  return null;
}

function fitTitle(p,box,measure){
  const title=textValue(p.title).toLocaleUpperCase('ru'),subtitle=textValue(p.subtitle);
  for(let factor=1;factor>=.53;factor-=.025){
    const size=formatSize(box.size,factor),titleFont=font(size,700),lineHeight=size*1.35;
    const lines=wrapText(title,t=>measure(t,titleFont),box.width);
    if(!lines)continue;
    const subtitleSize=size*.66,subtitleFont=font(subtitleSize),subtitleLineHeight=subtitleSize*1.3;
    const subtitles=subtitle?wrapText(subtitle,t=>measure(t,subtitleFont),box.width):[];
    if(!subtitles)continue;
    const gap=subtitles.length?size*.15:0;
    if(lines.length*lineHeight+gap+subtitles.length*subtitleLineHeight<=box.height+.01)return {lines,font:titleFont,size,lineHeight,subtitles,subtitleFont,subtitleLineHeight,gap};
  }
  return null;
}

function fitDate(p,spec,measure){
  const labels=[formatDate(p.date)||'Дата',(p.time||'Время')+' мск',p.eventFormat||'Формат'];
  if(spec.step){
    const lines=labels.map(label=>fitSingle(label,spec.size,spec.width,400,measure));
    return lines.every(Boolean)?{lines}:null;
  }
  for(let factor=1;factor>=.72;factor-=.025){
    const size=formatSize(spec.size,factor),f=font(size),gap=spec.gap*factor;
    const widths=labels.map(label=>measure(label,f));
    if(widths.reduce((sum,w)=>sum+w,0)+gap*4+spec.dividerWidth*2<=spec.width)return {lines:labels.map((text,i)=>({text,font:f,size,lineHeight:size*1.2,width:widths[i]})),gap};
  }
  return null;
}

export function socialPlan(p,format,measure,{photo=true}={}){
  const spec=layouts[format],card=SOCIAL_FORMATS[format],theme=entityTheme(p),errors=[];
  if(!spec)throw new TypeError('Неизвестный формат карточки');
  const title=textValue(p.title)?fitTitle(p,spec.title,measure):null;
  if(!textValue(p.title))errors.push('Добавьте название мастер-класса.');
  else if(!title)errors.push('Название или подзаголовок не помещается. Сократите текст.');
  const badgePadding=spec.badge.height*.72,badgeMax=spec.badge.end-spec.badge.x-spec.badge.height;
  const badgeWidth=Math.min(badgeMax,Math.max(spec.badge.width,measure(theme.name,font(spec.badge.size,600))+badgePadding));
  const badge=fitSingle(theme.name,spec.badge.size,badgeWidth-badgePadding*.75,600,measure);
  if(!badge)errors.push('Сократите название сущности.');
  const overline=spec.overline?fitSingle(p.overline,spec.overline.size,spec.overline.width,400,measure):null;
  const date=spec.date?fitDate(p,spec.date,measure):null;
  if(spec.overline){
    if(!textValue(p.overline))errors.push('Укажите надзаголовок.');
    else if(!overline)errors.push('Сократите надзаголовок.');
    if(!formatDate(p.date))errors.push('Укажите корректную дату мастер-класса.');
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time))errors.push('Укажите время мастер-класса.');
    if(!['онлайн','очно'].includes(p.eventFormat))errors.push('Выберите формат проведения.');
    if(!date)errors.push('Дата, время или формат не помещается.');
  }
  const speakerBox=spec.glass||spec.speaker;
  const speakerText=spec.speaker?.uppercase?textValue(p.speaker).toLocaleUpperCase('ru'):textValue(p.speaker);
  const speaker=fitSingle(speakerText,speakerBox.nameSize||speakerBox.size,speakerBox.textWidth||speakerBox.width, spec.speaker?.uppercase?600:700,measure);
  if(!speakerText)errors.push('Добавьте имя и фамилию ведущего.');
  else if(!speaker)errors.push('Сократите имя и фамилию ведущего.');
  const descriptionText=spec.overline?textValue(p.speakerDescription):'';
  const descriptionHeight=spec.glass&&speaker?Math.min(speakerBox.descriptionHeight,speakerBox.height-2*speakerBox.paddingY-speaker.lineHeight-speakerBox.gap):speakerBox.descriptionHeight;
  const description=descriptionText?fitBlock(descriptionText,{size:speakerBox.descriptionSize,width:speakerBox.textWidth||speakerBox.width,height:descriptionHeight},measure):null;
  if(descriptionText&&!description)errors.push('Описание спикера не помещается. Сократите текст.');
  if(!photo)errors.push('Загрузите обтравленное фото.');
  else if(!p.cutoutTransparent)errors.push('Загрузите готовую обтравку PNG или WebP с прозрачным фоном.');
  return {card,spec,theme,title,badge,badgeWidth,overline,date,speaker,description,errors};
}

export function socialPhotoRect(photoWidth,photoHeight,card,box,zoom=1,position=0){
  if(!(photoWidth>0&&photoHeight>0))throw new TypeError('Некорректный размер фото');
  const scale=Math.min(box.width/photoWidth,box.height/photoHeight)*Math.max(.8,Math.min(1.4,zoom));
  const width=photoWidth*scale,height=Math.min(photoHeight*scale,card.height);
  const actualWidth=width*height/(photoHeight*scale),center=box.x+(box.width-actualWidth)/2;
  const shift=Math.max(-100,Math.min(100,position))/100*box.width*.3;
  return {x:Math.min(card.width-actualWidth*.3,Math.max(box.x-box.width*.25,center+shift)),y:card.height-height,width:actualWidth,height};
}

function drawText(ctx,text,x,y,f,height,color,align='left',inkCenter=false){
  ctx.font=f;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';
  const m=ctx.measureText(text),ascent=inkCenter?m.actualBoundingBoxAscent:(m.fontBoundingBoxAscent??m.actualBoundingBoxAscent),descent=inkCenter?m.actualBoundingBoxDescent:(m.fontBoundingBoxDescent??m.actualBoundingBoxDescent);
  ctx.fillText(text,x,y+(height-ascent-descent)/2+ascent);ctx.textAlign='left';
}

function drawBlock(ctx,block,x,y,color,align='left'){
  block.lines.forEach((text,i)=>drawText(ctx,text,x,y+i*block.lineHeight,block.font,block.lineHeight,color,align));
}

function roundFill(ctx,x,y,width,height,radius,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,width,height,radius);ctx.fill();
}

function drawPlaceholder(ctx,r,theme){
  ctx.save();ctx.fillStyle=theme.avatar;const x=r.x+r.width*.5,y=r.y+r.height*.22;
  ctx.beginPath();ctx.arc(x,y,r.width*.21,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.ellipse(x,r.y+r.height*.84,r.width*.48,r.height*.49,0,0,Math.PI*2);ctx.fill();ctx.restore();
}

async function drawRule(ctx,plan,loadImage,expert){
  const {spec,theme,badgeWidth}=plan,b=spec.badge,x=b.x+badgeWidth-2,y=b.y+b.height/2-b.ruleHeight/2,width=b.end-x;
  if(expert){const image=await loadImage(assetRoot+b.rule);ctx.drawImage(image,x,y,width,b.ruleHeight);}
  else {const gradient=ctx.createLinearGradient(x,y,b.end,y);gradient.addColorStop(0,theme.accent);gradient.addColorStop(1,theme.accent+'00');ctx.fillStyle=gradient;ctx.fillRect(x,y,width,b.ruleHeight);}
}

async function drawDate(ctx,plan,loadImage,expert){
  const {spec,date,theme}=plan;if(!date)return;
  const d=spec.date,divider=expert?await loadImage(assetRoot+d.divider):null;
  const line=(x,y,w,h)=>{if(divider)ctx.drawImage(divider,x,y,w,h);else {ctx.fillStyle=theme.accent+'44';ctx.fillRect(x,y,w,h);}};
  if(d.step){
    line(d.dividerX,d.dividerY,d.dividerWidth,d.dividerHeight);
    date.lines.forEach((value,i)=>drawText(ctx,value.text,d.x,d.y+i*d.step,value.font,value.lineHeight,i===2?'#272727':'#424242'));
  }else{
    let x=d.x;
    date.lines.forEach((value,i)=>{
      drawText(ctx,value.text,x,d.y,value.font,value.lineHeight,i===2?'#272727':'#000000');x+=value.width;
      if(i<date.lines.length-1){x+=date.gap;line(x,d.y+(value.lineHeight-d.dividerHeight)/2,d.dividerWidth,d.dividerHeight);x+=date.gap+d.dividerWidth;}
    });
  }
}

export function glassTextLayout(g,speaker,description){
  const descriptionHeight=description?description.lines.length*description.lineHeight:0;
  const gap=descriptionHeight?g.gap:0,textHeight=speaker.lineHeight+gap+descriptionHeight;
  const panelHeight=descriptionHeight?g.height:Math.min(g.height,textHeight+2*g.paddingY);
  const panelY=g.y+g.height-panelHeight,nameY=panelY+(panelHeight-textHeight)/2;
  return {panelY,panelHeight,nameY,descriptionY:nameY+speaker.lineHeight+gap,textHeight};
}

function drawSpeaker(ctx,plan){
  const {spec,speaker,description}=plan;if(!speaker)return;
  if(spec.speaker){
    const s=spec.speaker;
    if(s.labelY!==undefined)drawText(ctx,'СПИКЕР',s.x,s.labelY,font(s.labelSize,600),s.labelSize*1.2,'#777777');
    drawText(ctx,speaker.text,s.x,s.y,speaker.font,speaker.lineHeight,'#373737');
    if(description)drawBlock(ctx,description,s.x,s.descriptionY,'#333333');
    return;
  }
  const g=spec.glass,{panelY,panelHeight,nameY,descriptionY}=glassTextLayout(g,speaker,description);
  // A glass overlay follows the same underlying pixels where the panel crosses the cutout.
  const x=Math.floor(g.x),y=Math.floor(panelY),w=Math.ceil(g.width),h=Math.ceil(panelHeight);
  const sample=document.createElement('canvas');sample.width=w;sample.height=h;
  sample.getContext('2d').drawImage(ctx.canvas,x,y,w,h,0,0,w,h);
  ctx.save();ctx.beginPath();ctx.roundRect(g.x,panelY,g.width,panelHeight,g.radius);ctx.clip();
  ctx.filter=`blur(${g.radius*.7}px)`;ctx.drawImage(sample,x,y);ctx.filter='none';
  const gradient=ctx.createLinearGradient(g.x,panelY,g.x+g.width,panelY);gradient.addColorStop(0,'rgba(46,46,46,.3)');gradient.addColorStop(1,'rgba(100,100,100,.32)');
  ctx.fillStyle=gradient;ctx.fillRect(g.x,panelY,g.width,panelHeight);ctx.restore();
  drawText(ctx,speaker.text,g.right,nameY,speaker.font,speaker.lineHeight,'#FFFFFF','right');
  if(description)drawBlock(ctx,description,g.right,descriptionY,'#FFFFFF','right');
}

export function paintMotif(ctx,image,rect,{original=false,intensity=1,opacity=1,blur=0,rotation=0}={}){
  ctx.save();ctx.translate(rect.x,rect.y);if(rotation)ctx.rotate(rotation*Math.PI/180);
  const paint=()=>ctx.drawImage(image,-rect.width/2,-rect.height/2,rect.width,rect.height);
  if(original){
    const layers=Math.floor(intensity);
    for(let i=0;i<layers;i++)paint();
    if(intensity>layers){ctx.globalAlpha=intensity-layers;paint();}
  }else{
    ctx.globalAlpha=Math.min(1,opacity*intensity);
    if(blur)ctx.filter=`blur(${blur}px)`;
    paint();
  }
  ctx.restore();
}

export async function drawSocialOutput(canvas,p,format,{cutout,loadImage,loadMotif,drawPhoto}){
  const ctx=canvas.getContext('2d');
  const plan=socialPlan(p,format,(text,f)=>{ctx.font=f;return ctx.measureText(text).width;},{photo:Boolean(cutout)});
  const {spec,card,theme}=plan,expert=p.entity==='expert',exactMotif=expert&&p.motif==='auto';
  canvas.width=card.width;canvas.height=card.height;
  ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,card.width,card.height);
  const motifSettings=motifAdjustment(p,format),photoSettings=photoAdjustment(p,format);
  const drawAdjustedMotif=(image,x,y,width,height,options)=>paintMotif(ctx,image,motifTransform(card,{x,y,width,height},motifSettings),{intensity:motifSettings.intensity,...options});
  if(exactMotif){const motif=await loadImage(assetRoot+spec.motif.file+'?v=20261223-2');drawAdjustedMotif(motif,spec.motif.x,spec.motif.y,motif.width,motif.height,{original:true});}
  else {
    const motif=await loadMotif(p),size=Math.max(card.width-spec.motif.x,card.height-spec.motif.y),ratio=Math.min(size/motif.image.width,size/motif.image.height);
    drawAdjustedMotif(motif.image,spec.motif.x,spec.motif.y,motif.image.width*ratio,motif.image.height*ratio,{original:motif.original,opacity:theme.opacity,blur:Math.max(1,size*.012)});
  }
  if(spec.logo){const logo=await loadImage(assetRoot+'youtube-logo.png'),r=spec.logo;ctx.drawImage(logo,r.x,r.y,r.width,r.height);}
  if(cutout)drawPhoto(ctx,cutout,socialPhotoRect(cutout.width,cutout.height,card,spec.photo,photoSettings.zoom,photoSettings.x),photoSettings.mirrored);
  else drawPlaceholder(ctx,socialPhotoRect(500,700,card,spec.photo,photoSettings.zoom,photoSettings.x),theme);
  if(plan.overline)drawText(ctx,plan.overline.text,spec.overline.x,spec.overline.y,plan.overline.font,plan.overline.lineHeight,'#3D3D3D');
  await drawRule(ctx,plan,loadImage,expert);
  roundFill(ctx,spec.badge.x,spec.badge.y,plan.badgeWidth,spec.badge.height,spec.badge.height/2,theme.accent);
  if(plan.badge)drawText(ctx,plan.badge.text,spec.badge.x+plan.badgeWidth/2,spec.badge.y,plan.badge.font,spec.badge.height,badgeInk(p),'center',true);
  if(plan.title){
    drawBlock(ctx,plan.title,spec.title.x,spec.title.y,expert?'#2F242E':theme.ink);
    const t=plan.title;drawBlock(ctx,{lines:t.subtitles,font:t.subtitleFont,lineHeight:t.subtitleLineHeight},spec.title.x,spec.title.y+t.lines.length*t.lineHeight+t.gap,expert?'#373737':theme.ink);
  }else drawText(ctx,'Сократите название',spec.title.x,spec.title.y,font(spec.title.size*.7,600),spec.title.size,'#B3282A');
  if(spec.date)await drawDate(ctx,plan,loadImage,expert);
  if(spec.register){const b=spec.register;roundFill(ctx,b.x,b.y,b.width,b.height,b.radius,'#226D8D');drawText(ctx,'ЗАРЕГИСТРИРОВАТЬСЯ',b.x+b.width/2,b.y,font(b.size,700,'Lato'),b.height,'#FFFFFF','center');}
  drawSpeaker(ctx,plan);
  if(spec.border){ctx.fillStyle='#000000';ctx.fillRect(0,0,card.width,1);ctx.fillRect(0,card.height-1,card.width,1);ctx.fillRect(0,0,1,card.height);ctx.fillRect(card.width-1,0,1,card.height);}
  return {errors:plan.errors,plan};
}
