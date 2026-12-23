import {icons} from './data.mjs?v=20261209';
import {escapeHtml as esc,matches} from './model.mjs?v=20261209';
import {resolveIconSvg} from './icon-assets.mjs?v=20261209';
import {CARD,CARD_FORMATS,SOCIAL_FORMATS,entities,entityTheme,validateCustomEntities,protectShortWords,portraitBox,badgeInk,initialProject,effectiveIcon,formatDate,textLayout,coverRect,projectErrors,announcementPhotoRect,announcementPhotoLimit,photoAdjustment,motifAdjustment,updateAdjustment,motifTransform,alphaBounds,dateTimeLayout,cardFileName,zipFiles} from './workshop-model.mjs?v=20261223-3';
import {drawSocialOutput,socialPlan,paintMotif} from './social-cards.mjs?v=20261223-3';

let project=initialProject(),lifecycle,version=0,cutoutImage=null,portraitImage=null;
let catalogLoaded=false;
import {readEntityCatalog,writeEntityCatalog} from './entity-store.mjs?v=20261223-3';
const formatNames=Object.fromEntries(Object.entries(CARD_FORMATS).map(([id,f])=>[id,f.name]));
const platformFormats=['announcement','recording'];
const allFormats=Object.keys(CARD_FORMATS);
function localCatalog(){try{return window.localStorage;}catch{return null;}}
function loadCatalog(){if(!catalogLoaded){project.customEntities=readEntityCatalog(localCatalog());catalogLoaded=true;}}
function entityButtons(){
  const items=[...Object.entries(entities).map(([id,t])=>({id,...t})),...project.customEntities];
  return items.map(t=>`<label class="mk-entity-choice"><input type="radio" name="entity" data-field="entity" value="${t.id}" ${project.entity===t.id?'checked':''}><span><i style="--entity-color:${t.accent}" aria-hidden="true"></i>${esc(t.name)}</span></label>`).join('');
}
const newEntityColors={background:'#F2F7FB',accent:'#226D8D',ink:'#18252A',avatar:'#D7E5EB'};
function normalizeHex(value){const code=String(value).trim().replace(/^#/,'');return /^[a-f\d]{6}$/i.test(code)?'#'+code.toUpperCase():null;}
function rangeLabel(key,value){return key==='zoom'||key==='intensity'?Math.round(value*100)+'%':String(value);}

const images=new Map();
let fonts;
function loadImage(url) {
  if(!images.has(url))images.set(url,new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{images.delete(url);reject(new Error('Не удалось прочитать изображение.'));};image.src=url;}));
  return images.get(url);
}
function readyFonts() {return fonts??=Promise.all([document.fonts.load('400 40px Lato','Мастер-класс'),document.fonts.load('700 50px Lato','Мастер-класс'),...['400','600','700'].map(weight=>document.fonts.load(`${weight} 50px DesignInter`,'Мастер-класс 12:00'))]);}
function save(blob,name) {const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
const field=(key,label,{type='text',max=80}={})=>`<label for="mk-${key}">${label}</label><input id="mk-${key}" data-field="${key}" type="${type}" maxlength="${max}" value="${esc(project[key])}">`;
const slider=(key,label,min,max,step,value)=>`<label for="mk-adjust-${key}" class="mk-range-label">${label}<output data-range-value="${key}">${rangeLabel(key,value)}</output></label><input id="mk-adjust-${key}" data-adjustment="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-valuetext="${rangeLabel(key,value)}">`;

export function workshopPage() {
  return `<section class="page-intro"><p class="eyebrow">СОЗДАТЬ СВОЁ</p><h1>Мастерская</h1><p class="lead">Выберите инструмент и создайте материал в готовом дизайне.</p></section>
  <div class="workshop-tools"><a class="workshop-tool" href="#workshop/masterclass"><div class="workshop-tool-art" aria-hidden="true"><div><span>Эксперт ВЭШ</span><strong>Название<br>мастер-класса</strong><i></i></div></div><div class="workshop-tool-copy"><span class="eyebrow">ДОСТУПНО</span><h2>Карточки для МК</h2><p>Анонс, запись и семь промоформатов для одного мастер-класса.</p><span class="text-action">Создать карточки</span></div></a></div>
  <p class="mk-local-note">Здесь будут появляться новые инструменты: баннеры, сертификаты, обложки и другие типовые материалы.</p>`;
}
export function masterclassPage() {
  loadCatalog();
  return `<a class="text-action mk-back" href="#workshop">Все инструменты Мастерской</a><div class="mk-intro-row"><section class="page-intro"><p class="eyebrow">МАСТЕРСКАЯ</p><h1>Карточки для МК</h1><p class="lead">Заполните данные один раз и получите девять изображений для мастер-класса.</p></section>
    <div class="mk-toolbar"><div><h2>Комплект материалов</h2><p>Шаблоны из Figma / фото и текст остаются у вас</p></div></div></div>
    <div id="mk-studio" class="mk-layout">
      <form id="mk-form" class="mk-form">
        <fieldset class="mk-entities"><legend>Сущность</legend><div id="mk-entities">${entityButtons()}</div></fieldset>
        <button type="button" class="text-action mk-add-entity" data-entity-open>Добавить сущность</button>
        <section class="mk-form-section"><h3>Содержание</h3><label for="mk-title">Название мастер-класса</label><textarea id="mk-title" data-field="title" maxlength="240" rows="3">${esc(project.title)}</textarea><p class="mk-hint">Типограф защищает заголовок, подзаголовок и описание спикера от висячих коротких слов.</p>
          <details class="mk-subtitle" ${project.subtitle?'open':''}><summary>Подзаголовок (при наличии)</summary><label for="mk-subtitle">Подзаголовок — необязательное поле</label><textarea id="mk-subtitle" data-field="subtitle" maxlength="180" rows="2">${esc(project.subtitle)}</textarea></details>
          ${field('speaker','Имя и фамилия ведущего')}${field('topic','Тема',{max:64})}<p class="mk-hint">Знак # добавится автоматически.</p>
          <div class="mk-date-fields"><div>${field('date','Дата',{type:'date',max:10})}</div><div>${field('time','Время',{type:'time',max:5})}</div></div><p class="mk-hint">Время — по Москве.</p>
        </section>
        <section class="mk-form-section"><h3>Для промоматериалов</h3>
          ${field('overline','Надзаголовок',{max:70})}<p class="mk-hint">Например, бесплатный вебинар или платный мастер-класс.</p>
          <label for="mk-event-format">Формат проведения</label><select id="mk-event-format" data-field="eventFormat">${['онлайн','очно'].map(value=>`<option value="${value}" ${project.eventFormat===value?'selected':''}>${value==='онлайн'?'Онлайн':'Очно'}</option>`).join('')}</select>
          <label for="mk-speaker-description">Описание спикера (необязательно)</label><textarea id="mk-speaker-description" data-field="speakerDescription" rows="3" maxlength="300">${esc(project.speakerDescription)}</textarea><p class="mk-hint">На обложке YouTube остаётся только имя и фамилия.</p>
        </section>
        ${['cutout','portrait'].map(kind=>`<section class="mk-form-section"><h3>${kind==='cutout'?'Фото для анонса и промоматериалов':'Фото для Записи МК'}</h3><p class="mk-hint mk-photo-description">${kind==='cutout'?'Обтравленное фото PNG или WebP с прозрачным фоном, до 10 МБ. Используется во всех восьми форматах с обтравкой.':'Круг 190 × 190 px. Используйте фото из анонса или загрузите отдельный JPG, PNG, WebP до 10 МБ.'}</p><div class="mk-photo-actions"><button type="button" class="secondary" data-upload="${kind}">Загрузить фото</button><button type="button" class="text-action" data-remove-photo="${kind}" ${project[kind]?'':'hidden'}>Убрать</button></div><button type="button" class="text-action" data-adjust="${kind}">${kind==='cutout'?'Настроить положение фото':'Кадрировать в круге'}</button><input id="mk-${kind}-file" type="file" accept="${kind==='cutout'?'image/png,image/webp':'image/jpeg,image/png,image/webp'}" hidden></section>`).join('')}
        <details class="mk-icon-picker"><summary>Фоновая иконка</summary><p>Иконки из общей Библиотеки. Цвет и размытие — по палитре сущности.</p><label class="mk-search-label" for="mk-icon-search">Найти иконку</label><input id="mk-icon-search" type="search" placeholder="Дуги, ленты, обучение…"><p class="mk-icon-selection" id="mk-icon-selection"></p><div id="mk-icon-grid" class="mk-icon-grid"></div><button class="text-action" type="button" id="mk-icons-more" hidden>Показать ещё</button><p class="mk-hint" id="mk-icons-count"></p><a class="text-action" href="#library/icons">Открыть Библиотеку иконок</a></details>
        <p class="mk-local-note">Тексты и фото обрабатываются только в этой вкладке.</p>
      </form>
      <div class="mk-preview-column"><div class="mk-sticky">
        <div class="mk-format-tabs" role="group" aria-label="Формат карточки">${Object.entries(CARD_FORMATS).map(([id,f])=>`<button type="button" data-format="${id}" aria-pressed="${project.format===id}">${f.name}<small>${f.width} × ${f.height}</small></button>`).join('')}</div>
        <div class="mk-format-adjustments"><button type="button" class="secondary" data-adjust="current">Настроить фото</button><button type="button" class="secondary" data-adjust="motif">Фоновая иконка: масштаб и положение</button></div>
        <div class="mk-canvas-stage"><canvas id="mk-canvas" width="1197" height="657" role="img" aria-label="Предпросмотр карточки мастер-класса"></canvas></div>
        <div class="mk-preview-meta"><span id="mk-preview-label"></span><span id="mk-preview-size"></span></div>
        <div class="mk-export-actions"><button type="button" class="secondary" id="mk-export-current" disabled></button><button type="button" class="primary" id="mk-export-set" disabled>Скачать весь комплект карточек</button></div>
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
  await readyFonts();
  if(Object.hasOwn(SOCIAL_FORMATS,format))return drawSocialOutput(canvas,p,format,{cutout,loadImage,loadMotif:motifImage,drawPhoto});
  const motif=await motifImage(p);
  const ctx=canvas.getContext('2d'),theme=entityTheme(p),recorded=format==='recording',photoSettings=photoAdjustment(p,format),motifSettings=motifAdjustment(p,format);
  canvas.width=CARD.width;canvas.height=CARD.height;
  ctx.save();ctx.beginPath();ctx.roundRect(0,0,CARD.width,CARD.height,CARD.radius);ctx.clip();ctx.fillStyle=theme.background;ctx.fillRect(0,0,CARD.width,CARD.height);
  const n=motif.icon.native||{x:730,y:70,width:586,height:586,rotation:0};
  const motifRect={x:n.x-(n.rotation?n.width/2:0)-(recorded?0:200),y:n.y-(n.rotation?n.height/2:0),width:n.width,height:n.height};
  const adjusted=motifTransform(CARD,motifRect,motifSettings);
  paintMotif(ctx,motif.image,adjusted,{original:motif.original,intensity:motifSettings.intensity*(!recorded&&motif.original?3:1),opacity:recorded?theme.opacity:Math.min(.3,theme.opacity*2.2),blur:7,rotation:n.rotation});
  const badgeX=-47,badgeW=506;
  ctx.fillStyle=theme.accent;ctx.beginPath();ctx.roundRect(badgeX,40,badgeW,61,20);ctx.fill();const badgeFont=singleFont(ctx,theme.name,30,badgeW-70,'DesignInter',600,18);
  if(badgeFont)line(ctx,theme.name,badgeX+badgeW/2,50,badgeFont,40.5,badgeInk(p),{center:true});
  const plan=textLayout(p,format,(text,font)=>{ctx.font=font;return ctx.measureText(text).width;});
  const errors=projectErrors(p,format,{photo:recorded?Boolean(portrait||cutout):Boolean(cutout),layout:Boolean(plan)});
  if(!badgeFont)errors.push('Сократите название сущности.');
  if(plan){plan.lines.forEach((text,i)=>line(ctx,text,plan.x,plan.y+i*plan.lineHeight,plan.font,plan.lineHeight,theme.ink));plan.subtitle.forEach((text,i)=>line(ctx,text,plan.x,plan.subtitleY+i*plan.subtitleLineHeight,plan.subtitleFont,plan.subtitleLineHeight,'#000000'));}
  else line(ctx,'Название не помещается',45,240,'400 40px Lato',55,'#B3282A');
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
    if(cutout){const r=announcementPhotoRect(cutout.width,cutout.height,photoSettings.zoom,photoSettings.x);drawPhoto(ctx,cutout,r,photoSettings.mirrored);}
    else placeholder(ctx,announcementPhotoRect(500,700,photoSettings.zoom,photoSettings.x),theme);

  }else {
    const box=portraitBox(p),photo=portrait||cutout;
    ctx.save();ctx.beginPath();ctx.arc(box.x+95,box.y+95,95,0,Math.PI*2);ctx.fillStyle=theme.avatar;ctx.fill();ctx.clip();
    if(photo){const r=coverRect(photo.width,photo.height,box,photoSettings.zoom,photoSettings.x,photoSettings.y);drawPhoto(ctx,photo,r,photoSettings.mirrored);}else placeholder(ctx,box,theme,true);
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
  const currentExport=root.querySelector('#mk-export-current'),setExport=root.querySelector('#mk-export-set'),editorPreview=root.querySelector('#mk-adjust-canvas');
  let assetPending=false,exporting=false,gridVersion=0,iconLimit=48,editorKind='cutout',adjustmentFrame=0,motifDrag=null;
  const listen=(element,type,handler)=>element.addEventListener(type,handler,{signal});
  const disableExports=()=>{currentExport.disabled=true;setExport.disabled=true;};
  function persistCatalog(){return writeEntityCatalog(localCatalog(),project.customEntities);}
  async function render() {
    const tick=++version;disableExports();
    try {
      const p={...project},canvases={},results={};
      for(const format of platformFormats){const canvas=document.createElement('canvas');results[format]=await drawOutput(canvas,p,format);canvases[format]=canvas;}
      if(signal.aborted||tick!==version)return;
      const measureContext=canvases.announcement.getContext('2d');
      const measure=(text,font)=>{measureContext.font=font;return measureContext.measureText(text).width;};
      for(const format of Object.keys(SOCIAL_FORMATS))results[format]=socialPlan(p,format,measure,{photo:Boolean(cutoutImage)});
      if(Object.hasOwn(SOCIAL_FORMATS,p.format)){
        const canvas=document.createElement('canvas');results[p.format]=await drawOutput(canvas,p,p.format);canvases[p.format]=canvas;
      }
      if(signal.aborted||tick!==version)return;
      const target=root.querySelector('#mk-canvas'),selected=CARD_FORMATS[p.format];target.width=selected.width;target.height=selected.height;target.getContext('2d').drawImage(canvases[p.format],0,0);
      target.classList.toggle('mk-canvas-portrait',selected.height>selected.width);target.classList.toggle('mk-canvas-bordered',p.format==='youtube');
      target.setAttribute('aria-label',`Предпросмотр ${selected.name}, ${selected.width} на ${selected.height} пикселей`);
      if(editor.open){
        const preview=root.querySelector('#mk-adjust-canvas'),circle=editorKind==='portrait';
        preview.width=circle?190:selected.width;preview.height=circle?190:selected.height;preview.classList.toggle('mk-circle-preview',circle);
        preview.classList.toggle('mk-canvas-bordered',!circle&&p.format==='youtube');
        const ctx=preview.getContext('2d');
        if(circle){const box=portraitBox(p);ctx.beginPath();ctx.arc(95,95,95,0,Math.PI*2);ctx.clip();ctx.drawImage(canvases.recording,box.x,box.y,190,190,0,0,190,190);}
        else ctx.drawImage(canvases[p.format],0,0);
      }
      root.querySelector('#mk-preview-label').textContent=entityTheme(p).name+' / '+formatNames[p.format];
      root.querySelector('#mk-preview-size').textContent=`PNG / ${selected.width} × ${selected.height} px`;
      root.querySelectorAll('[data-format]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.format===p.format)));
      currentExport.disabled=Boolean(results[p.format].errors.length||assetPending||exporting);
      currentExport.textContent=`Скачать ${formatNames[p.format]}`;currentExport.title=cardFileName(p.format,p.title);
      const incomplete=allFormats.filter(format=>results[format].errors.length);
      setExport.disabled=Boolean(incomplete.length||assetPending||exporting);
      const errors=results[p.format].errors,warning=root.querySelector('#mk-validation');
      warning.innerHTML=errors.length?`<p>Перед скачиванием ${formatNames[p.format]}:</p><ul>${errors.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>`:incomplete.length?`<p>Эта карточка готова. Для полного комплекта проверьте ${incomplete.map(format=>esc(formatNames[format])).join(', ')}.</p>`:'<p>Все девять карточек готовы. Скачивайте отдельные PNG или весь комплект.</p>';
      root.querySelectorAll('[data-remove-photo]').forEach(b=>b.hidden=!project[b.dataset.removePhoto]);
      root.querySelectorAll('[data-range-value]').forEach(o=>{const input=root.querySelector('#mk-adjust-'+o.dataset.rangeValue);o.value=rangeLabel(o.dataset.rangeValue,Number(input.value));input.setAttribute('aria-valuetext',o.value);});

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
  function editorControls(){
    const format=project.format,isMotif=editorKind==='motif',circle=editorKind==='portrait';
    const settings=isMotif?motifAdjustment(project,format):photoAdjustment(project,format);
    const maxZoom=isMotif?1.8:circle?3:format==='announcement'&&cutoutImage?announcementPhotoLimit(cutoutImage.width,cutoutImage.height):1.4;
    const controls=`${slider('zoom','Масштаб',isMotif ? .5 : circle ? 1 : .8,maxZoom,.01,settings.zoom)}${slider('x','По горизонтали',circle?0:-100,100,1,settings.x)}${isMotif||circle?slider('y','По вертикали',circle?0:-100,100,1,settings.y):'<p class="mk-fit-note">Фото закреплено снизу. При сдвиге вправо край может выходить за карточку.</p>'}${isMotif?slider('intensity','Интенсивность',.25,2,.05,settings.intensity):''}`;
    root.querySelector('#mk-photo-editor-title').textContent=`${isMotif?'Фоновая иконка':'Фото'} / ${formatNames[format]}`;
    root.querySelector('.mk-editor-header p').textContent=isMotif?'Перетаскивайте иконку на макете или используйте ползунки. Настройки действуют для этого макета.':'Настройки сохраняются только для выбранного макета.';
    editorPreview.classList.toggle('mk-motif-draggable',isMotif);
    editorPreview.setAttribute('aria-label',isMotif?'Предпросмотр фоновой иконки. Можно перетаскивать мышью или изменять положение ползунками.':'Предпросмотр настройки фото');
    root.querySelector('#mk-adjust-controls').innerHTML=controls+(isMotif?'':`<button type="button" class="secondary mk-mirror" data-mirror aria-pressed="${settings.mirrored}">Отразить фото</button>`)+`<button type="button" class="text-action" data-adjust-reset>Сбросить настройки этого макета</button>`;
  }
  function changeAdjustment(values){
    const map=editorKind==='motif'?'motifAdjustments':'photoAdjustments';
    project[map]=updateAdjustment(project,editorKind,project.format,values);
    for(const [key,value] of Object.entries(values)){
      const input=root.querySelector(`#mk-adjust-${key}`),output=root.querySelector(`[data-range-value="${key}"]`);
      if(input){input.value=value;input.setAttribute('aria-valuetext',rangeLabel(key,value));}
      if(output)output.value=rangeLabel(key,value);
    }
    if(!adjustmentFrame)adjustmentFrame=requestAnimationFrame(()=>{adjustmentFrame=0;if(!signal.aborted)render();});
  }
  function openEditor(kind) {
    if(kind==='current')kind=project.format==='recording'?'portrait':'cutout';
    editorKind=kind;if(kind==='portrait')project.format='recording';else if(kind==='cutout'&&project.format==='recording')project.format='announcement';
    editorControls();editor.showModal();render();
  }
  listen(form,'submit',event=>event.preventDefault());
  listen(editorPreview,'pointerdown',event=>{
    if(editorKind!=='motif'||event.button!==0)return;
    const rect=editorPreview.getBoundingClientRect(),scale=Math.min(rect.width/editorPreview.width,rect.height/editorPreview.height);
    if(!(scale>0))return;
    motifDrag={id:event.pointerId,x:event.clientX,y:event.clientY,width:editorPreview.width*scale,height:editorPreview.height*scale,settings:motifAdjustment(project,project.format)};
    editorPreview.setPointerCapture(event.pointerId);event.preventDefault();
  });
  listen(editorPreview,'pointermove',event=>{
    if(!motifDrag||motifDrag.id!==event.pointerId)return;
    const clamp=value=>Math.max(-100,Math.min(100,Math.round(value)));
    changeAdjustment({x:clamp(motifDrag.settings.x+(event.clientX-motifDrag.x)*200/motifDrag.width),y:clamp(motifDrag.settings.y+(event.clientY-motifDrag.y)*200/motifDrag.height)});
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(editorPreview,type,()=>{motifDrag=null;});
  listen(editor,'close',()=>{motifDrag=null;});
  signal.addEventListener('abort',()=>{if(adjustmentFrame)cancelAnimationFrame(adjustmentFrame);},{once:true});
  listen(root,'input',event=>{
    const input=event.target,key=input.dataset.field;
    if(input.dataset.adjustment){changeAdjustment({[input.dataset.adjustment]:Number(input.value)});return;}
    if(input.dataset.entityColor){const hex=normalizeHex(input.value);if(hex){root.querySelector(`[data-hex-preview="${input.dataset.entityColor}"]`).style.setProperty('--swatch',hex);input.removeAttribute('aria-invalid');}return;}
    if(!key)return;
    if(key==='title'||key==='subtitle'||key==='speakerDescription'){
      const start=input.selectionStart,end=input.selectionEnd,next=protectShortWords(input.value);
      if(next!==input.value){input.value=next;input.setSelectionRange(start,end);}
    }
    project[key]=input.type==='range'?Number(input.value):input.value;
    if(key==='entity')renderGrid(root.querySelector('#mk-icon-search').value);
    render();
  });
  listen(root,'click',async event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.hasAttribute('data-mirror')){const mirrored=!photoAdjustment(project,project.format).mirrored;project.photoAdjustments=updateAdjustment(project,'photo',project.format,{mirrored});button.setAttribute('aria-pressed',String(mirrored));render();}
    if(button.hasAttribute('data-adjust-reset')){const map=editorKind==='motif'?'motifAdjustments':'photoAdjustments';const next={...project[map]};delete next[project.format];project[map]=next;editorControls();render();}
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
    try{const result=await readPhoto(file,kind);images.delete(project[kind]);project[kind]=result.data;if(kind==='cutout'){cutoutImage=result.image;project.cutoutTransparent=result.alpha;const recording=portraitImage&&project.photoAdjustments.recording;project.photoAdjustments=recording?{recording}:{};}else {portraitImage=result.image;const next={...project.photoAdjustments};delete next.recording;project.photoAdjustments=next;}notify('Фото загружено. Настройте его на предпросмотре.');if(!signal.aborted)openEditor(kind);}
    catch(error){notify(error.message);}finally{assetPending=false;event.target.value='';if(!signal.aborted)render();}
  });
  async function exportCards(format) {
    if(assetPending||exporting)return;exporting=true;disableExports();
    const p={...project},resources={cutout:cutoutImage,portrait:portraitImage},archive=format==='all';
    try {
      const files=[];
      for(const item of archive?allFormats:[format]) {
        const canvas=document.createElement('canvas'),result=await drawOutput(canvas,p,item,resources);
        if(result.errors.length)throw new Error(result.errors[0]);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('Не удалось подготовить PNG.');
        files.push({name:cardFileName(item,p.title),blob});
      }
      if(archive){const entries=await Promise.all(files.map(async f=>({name:f.name,bytes:new Uint8Array(await f.blob.arrayBuffer())})));save(new Blob([zipFiles(entries)],{type:'application/zip'}),cardFileName(format,p.title));}
      else save(files[0].blob,cardFileName(format,p.title));
      notify(archive?'Комплект из девяти PNG подготовлен.':formatNames[format]+' — PNG подготовлен.');
    }catch(error){notify(error.message);}finally{exporting=false;if(!signal.aborted)render();}
  }
  listen(currentExport,'click',()=>exportCards(project.format));
  listen(setExport,'click',()=>exportCards('all'));
  renderGrid();render();
}
