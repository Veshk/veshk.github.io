import {icons} from './data.mjs?v=20261204-4';
import {escapeHtml as esc,matches} from './model.mjs?v=20261204-4';
import {resolveIconSvg} from './icon-assets.mjs?v=20261204-4';
import {CARD,entities,entityTheme,validateCustomEntities,protectShortWords,portraitBox,badgeInk,initialProject,effectiveIcon,formatDate,textLayout,coverRect,projectErrors,announcementPhotoRect,alphaBounds,dateTimeLayout,cardFileName,zipFiles} from './workshop-model.mjs?v=20261204-4';

let project=initialProject(),lifecycle,version=0,cutoutImage=null,portraitImage=null;
let catalogLoaded=false;
import {readEntityCatalog,writeEntityCatalog} from './entity-store.mjs?v=20261204-4';
const formatNames={announcement:'Анонс МК',recording:'Запись МК'};
function localCatalog(){try{return window.localStorage;}catch{return null;}}
function loadCatalog(){if(!catalogLoaded){project.customEntities=readEntityCatalog(localCatalog());catalogLoaded=true;}}
function entityButtons(){
  const items=[...Object.entries(entities).map(([id,t])=>({id,...t})),...project.customEntities];
  return items.map(t=>`<label class="mk-entity-choice"><input type="radio" name="entity" data-field="entity" value="${t.id}" ${project.entity===t.id?'checked':''}><span><i style="--entity-color:${t.accent}" aria-hidden="true"></i>${esc(t.name)}</span></label>`).join('');
}
const newEntityColors={background:'#F2F7FB',accent:'#226D8D',ink:'#18252A',avatar:'#D7E5EB'};
function normalizeHex(value){const code=String(value).trim().replace(/^#/,'');return /^[a-f\d]{6}$/i.test(code)?'#'+code.toUpperCase():null;}
function rangeLabel(key){return key.endsWith('Zoom')?Math.round(project[key]*100)+'%':String(project[key]);}

const images=new Map();
let fonts;
function loadImage(url) {
  if(!images.has(url))images.set(url,new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{images.delete(url);reject(new Error('Не удалось прочитать изображение.'));};image.src=url;}));
  return images.get(url);
}
function readyFonts() {return fonts??=Promise.all([document.fonts.load('400 40px Lato','Мастер-класс'),document.fonts.load('700 50px Lato','Мастер-класс'),document.fonts.load('600 50px DesignInter','Мастер-класс')]);}
function save(blob,name) {const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
const field=(key,label,{type='text',max=80}={})=>`<label for="mk-${key}">${label}</label><input id="mk-${key}" data-field="${key}" type="${type}" maxlength="${max}" value="${esc(project[key])}">`;
const slider=(key,label,min,max,step)=>`<label for="mk-${key}" class="mk-range-label">${label}<output data-range-value="${key}">${rangeLabel(key)}</output></label><input id="mk-${key}" data-field="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${project[key]}">`;

export function workshopPage() {
  return `<section class="page-intro"><p class="eyebrow">СОЗДАТЬ СВОЁ</p><h1>Мастерская</h1><p class="lead">Выберите инструмент и создайте материал в готовом дизайне.</p></section>
  <div class="workshop-tools"><a class="workshop-tool" href="#workshop/masterclass"><div class="workshop-tool-art" aria-hidden="true"><div><span>Эксперт ВЭШ</span><strong>Название<br>мастер-класса</strong><i></i></div></div><div class="workshop-tool-copy"><span class="eyebrow">ДОСТУПНО</span><h2>Карточки для МК</h2><p>Анонс и запись мастер-класса. Добавьте содержание, фото и выберите оформление.</p><span class="text-action">Создать карточки</span></div></a></div>
  <p class="mk-local-note">Здесь будут появляться новые инструменты: баннеры, сертификаты, обложки и другие типовые материалы.</p>`;
}
export function masterclassPage() {
  loadCatalog();
  return `<a class="text-action mk-back" href="#workshop">Все инструменты Мастерской</a><div class="mk-intro-row"><section class="page-intro"><p class="eyebrow">МАСТЕРСКАЯ</p><h1>Карточки для МК</h1><p class="lead">Один мастер-класс — две карточки 1197 × 657 px.</p></section>
    <div class="mk-toolbar"><div><h2>Анонс и запись</h2><p>Шаблоны из Figma · фото и текст остаются у вас</p></div></div></div>
    <div id="mk-studio" class="mk-layout">
      <form id="mk-form" class="mk-form">
        <fieldset class="mk-entities"><legend>Сущность</legend><div id="mk-entities">${entityButtons()}</div></fieldset>
        <button type="button" class="text-action mk-add-entity" data-entity-open>Добавить сущность</button>
        <section class="mk-form-section"><h3>Содержание</h3><label for="mk-title">Название мастер-класса</label><textarea id="mk-title" data-field="title" maxlength="240" rows="3">${esc(project.title)}</textarea><p class="mk-hint">Встроен типограф — защита от висячих предлогов.</p>
          <details class="mk-subtitle" ${project.subtitle?'open':''}><summary>Подзаголовок (при наличии)</summary><label for="mk-subtitle">Подзаголовок — необязательное поле</label><textarea id="mk-subtitle" data-field="subtitle" maxlength="180" rows="2">${esc(project.subtitle)}</textarea></details>
          ${field('speaker','Имя и фамилия ведущего')}${field('topic','Тема',{max:64})}<p class="mk-hint">Знак # добавится автоматически.</p>
          <div class="mk-date-fields"><div>${field('date','Дата',{type:'date',max:10})}</div><div>${field('time','Время',{type:'time',max:5})}</div></div><p class="mk-hint">Дата и время нужны только для анонса. Время — по Москве.</p>
        </section>
        ${['cutout','portrait'].map(kind=>`<section class="mk-form-section"><h3>Фото для ${kind==='cutout'?'Анонса МК':'Записи МК'}</h3><p class="mk-hint mk-photo-description">${kind==='cutout'?'Обтравленное фото PNG или WebP с прозрачным фоном, до 10 МБ.':'Круг 190 × 190 px. Используйте фото из анонса или загрузите отдельный JPG, PNG, WebP до 10 МБ.'}</p><div class="mk-photo-actions"><button type="button" class="secondary" data-upload="${kind}">Загрузить фото</button><button type="button" class="text-action" data-remove-photo="${kind}" ${project[kind]?'':'hidden'}>Убрать</button></div><button type="button" class="text-action" data-adjust="${kind}">${kind==='cutout'?'Настроить положение фото':'Кадрировать в круге'}</button><input id="mk-${kind}-file" type="file" accept="${kind==='cutout'?'image/png,image/webp':'image/jpeg,image/png,image/webp'}" hidden></section>`).join('')}
        <details class="mk-icon-picker"><summary>Фоновая иконка</summary><p>Иконки из общей Библиотеки. Цвет и размытие — по палитре сущности.</p><label class="mk-search-label" for="mk-icon-search">Найти иконку</label><input id="mk-icon-search" type="search" placeholder="Дуги, ленты, обучение…"><p class="mk-icon-selection" id="mk-icon-selection"></p><div id="mk-icon-grid" class="mk-icon-grid"></div><button class="text-action" type="button" id="mk-icons-more" hidden>Показать ещё</button><p class="mk-hint" id="mk-icons-count"></p><a class="text-action" href="#library/icons">Открыть Библиотеку иконок</a></details>
        <p class="mk-local-note">Тексты и фото обрабатываются только в этой вкладке.</p>
      </form>
      <div class="mk-preview-column"><div class="mk-sticky">
        <div class="mk-format-tabs" role="group" aria-label="Формат карточки">${Object.entries(formatNames).map(([id,name])=>`<button type="button" data-format="${id}" aria-pressed="${project.format===id}">${name}</button>`).join('')}</div>
        <div class="mk-canvas-stage"><canvas id="mk-canvas" width="1197" height="657" role="img" aria-label="Предпросмотр карточки мастер-класса 1197 на 657 пикселей"></canvas></div>
        <div class="mk-preview-meta"><span id="mk-preview-label"></span><span>PNG · 1197 × 657 px</span></div>
        <div class="mk-export-actions"><button type="button" class="primary" id="mk-export-announcement" disabled>Скачать Анонс МК</button><button type="button" class="secondary" id="mk-export-recording" disabled>Скачать Запись МК</button></div>
        <details class="mk-zip-option"><summary>Оба файла одним архивом</summary><button type="button" class="text-action" id="mk-export-set" disabled>Скачать ZIP</button></details>
        <div id="mk-validation" class="mk-validation" role="status" aria-live="polite"></div>
      </div></div>
      <dialog class="mk-photo-editor" id="mk-photo-editor" aria-labelledby="mk-photo-editor-title"><div class="mk-editor-header"><div><h2 id="mk-photo-editor-title"></h2><p>Меняйте положение — результат виден сразу.</p></div><button type="button" class="secondary" data-adjust-close>Готово</button></div><div class="mk-editor-preview"><canvas id="mk-adjust-canvas" width="1197" height="657" role="img" aria-label="Предпросмотр настройки фото"></canvas></div><div id="mk-adjust-controls" class="mk-editor-controls"></div></dialog>
      <dialog class="mk-entity-dialog" id="mk-entity-dialog" aria-labelledby="mk-entity-title"><form id="mk-entity-form" novalidate><h2 id="mk-entity-title">Новая сущность</h2><p>Укажите название и цветовую палитру в HEX.</p><label for="mk-new-name">Название сущности</label><input id="mk-new-name" maxlength="48" placeholder="Например, встречи сообщества" autocomplete="off"><div class="mk-entity-colors">${[['background','Фон карточки'],['accent','Основной цвет'],['ink','Цвет текста'],['avatar','Фон портрета']].map(([key,label])=>`<label for="mk-hex-${key}">${label}<span><i data-hex-preview="${key}" style="--swatch:${newEntityColors[key]}" aria-hidden="true"></i><input id="mk-hex-${key}" type="text" data-entity-color="${key}" value="${newEntityColors[key]}" maxlength="7" placeholder="#RRGGBB" spellcheck="false" autocomplete="off"></span></label>`).join('')}</div><p id="mk-entity-error" role="alert"></p><p class="mk-local-note">Новые сущности сохраняются в этом браузере.</p><div class="mk-entity-actions"><button class="primary" type="submit">Добавить</button><button class="secondary" type="button" data-entity-cancel>Отмена</button></div></form></dialog>
    </div>`;
}

function line(ctx,text,x,y,font,lineHeight,color,{center=false}={}) {
  ctx.font=font;ctx.fillStyle=color;ctx.textAlign=center?'center':'left';ctx.textBaseline='alphabetic';
  const metrics=ctx.measureText('Hg'),ascent=metrics.fontBoundingBoxAscent??parseFloat(font.match(/[\d.]+px/)[0])*.8,descent=metrics.fontBoundingBoxDescent??0;
  ctx.fillText(text,x,y+(lineHeight-ascent-descent)/2+ascent);ctx.textAlign='left';
}
function singleFont(ctx,text,size,width,family='Lato',weight=400,min=22) {for(let n=size;n>=min;n--){ctx.font=`${weight} ${n}px ${family}`;if(ctx.measureText(text).width<=width)return ctx.font;}return null;}
function placeholder(ctx,box,theme,round=false) {
  ctx.save();ctx.fillStyle=theme.avatar;
  if(round){ctx.beginPath();ctx.arc(box.x+95,box.y+95,95,0,Math.PI*2);ctx.fill();ctx.clip();}
  ctx.fillStyle=theme.accent+'24';const cx=box.x+box.width/2,head=round?29:63,cy=box.y+box.height*(round?.36:.27);
  ctx.beginPath();ctx.arc(cx,cy,head,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(cx,box.y+box.height*.92,box.width*.35,box.height*.43,0,0,Math.PI*2);ctx.fill();ctx.restore();
}
async function motifImage(p) {
  const icon=effectiveIcon(p),theme=entityTheme(p);
  if(icon.file&&icon.id===theme.motif&&theme.accent===entities[theme.base].accent)return {image:await loadImage(icon.file),icon,original:true};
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
export async function drawOutput(canvas,p,format,{cutout=cutoutImage,portrait=portraitImage}={}) {
  await readyFonts();const motif=await motifImage(p);
  const ctx=canvas.getContext('2d'),theme=entityTheme(p),entity=theme.base,recorded=format==='recording';
  canvas.width=CARD.width;canvas.height=CARD.height;
  ctx.save();ctx.beginPath();ctx.roundRect(0,0,CARD.width,CARD.height,CARD.radius);ctx.clip();ctx.fillStyle=theme.background;ctx.fillRect(0,0,CARD.width,CARD.height);
  ctx.save();
  if(!motif.original){ctx.filter='blur(7px)';ctx.globalAlpha=theme.opacity;}
  if(motif.icon.native){const n=motif.icon.native;if(n.rotation){ctx.translate(n.x,n.y);ctx.rotate(n.rotation*Math.PI/180);ctx.drawImage(motif.image,-n.width/2,-n.height/2,n.width,n.height);}else ctx.drawImage(motif.image,n.x,n.y,n.width,n.height);}
  else ctx.drawImage(motif.image,730,70,586,586);
  ctx.restore();
  const badgeX=-47,badgeW=506;
  ctx.fillStyle=theme.accent;ctx.beginPath();ctx.roundRect(badgeX,40,badgeW,61,20);ctx.fill();const badgeFont=singleFont(ctx,theme.name,30,badgeW-70,'DesignInter',600,18);
  if(badgeFont)line(ctx,theme.name,badgeX+badgeW/2,50,badgeFont,40.5,badgeInk(p),{center:true});
  const plan=textLayout(p,format,(text,font)=>{ctx.font=font;return ctx.measureText(text).width;});
  const errors=projectErrors(p,format,{photo:recorded?Boolean(portrait||cutout):Boolean(cutout),layout:Boolean(plan)});
  if(!badgeFont)errors.push('Сократите название сущности.');
  if(plan){plan.lines.forEach((text,i)=>line(ctx,text,plan.x,plan.y+i*plan.lineHeight,plan.font,plan.lineHeight,theme.ink));plan.subtitle.forEach((text,i)=>line(ctx,text,plan.x,plan.subtitleY+i*plan.subtitleLineHeight,plan.subtitleFont,plan.subtitleLineHeight,'#000000'));}
  else line(ctx,'Название не помещается',45,240,'400 40px Lato',55,'#8D1638');
  const topic='#'+p.topic.replace(/^#+/,'').trim(),topicFont=singleFont(ctx,topic,recorded?44.627:40,recorded?1120:660);
  if(topicFont)line(ctx,topic,recorded?40:45,recorded?127:557,topicFont,recorded?70.846:63.5,recorded?'#38383866':'#76767666');else errors.push('Сократите тему.');
  const authorX=recorded?268:45,authorY=recorded?488:509,authorFont=singleFont(ctx,p.speaker,38,recorded?880:650);
  if(authorFont)line(ctx,p.speaker,authorX,authorY,authorFont,39.52,'#333333');else errors.push('Сократите имя и фамилию ведущего.');
  if(!recorded){
    const date=formatDate(p.date)||'Дата',font=singleFont(ctx,date,40,245)||'400 28px Lato';
    ctx.font=font;const row=dateTimeLayout(ctx.measureText(date).width);
    line(ctx,date,row.dateX,row.y,font,row.height,'#000000');
    line(ctx,(p.time||'Время')+' по мск',row.timeX,row.y,'400 40px Lato',row.height,'#000000');
    ctx.fillStyle='#000000';ctx.fillRect(row.separatorX-1,row.y+(row.height-30)/2,2,30);
    if(cutout){const r=announcementPhotoRect(cutout.width,cutout.height,p.cutoutZoom,p.cutoutX,entity);drawPhoto(ctx,cutout,r,p.photoMirrored);}
    else placeholder(ctx,announcementPhotoRect(500,700,1,0,entity),theme);

  }else {
    const box=portraitBox(p),photo=portrait||cutout;
    ctx.save();ctx.beginPath();ctx.arc(box.x+95,box.y+95,95,0,Math.PI*2);ctx.fillStyle=theme.avatar;ctx.fill();ctx.clip();
    if(photo){const r=coverRect(photo.width,photo.height,box,p.portraitZoom,p.portraitX,p.portraitY);drawPhoto(ctx,photo,r,p.photoMirrored);}else placeholder(ctx,box,theme,true);
    ctx.restore();
  }
  ctx.restore();return {errors,plan};
}
function drawPhoto(ctx,photo,r,mirrored) {
  ctx.save();
  if(mirrored){ctx.translate(r.x+r.width,r.y);ctx.scale(-1,1);ctx.drawImage(photo,0,0,r.width,r.height);}
  else ctx.drawImage(photo,r.x,r.y,r.width,r.height);
  ctx.restore();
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
  const ratio=Math.min(1,4096/Math.max(image.width,image.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(image.width*ratio));c.height=Math.max(1,Math.round(image.height*ratio));c.getContext('2d').drawImage(image,0,0,c.width,c.height);
  let output=c;
  if(kind==='cutout'){
    const bounds=alphaBounds(c.getContext('2d').getImageData(0,0,c.width,c.height).data,c.width,c.height);
    if(!bounds)throw new Error('Фото полностью прозрачное. Выберите другое изображение.');
    output=document.createElement('canvas');output.width=bounds.width;output.height=bounds.height;
    output.getContext('2d').drawImage(c,bounds.x,bounds.y,bounds.width,bounds.height,0,0,bounds.width,bounds.height);
  }
  const data=output.toDataURL('image/png'),normalized=await loadImage(data);
  return {data,image:normalized,alpha:kind==='cutout'?transparent(normalized):false};

}

export function unmountWorkshop() {
  document.querySelectorAll('#mk-studio dialog[open]').forEach(dialog=>dialog.close());
  lifecycle?.abort();lifecycle=null;version++;
}
export function mountWorkshop(notify) {
  const root=document.querySelector('#mk-studio');if(!root)return;
  lifecycle=new AbortController();const {signal}=lifecycle,form=root.querySelector('#mk-form'),editor=root.querySelector('#mk-photo-editor'),entityDialog=root.querySelector('#mk-entity-dialog');
  const exports={announcement:root.querySelector('#mk-export-announcement'),recording:root.querySelector('#mk-export-recording')},setExport=root.querySelector('#mk-export-set');
  let assetPending=false,exporting=false,gridVersion=0,iconLimit=48,editorKind='cutout';
  const listen=(element,type,handler)=>element.addEventListener(type,handler,{signal});
  const disableExports=()=>{Object.values(exports).forEach(b=>b.disabled=true);setExport.disabled=true;};
  function persistCatalog(){return writeEntityCatalog(localCatalog(),project.customEntities);}
  async function render() {
    const tick=++version;disableExports();
    try {
      const p={...project},canvases={},results={};
      for(const format of ['announcement','recording']){const canvas=document.createElement('canvas');results[format]=await drawOutput(canvas,p,format);canvases[format]=canvas;}
      if(signal.aborted||tick!==version)return;
      const target=root.querySelector('#mk-canvas');target.getContext('2d').clearRect(0,0,CARD.width,CARD.height);target.getContext('2d').drawImage(canvases[p.format],0,0);
      if(editor.open){
        const preview=root.querySelector('#mk-adjust-canvas'),circle=editorKind==='portrait';
        preview.width=circle?190:CARD.width;preview.height=circle?190:CARD.height;preview.classList.toggle('mk-circle-preview',circle);
        const ctx=preview.getContext('2d');
        if(circle){const box=portraitBox(p);ctx.beginPath();ctx.arc(95,95,95,0,Math.PI*2);ctx.clip();ctx.drawImage(canvases.recording,box.x,box.y,190,190,0,0,190,190);}
        else ctx.drawImage(canvases.announcement,0,0);
      }
      root.querySelector('#mk-preview-label').textContent=entityTheme(p).name+' · '+formatNames[p.format];
      root.querySelectorAll('[data-format]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.format===p.format)));
      for(const format of Object.keys(exports)){exports[format].disabled=Boolean(results[format].errors.length||assetPending||exporting);exports[format].title=cardFileName(format,p.title);}
      setExport.disabled=Boolean(Object.values(results).some(r=>r.errors.length)||assetPending||exporting);
      const errors=results[p.format].errors,warning=root.querySelector('#mk-validation');
      warning.innerHTML=errors.length?`<p>Перед скачиванием ${formatNames[p.format]}:</p><ul>${errors.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>`:setExport.disabled?'<p>Эта карточка готова. Для второй проверьте её поля и фото.</p>':'<p>Обе карточки готовы. Скачивайте каждую отдельно или одним архивом.</p>';
      root.querySelectorAll('[data-remove-photo]').forEach(b=>b.hidden=!project[b.dataset.removePhoto]);
      root.querySelectorAll('[data-range-value]').forEach(o=>{o.value=rangeLabel(o.dataset.rangeValue);root.querySelector('#mk-'+o.dataset.rangeValue)?.setAttribute('aria-valuetext',o.value);});

    }catch(error){if(!signal.aborted)root.querySelector('#mk-validation').textContent='Не удалось подготовить карточку. '+error.message;}
  }
  async function renderGrid(query='') {
    const tick=++gridVersion,grid=root.querySelector('#mk-icon-grid'),theme=entityTheme(project);
    const filtered=icons.filter(i=>matches(i,query)),shown=filtered.slice(0,iconLimit);
    root.querySelector('#mk-icon-selection').textContent='Выбрано: '+(project.motif==='auto'?'по шаблону — ':'')+effectiveIcon(project).name;
    root.querySelector('#mk-icons-count').textContent=`${shown.length} из ${filtered.length}`;
    root.querySelector('#mk-icons-more').hidden=shown.length>=filtered.length;
    grid.innerHTML=`<button type="button" class="mk-icon-auto" data-icon-pick="auto" aria-pressed="${project.motif==='auto'}">По шаблону</button>${shown.map(i=>`<button type="button" data-icon-pick="${i.id}" title="${esc(i.name)}" aria-label="Фоновая иконка: ${esc(i.name)}" aria-pressed="${project.motif===i.id}"><span data-icon-preview="${i.id}" aria-hidden="true"></span></button>`).join('')}${!filtered.length?'<p class="mk-hint">Иконки не найдены.</p>':''}`;
    await Promise.all(shown.map(async icon=>{try{const svg=await resolveIconSvg(icon,theme.accent,32);if(!signal.aborted&&tick===gridVersion){const target=grid.querySelector(`[data-icon-preview="${icon.id}"]`);if(target)target.innerHTML=svg;}}catch{if(tick===gridVersion)grid.querySelector(`[data-icon-preview="${icon.id}"]`)?.replaceChildren(document.createTextNode('SVG'));}}));
  }
  function openEditor(kind) {
    editorKind=kind;project.format=kind==='cutout'?'announcement':'recording';
    root.querySelector('#mk-photo-editor-title').textContent='Фото для '+(kind==='cutout'?'Анонса МК':'Записи МК');
    root.querySelector('#mk-adjust-controls').innerHTML=kind==='cutout'?`${slider('cutoutZoom','Масштаб',.8,1.4,.01)}${slider('cutoutX','По горизонтали',-100,100,1)}<p class="mk-fit-note">Фото закреплено снизу. При сдвиге вправо край фото может выходить за карточку.</p>`:`${slider('portraitZoom','Масштаб',1,3,.01)}${slider('portraitX','По горизонтали',0,100,1)}${slider('portraitY','По вертикали',0,100,1)}`;
    root.querySelector('#mk-adjust-controls').insertAdjacentHTML('beforeend',`<button type="button" class="secondary mk-mirror" data-mirror aria-pressed="${project.photoMirrored}">Отразить фото</button><p class="mk-mirror-hint">Зеркально слева направо, для обеих карточек.</p>`);
    root.querySelector('.mk-editor-header p').textContent=kind==='cutout'?'Фото закреплено снизу. Результат виден сразу.':'Меняйте кадрирование — результат виден сразу.';
    editor.showModal();render();
  }
  listen(form,'submit',event=>event.preventDefault());
  listen(root,'input',event=>{
    const input=event.target,key=input.dataset.field;
    if(input.dataset.entityColor){const hex=normalizeHex(input.value);if(hex){root.querySelector(`[data-hex-preview="${input.dataset.entityColor}"]`).style.setProperty('--swatch',hex);input.removeAttribute('aria-invalid');}return;}
    if(!key)return;
    if(key==='title'||key==='subtitle'){
      const start=input.selectionStart,end=input.selectionEnd,next=protectShortWords(input.value);
      if(next!==input.value){input.value=next;input.setSelectionRange(start,end);}
    }
    project[key]=input.type==='range'?Number(input.value):input.value;
    if(key==='entity')renderGrid(root.querySelector('#mk-icon-search').value);
    render();
  });
  listen(root,'click',async event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.hasAttribute('data-mirror')){project.photoMirrored=!project.photoMirrored;button.setAttribute('aria-pressed',String(project.photoMirrored));render();}
    if(button.dataset.format){project.format=button.dataset.format;render();}
    if(button.dataset.iconPick){project.motif=button.dataset.iconPick;renderGrid(root.querySelector('#mk-icon-search').value);render();}
    if(button.dataset.upload)root.querySelector(`#mk-${button.dataset.upload}-file`).click();
    if(button.dataset.adjust)openEditor(button.dataset.adjust);
    if(button.hasAttribute('data-adjust-close'))editor.close();
    if(button.dataset.removePhoto){const kind=button.dataset.removePhoto;images.delete(project[kind]);project[kind]='';if(kind==='cutout'){cutoutImage=null;project.cutoutTransparent=false;}else portraitImage=null;render();}
    if(button.hasAttribute('data-entity-open')){root.querySelector('#mk-entity-error').textContent='';entityDialog.showModal();}
    if(button.hasAttribute('data-entity-cancel'))entityDialog.close();
  });
  listen(root.querySelector('#mk-entity-form'),'submit',async event=>{
    event.preventDefault();
    try{
      const item={id:'custom-'+crypto.randomUUID(),name:root.querySelector('#mk-new-name').value,base:'expert'};
      let invalid=null;
      root.querySelectorAll('[data-entity-color]').forEach(input=>{const hex=normalizeHex(input.value);input.setAttribute('aria-invalid',String(!hex));if(!hex)invalid??=input;else{input.value=hex;item[input.dataset.entityColor]=hex;}});
      if(invalid){invalid.focus();throw new Error('Укажите цвета в HEX: например, #226D8D.');}
      const next=validateCustomEntities([...project.customEntities,item]);
      await readyFonts();const ctx=document.createElement('canvas').getContext('2d');ctx.font='600 18px DesignInter';
      if(ctx.measureText(item.name.trim()).width>420)throw new Error('Сократите название: оно не помещается на плашке.');
      project.customEntities=next;project.entity=item.id;project.motif='auto';
      const saved=persistCatalog();root.querySelector('#mk-entities').innerHTML=entityButtons();entityDialog.close();root.querySelector('#mk-new-name').value='';
      renderGrid();render();notify(saved?'Сущность сохранена в этом браузере.':'Сущность добавлена в эту вкладку. Хранилище браузера недоступно.');
    }catch(error){root.querySelector('#mk-entity-error').textContent=error.message;}
  });
  listen(root.querySelector('#mk-icon-search'),'input',event=>{iconLimit=48;renderGrid(event.target.value);});
  listen(root.querySelector('#mk-icons-more'),'click',()=>{iconLimit+=48;renderGrid(root.querySelector('#mk-icon-search').value);});
  for(const kind of ['cutout','portrait'])listen(root.querySelector(`#mk-${kind}-file`),'change',async event=>{
    const file=event.target.files[0];if(!file)return;assetPending=true;disableExports();
    try{const result=await readPhoto(file,kind);images.delete(project[kind]);project[kind]=result.data;if(kind==='cutout'){cutoutImage=result.image;project.cutoutTransparent=result.alpha;project.cutoutZoom=1.2;project.cutoutX=0;if(!portraitImage){project.portraitZoom=1;project.portraitX=50;project.portraitY=0;}}else {portraitImage=result.image;project.portraitZoom=1;project.portraitX=50;project.portraitY=0;}notify('Фото загружено. Настройте его на предпросмотре.');if(!signal.aborted)openEditor(kind);}
    catch(error){notify(error.message);}finally{assetPending=false;event.target.value='';if(!signal.aborted)render();}
  });
  async function exportCards(format) {
    if(assetPending||exporting)return;exporting=true;disableExports();
    const p={...project},resources={cutout:cutoutImage,portrait:portraitImage},both=format==='both';
    try {
      const files=[];
      for(const item of both?['announcement','recording']:[format]) {
        const canvas=document.createElement('canvas'),result=await drawOutput(canvas,p,item,resources);
        if(result.errors.length)throw new Error(result.errors[0]);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('Не удалось подготовить PNG.');
        files.push({name:cardFileName(item,p.title),blob});
      }
      if(both){const entries=await Promise.all(files.map(async f=>({name:f.name,bytes:new Uint8Array(await f.blob.arrayBuffer())})));save(new Blob([zipFiles(entries)],{type:'application/zip'}),cardFileName('both',p.title));}
      else save(files[0].blob,cardFileName(format,p.title));
      notify(both?'Архив из двух PNG подготовлен.':formatNames[format]+' — PNG подготовлен.');
    }catch(error){notify(error.message);}finally{exporting=false;if(!signal.aborted)render();}
  }
  for(const format of Object.keys(exports))listen(exports[format],'click',()=>exportCards(format));
  listen(setExport,'click',()=>exportCards('both'));
  renderGrid();render();
}
