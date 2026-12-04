import {icons} from './data.mjs?v=20261204';
import {escapeHtml as esc,matches} from './model.mjs?v=20261204';
import {resolveIconSvg} from './icon-assets.mjs?v=20261204';
import {CARD,entities,initialProject,effectiveIcon,formatDate,textLayout,coverRect,projectErrors,parseProject,zipFiles} from './workshop-model.mjs?v=20261204';

let project=initialProject(),lifecycle,version=0,cutoutImage=null,portraitImage=null;
const images=new Map();
let fonts;
function loadImage(url) {
  if(!images.has(url))images.set(url,new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{images.delete(url);reject(new Error('Не удалось прочитать изображение.'));};image.src=url;}));
  return images.get(url);
}
function readyFonts() {return fonts??=Promise.all([document.fonts.load('400 40px Lato','Мастер-класс'),document.fonts.load('700 50px Lato','Мастер-класс'),document.fonts.load('600 50px DesignInter','Мастер-класс')]);}
function save(blob,name) {const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
const field=(key,label,{type='text',max=80}={})=>`<label for="mk-${key}">${label}</label><input id="mk-${key}" data-field="${key}" type="${type}" maxlength="${max}" value="${esc(project[key])}">`;
const slider=(key,label,min,max,step)=>`<label for="mk-${key}" class="mk-range-label">${label}<output data-range-value="${key}">${project[key]}</output></label><input id="mk-${key}" data-field="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${project[key]}">`;

export function workshopPage() {
  return `<section class="page-intro"><p class="eyebrow">СОЗДАТЬ СВОЁ</p><h1>Мастерская</h1><p class="lead">Один мастер-класс — анонс и обложка видеозаписи.</p></section>
    <div class="mk-toolbar"><div><h2>Карточки мастер-класса</h2><p>1197 × 657 px · шаблоны из Figma</p></div><div class="mk-project-actions"><button class="text-action" type="button" data-project-save>Сохранить проект</button><button class="text-action" type="button" data-project-open>Открыть проект</button><input id="mk-project-file" type="file" accept="application/json,.json" hidden></div></div>
    <div id="mk-studio" class="mk-layout">
      <form id="mk-form" class="mk-form">
        <fieldset class="mk-entities"><legend>Сущность</legend>${Object.entries(entities).map(([id,t])=>`<label><input data-field="entity" type="radio" name="entity" value="${id}" ${project.entity===id?'checked':''}><span><i style="--entity-color:${t.accent}"></i>${t.name}</span></label>`).join('')}</fieldset>
        <section class="mk-form-section"><h3>Содержание</h3><label for="mk-title">Название мастер-класса</label><textarea id="mk-title" data-field="title" maxlength="240" rows="3">${esc(project.title)}</textarea><p class="mk-hint">Перенос строки можно задать клавишей Enter.</p>
          <details class="mk-subtitle" ${project.subtitle?'open':''}><summary>Дополнение к названию</summary><label for="mk-subtitle">Дополнительная строка (необязательно)</label><textarea id="mk-subtitle" data-field="subtitle" maxlength="180" rows="2">${esc(project.subtitle)}</textarea><p class="mk-hint">Для второй части названия, как в примере «Опыт из первых рук».</p></details>
          ${field('speaker','Имя и фамилия ведущего')}${field('topic','Тема',{max:64})}<p class="mk-hint">Знак # добавится автоматически.</p>
          <div class="mk-date-fields"><div>${field('date','Дата',{type:'date',max:10})}</div><div>${field('time','Время',{type:'time',max:5})}</div></div><p class="mk-hint">Дата и время нужны только для анонса. Время — по Москве.</p>
        </section>
        <section class="mk-form-section"><h3>Фото ведущего</h3>
          <p class="mk-photo-label">Для анонса</p><p class="mk-hint">Готовая обтравка PNG или WebP с прозрачным фоном, до 10 МБ.</p><div class="mk-photo-actions"><button type="button" class="secondary" data-upload="cutout">Загрузить обтравку</button><button type="button" class="text-action" data-remove-photo="cutout" ${project.cutout?'':'hidden'}>Убрать</button></div><input id="mk-cutout-file" type="file" accept="image/png,image/webp" hidden>
          <details class="mk-adjust"><summary>Положение обтравки</summary>${slider('cutoutZoom','Масштаб',.6,1.8,.01)}${slider('cutoutX','По горизонтали',-180,180,1)}${slider('cutoutY','По вертикали',-180,180,1)}</details>
          <p class="mk-photo-label">Для видеозаписи</p><p class="mk-hint">Круг 190 × 190 px. Можно использовать ту же обтравку или загрузить отдельное фото JPG, PNG, WebP до 10 МБ.</p><div class="mk-photo-actions"><button type="button" class="secondary" data-upload="portrait">Загрузить фото</button><button type="button" class="text-action" data-remove-photo="portrait" ${project.portrait?'':'hidden'}>Убрать</button></div><input id="mk-portrait-file" type="file" accept="image/jpeg,image/png,image/webp" hidden>
          <details class="mk-adjust"><summary>Кадрирование в круге</summary>${slider('portraitZoom','Масштаб',1,3,.01)}${slider('portraitX','По горизонтали',0,100,1)}${slider('portraitY','По вертикали',0,100,1)}</details>
        </section>
        <p class="mk-local-note">Фото и текст обрабатываются в этой вкладке. Для продолжения позже сохраните проект на своё устройство.</p>
      </form>
      <div class="mk-preview-column">
        <div class="mk-format-tabs" role="group" aria-label="Формат карточки"><button type="button" data-format="announcement" aria-pressed="${project.format==='announcement'}">Анонс МК</button><button type="button" data-format="recording" aria-pressed="${project.format==='recording'}">Видеозапись</button></div>
        <div class="mk-canvas-stage"><canvas id="mk-canvas" width="1197" height="657" role="img" aria-label="Предпросмотр карточки мастер-класса 1197 на 657 пикселей"></canvas></div>
        <div class="mk-preview-meta"><span id="mk-preview-label"></span><span>PNG · 1197 × 657 px</span></div>
        <div class="mk-export-actions"><button type="button" class="primary" id="mk-export" disabled>Скачать PNG</button><button type="button" class="secondary" id="mk-export-set" disabled>Скачать обе карточки ZIP</button></div>
        <div id="mk-validation" class="mk-validation" role="status" aria-live="polite"></div>
        <details class="mk-icon-picker" open><summary>Фоновая иконка из Библиотеки</summary><p>Общий каталог иконок. Цвет и размытие применяются автоматически по шаблону.</p><label class="mk-search-label" for="mk-icon-search">Найти иконку</label><input id="mk-icon-search" type="search" placeholder="Дуги, ленты, обучение…"><div id="mk-icon-grid" class="mk-icon-grid"></div><a class="text-action" href="#library/icons">Открыть Библиотеку иконок</a></details>
        <p class="mk-local-note">В драфте — демонстрационные данные. Иконки и Мастерская используют один опубликованный каталог; прямое подключение к оригиналам на Яндекс Диске появится во внутренней версии.</p>
      </div>
    </div>`;
}

function line(ctx,text,x,y,font,lineHeight,color,{center=false}={}) {
  ctx.font=font;ctx.fillStyle=color;ctx.textAlign=center?'center':'left';ctx.textBaseline='alphabetic';
  const metrics=ctx.measureText('Hg'),ascent=metrics.fontBoundingBoxAscent??parseFloat(font.match(/[\d.]+px/)[0])*.8,descent=metrics.fontBoundingBoxDescent??0;
  ctx.fillText(text,x,y+(lineHeight-ascent-descent)/2+ascent);ctx.textAlign='left';
}
function singleFont(ctx,text,size,width,family='Lato') {for(let n=size;n>=22;n--){ctx.font=`400 ${n}px ${family}`;if(ctx.measureText(text).width<=width)return ctx.font;}return null;}
function placeholder(ctx,box,theme,round=false) {
  ctx.save();ctx.fillStyle=theme.avatar;
  if(round){ctx.beginPath();ctx.arc(box.x+95,box.y+95,95,0,Math.PI*2);ctx.fill();ctx.clip();}
  ctx.fillStyle=theme.accent+'24';const cx=box.x+box.width/2,head=round?29:63,cy=box.y+box.height*(round?.36:.27);
  ctx.beginPath();ctx.arc(cx,cy,head,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(cx,box.y+box.height*.92,box.width*.35,box.height*.43,0,0,Math.PI*2);ctx.fill();ctx.restore();
}
async function motifImage(p) {
  const icon=effectiveIcon(p),theme=entities[p.entity];
  if(icon.file&&icon.id===theme.motif)return {image:await loadImage(icon.file),icon,original:true};
  let svg=await resolveIconSvg(icon,theme.accent,Math.round(icon.native?.width||586));
  if(icon.native){
    const document=new DOMParser().parseFromString(svg,'image/svg+xml');
    document.documentElement.setAttribute('width',icon.native.width);
    document.documentElement.setAttribute('height',icon.native.height);
    svg=new XMLSerializer().serializeToString(document.documentElement);
  }
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  try{return {image:await loadImage(url),icon,original:false};}finally{URL.revokeObjectURL(url);images.delete(url);}
}
async function drawOutput(canvas,p,format,{cutout=cutoutImage,portrait=portraitImage}={}) {
  await readyFonts();const motif=await motifImage(p),separator=await loadImage('assets/workshop/date-separator.svg');
  const ctx=canvas.getContext('2d'),theme=entities[p.entity],recorded=format==='recording';
  canvas.width=CARD.width;canvas.height=CARD.height;
  ctx.save();ctx.beginPath();ctx.roundRect(0,0,CARD.width,CARD.height,CARD.radius);ctx.clip();ctx.fillStyle=theme.background;ctx.fillRect(0,0,CARD.width,CARD.height);
  ctx.save();
  if(!motif.original){ctx.filter='blur(7px)';ctx.globalAlpha=theme.opacity;}
  if(motif.icon.native){const n=motif.icon.native;if(n.rotation){ctx.translate(n.x,n.y);ctx.rotate(n.rotation*Math.PI/180);ctx.drawImage(motif.image,-n.width/2,-n.height/2,n.width,n.height);}else ctx.drawImage(motif.image,n.x,n.y,n.width,n.height);}
  else ctx.drawImage(motif.image,730,70,586,586);
  ctx.restore();
  const badgeX=p.entity==='expert'?-92:-47,badgeW=p.entity==='expert'?497:506;
  ctx.fillStyle=theme.accent;ctx.beginPath();ctx.roundRect(badgeX,40,badgeW,61,20);ctx.fill();line(ctx,theme.name,badgeX+badgeW/2,50,'600 30px DesignInter',40.5,'#FFFFFF',{center:true});
  const plan=textLayout(p,format,(text,font)=>{ctx.font=font;return ctx.measureText(text).width;});
  const errors=projectErrors(p,format,{photo:recorded?Boolean(portrait||cutout):Boolean(cutout),layout:Boolean(plan)});
  if(plan){plan.lines.forEach((text,i)=>line(ctx,text,plan.x,plan.y+i*plan.lineHeight,plan.font,plan.lineHeight,theme.ink));plan.subtitle.forEach((text,i)=>line(ctx,text,plan.x,plan.subtitleY+i*plan.subtitleLineHeight,plan.subtitleFont,plan.subtitleLineHeight,'#000000'));}
  else line(ctx,'Название не помещается',45,240,'400 40px Lato',55,'#8D1638');
  const topic='#'+p.topic.replace(/^#+/,'').trim(),topicSize=recorded&&p.entity==='expert'?44.627:40,topicX=recorded?(p.entity==='expert'?40:p.entity==='experience'?51:45):45;
  const topicFont=singleFont(ctx,topic,topicSize,recorded?1120:660);
  if(topicFont)line(ctx,topic,topicX,recorded?(p.entity==='expert'?127:130):557,topicFont,recorded&&p.entity==='expert'?70.846:63.5,p.entity==='expert'&&recorded?'#38383866':'#76767666');else errors.push('Сократите тему.');
  const authorX=recorded?268:45,authorY=recorded?(p.entity==='expert'?488:512):509,authorFont=singleFont(ctx,p.speaker,38,recorded?880:650);
  if(authorFont)line(ctx,p.speaker,authorX,authorY,authorFont,39.52,'#333333');else errors.push('Сократите имя и фамилию ведущего.');
  if(!recorded){
    const dateY=p.entity==='partner'?134:p.entity==='expert'?142:144;
    const date=formatDate(p.date),font=singleFont(ctx,date,40,205)||'400 28px Lato';
    line(ctx,date||'Дата',45,dateY,font,41.6,'#000000');line(ctx,(p.time||'Время')+' по мск',292,p.entity==='partner'?134:144,'400 40px Lato',41.6,'#000000');
    ctx.save();ctx.translate(262,p.entity==='partner'?145:155);ctx.rotate(Math.PI/2);ctx.drawImage(separator,0,0,19,1);ctx.restore();
    const box=p.entity==='expert'?{x:701,y:101,width:496,height:567}:p.entity==='experience'?{x:716,y:75,width:507,height:604}:{x:713,y:130,width:520,height:528};
    if(cutout){const width=box.width*p.cutoutZoom;ctx.save();ctx.beginPath();ctx.rect(690,0,507,657);ctx.clip();ctx.drawImage(cutout,box.x+p.cutoutX+(box.width-width)/2,box.y+p.cutoutY,width,width*cutout.height/cutout.width);ctx.restore();}else placeholder(ctx,box,theme);
  }else {
    const box={x:topicX,y:p.entity==='expert'?414:434,width:190,height:190},photo=portrait||cutout;
    ctx.save();ctx.beginPath();ctx.arc(box.x+95,box.y+95,95,0,Math.PI*2);ctx.fillStyle=theme.avatar;ctx.fill();ctx.clip();
    if(photo){const r=coverRect(photo.width,photo.height,box,p.portraitZoom,p.portraitX,p.portraitY);ctx.drawImage(photo,r.x,r.y,r.width,r.height);}else placeholder(ctx,box,theme,true);
    ctx.restore();
  }
  ctx.restore();return {errors,plan};
}
function transparent(image) {
  const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const bytes=ctx.getImageData(0,0,c.width,c.height).data;
  for(let i=3;i<bytes.length;i+=4)if(bytes[i]<250)return true;return false;
}
async function readPhoto(file,kind) {
  const types=kind==='cutout'?['image/png','image/webp']:['image/jpeg','image/png','image/webp'];
  if(!types.includes(file.type))throw new Error(kind==='cutout'?'Для обтравки выберите PNG или WebP.':'Выберите JPG, PNG или WebP.');
  if(file.size>10*1024*1024)throw new Error('Фото должно быть не больше 10 МБ.');
  const url=URL.createObjectURL(file);let image;
  try{image=await loadImage(url);}finally{URL.revokeObjectURL(url);images.delete(url);}
  if(image.width*image.height>40_000_000)throw new Error('Фото слишком большое. Уменьшите его до 40 мегапикселей.');
  const ratio=Math.min(1,1800/Math.max(image.width,image.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(image.width*ratio));c.height=Math.max(1,Math.round(image.height*ratio));c.getContext('2d').drawImage(image,0,0,c.width,c.height);
  const data=c.toDataURL('image/png'),normalized=await loadImage(data);
  return {data,image:normalized,alpha:kind==='cutout'?transparent(normalized):false};
}

export function unmountWorkshop() {lifecycle?.abort();lifecycle=null;version++;}
export function mountWorkshop(notify) {
  const root=document.querySelector('#mk-studio');if(!root)return;
  lifecycle=new AbortController();const {signal}=lifecycle,form=root.querySelector('#mk-form');
  if(window.matchMedia('(max-width:780px)').matches)root.querySelector('.mk-icon-picker').open=false;
  const selectedExport=root.querySelector('#mk-export'),setExport=root.querySelector('#mk-export-set');
  let assetPending=false,exporting=false,gridVersion=0;
  const listen=(element,type,handler)=>element.addEventListener(type,handler,{signal});
  async function render() {
    const tick=++version;selectedExport.disabled=true;setExport.disabled=true;
    try {
      const canvas=document.createElement('canvas'),p={...project};
      const result=await drawOutput(canvas,p,p.format);
      const other=p.format==='announcement'?'recording':'announcement',otherCanvas=document.createElement('canvas');
      const otherResult=await drawOutput(otherCanvas,p,other);
      if(signal.aborted||tick!==version)return;
      const target=root.querySelector('#mk-canvas');target.getContext('2d').clearRect(0,0,CARD.width,CARD.height);target.getContext('2d').drawImage(canvas,0,0);
      root.querySelector('#mk-preview-label').textContent=`${entities[p.entity].name} · ${p.format==='announcement'?'Регистрация открыта':'Обложка видеозаписи'}`;
      root.querySelectorAll('[data-format]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.format===p.format)));
      selectedExport.disabled=Boolean(result.errors.length||assetPending||exporting);setExport.disabled=Boolean(result.errors.length||otherResult.errors.length||assetPending||exporting);
      const warning=root.querySelector('#mk-validation');warning.innerHTML=result.errors.length?`<p>Перед скачиванием:</p><ul>${result.errors.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>`:otherResult.errors.length?'<p>Эта карточка готова. Для комплекта проверьте второй формат.</p>':'<p>Готово к скачиванию. Оба формата используют одни данные.</p>';
      root.querySelectorAll('[data-remove-photo]').forEach(b=>b.hidden=!project[b.dataset.removePhoto]);
      root.querySelectorAll('[data-range-value]').forEach(o=>o.value=String(project[o.dataset.rangeValue]));
    }catch(error){if(!signal.aborted){root.querySelector('#mk-validation').textContent='Не удалось подготовить карточку. '+error.message;}}
  }
  async function renderGrid(query='') {
    const tick=++gridVersion,grid=root.querySelector('#mk-icon-grid'),theme=entities[project.entity];
    const filtered=icons.filter(i=>matches(i,query));
    grid.innerHTML=`<button type="button" class="mk-icon-auto" data-icon-pick="auto" aria-pressed="${project.motif==='auto'}"><strong>По шаблону</strong><span>Фон сущности</span></button>${filtered.map(i=>`<button type="button" data-icon-pick="${i.id}" aria-label="Фоновая иконка: ${i.name}" aria-pressed="${project.motif===i.id}"><span data-icon-preview="${i.id}" aria-hidden="true"></span><span>${i.name}</span></button>`).join('')}${!filtered.length?'<p class="mk-hint">Иконки не найдены.</p>':''}`;
    await Promise.all(filtered.map(async icon=>{try{const svg=await resolveIconSvg(icon,theme.accent,48);if(!signal.aborted&&tick===gridVersion){const target=grid.querySelector(`[data-icon-preview="${icon.id}"]`);if(target)target.innerHTML=svg;}}catch{if(tick===gridVersion)grid.querySelector(`[data-icon-preview="${icon.id}"]`)?.replaceChildren(document.createTextNode('SVG'));}}));
  }
  listen(form,'submit',event=>event.preventDefault());
  listen(form,'input',event=>{
    const key=event.target.dataset.field;if(!key)return;
    project[key]=event.target.type==='range'?Number(event.target.value):event.target.value;
    if(key==='entity')renderGrid(root.querySelector('#mk-icon-search').value);
    render();
  });
  listen(root,'click',async event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.format){project.format=button.dataset.format;render();}
    if(button.dataset.iconPick){project.motif=button.dataset.iconPick;renderGrid(root.querySelector('#mk-icon-search').value);render();}
    if(button.dataset.upload)root.querySelector(`#mk-${button.dataset.upload}-file`).click();
    if(button.dataset.removePhoto){const kind=button.dataset.removePhoto;images.delete(project[kind]);project[kind]='';if(kind==='cutout'){cutoutImage=null;project.cutoutTransparent=false;}else portraitImage=null;render();}
  });
  listen(root.querySelector('#mk-icon-search'),'input',event=>renderGrid(event.target.value));
  for(const kind of ['cutout','portrait'])listen(root.querySelector(`#mk-${kind}-file`),'change',async event=>{
    const file=event.target.files[0];if(!file)return;assetPending=true;selectedExport.disabled=true;setExport.disabled=true;
    try{const result=await readPhoto(file,kind);images.delete(project[kind]);project[kind]=result.data;if(kind==='cutout'){cutoutImage=result.image;project.cutoutTransparent=result.alpha;}else portraitImage=result.image;notify('Фото загружено в эту вкладку.');}
    catch(error){notify(error.message);}finally{assetPending=false;event.target.value='';if(!signal.aborted)render();}
  });
  async function exportCards(both) {
    if(assetPending||exporting)return;exporting=true;selectedExport.disabled=true;setExport.disabled=true;
    const p={...project},resources={cutout:cutoutImage,portrait:portraitImage};
    try {
      const files=[];
      for(const format of both?['announcement','recording']:[p.format]) {
        const canvas=document.createElement('canvas'),result=await drawOutput(canvas,p,format,resources);
        if(result.errors.length)throw new Error(result.errors[0]);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('Не удалось подготовить PNG.');
        files.push({name:format+'.png',blob});
      }
      if(both){const entries=await Promise.all(files.map(async f=>({name:f.name,bytes:new Uint8Array(await f.blob.arrayBuffer())})));save(new Blob([zipFiles(entries)],{type:'application/zip'}),`vesh-mk-${p.entity}.zip`);}
      else save(files[0].blob,`vesh-mk-${p.entity}-${p.format}.png`);
      notify(both?'Комплект из двух PNG подготовлен.':'PNG 1197 × 657 подготовлен.');
    }catch(error){notify(error.message);}finally{exporting=false;if(!signal.aborted)render();}
  }
  listen(selectedExport,'click',()=>exportCards(false));listen(setExport,'click',()=>exportCards(true));
  const saveButton=document.querySelector('[data-project-save]'),openButton=document.querySelector('[data-project-open]'),projectInput=document.querySelector('#mk-project-file');
  listen(saveButton,'click',()=>{save(new Blob([JSON.stringify(project)],{type:'application/json'}),'vesh-mk-project.json');notify('Проект подготовлен. Он содержит введённые данные и фото.');});
  listen(openButton,'click',()=>projectInput.click());
  listen(projectInput,'change',async event=>{
    const file=event.target.files[0];if(!file)return;
    try{
      if(file.size>40_000_000)throw new Error('Файл проекта слишком большой.');
      const next=parseProject(JSON.parse(await file.text())),nextCutout=next.cutout?await loadImage(next.cutout):null,nextPortrait=next.portrait?await loadImage(next.portrait):null;
      if([nextCutout,nextPortrait].some(image=>image&&Math.max(image.naturalWidth,image.naturalHeight)>1800))throw new Error('Фото в проекте превышает 1800 px. Загрузите его через форму.');
      if(nextCutout)next.cutoutTransparent=transparent(nextCutout);
      images.delete(project.cutout);images.delete(project.portrait);project=next;cutoutImage=nextCutout;portraitImage=nextPortrait;
      for(const input of form.querySelectorAll('[data-field]')){const key=input.dataset.field;if(input.type==='radio')input.checked=input.value===project[key];else input.value=project[key];}
      if(project.subtitle)form.querySelector('.mk-subtitle').open=true;
      await renderGrid();await render();notify('Проект открыт.');
    }catch(error){notify('Не удалось открыть проект. '+error.message);}finally{event.target.value='';}
  });
  renderGrid();render();
}
