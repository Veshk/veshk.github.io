import {palette,icons,logos,articles} from './data.mjs';
import {escapeHtml as esc,iconSvg,matches,routeFromHash,wrapLines} from './model.mjs';

const main=document.querySelector('main'),dialog=document.querySelector('#dialog');
let route=routeFromHash(location.hash),iconColor='#226D8D',toastTimer;
const workshop={title:'Как превращать идеи в проекты',label:'Открытый мастер-класс',date:'2026-12-16',theme:'light'};
const labels={all:'Все материалы',icons:'Иконки',colors:'Цвета',logos:'Логотипы',fonts:'Шрифты'};
const searchGlyph='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>';
const downloadGlyph='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>';

function notify(message) {
  clearTimeout(toastTimer);const toast=document.querySelector('#toast');
  toast.textContent=message;toast.hidden=false;
  toastTimer=setTimeout(()=>toast.hidden=true,3200);
}
async function copy(value,{svg=false}={}) {
  try {
    if(svg&&navigator.clipboard?.write&&window.ClipboardItem) {
      await navigator.clipboard.write([new ClipboardItem({
        'text/plain':new Blob([value],{type:'text/plain'}),
        'text/html':new Blob([`<html><body>${value}</body></html>`],{type:'text/html'}),
      })]);return true;
    }
  } catch { /* Try plain text on browsers without HTML clipboard support. */ }
  try {await navigator.clipboard.writeText(value);return true;} catch {return false;}
}
function download(blob,name) {
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function showDialog(html) {document.querySelector('#dialog-content').innerHTML=html;dialog.showModal();}
function about() {
  showDialog(`<p class="eyebrow">О ПРОСТРАНСТВЕ</p><h2 id="dialog-title">Первый драфт платформы</h2><p>Здесь можно попробовать основные действия: найти материал, скопировать цвет, перекрасить иконку и создать обложку.</p><div class="info-block"><strong>Сейчас это демонстрация</strong><p>Подборка иконок и примеры показывают возможности будущей библиотеки. Они не заменяют утверждённые материалы компании.</p></div><p>В драфте нет личных данных, рабочих документов и подключения к внутренним источникам. Всё, что вы вводите в мастерской, остаётся в текущем окне браузера.</p><p class="muted">В разделе шрифтов показаны рекомендации. Qanelas используется, если установлен на устройстве; иначе заголовки отображаются временным шрифтом Inter.</p><button class="primary" data-close>Продолжить работу</button>`);
}
function colorTiles(items=palette) {
  return `<div class="palette-grid">${items.map(c=>`<button class="color-tile" type="button" data-copy-color="${c.hex}" aria-label="Скопировать HEX ${c.hex}, ${c.name}"><span class="color-sample" style="--swatch:${c.hex}"><span class="copy-mark" aria-hidden="true">Копировать</span></span><span class="color-info"><strong>${c.name}</strong><span>${c.hex}</span></span></button>`).join('')}</div>`;
}
function colorPicker() {
  return `<div class="color-picker" role="group" aria-label="Цвет иконок"><span>Цвет иконок</span><div class="swatches">${palette.filter(c=>c.id!=='paper').map(c=>`<button type="button" class="swatch" style="--swatch:${c.hex}" data-select-color="${c.hex}" aria-label="Выбрать ${c.name}" aria-pressed="${iconColor===c.hex}"></button>`).join('')}</div><output class="selected-color">${iconColor}</output></div>`;
}
function iconTiles(items) {
  return `<div class="icon-grid">${items.map(icon=>`<article class="icon-tile"><button type="button" class="icon-copy" data-copy-icon="${icon.id}" aria-label="Скопировать SVG: ${icon.name}"><span class="icon-art" data-icon="${icon.id}" aria-hidden="true">${iconSvg(icon,iconColor,56)}</span><span>${icon.name}</span><small>Скопировать SVG</small></button><button type="button" class="icon-save" data-save-icon="${icon.id}" aria-label="Скачать ${icon.name} в SVG или PNG">${downloadGlyph}</button></article>`).join('')}</div>`;
}
function logoTiles(items=logos) {
  return `<div class="logo-grid">${items.map(logo=>`<article class="logo-tile"><a class="logo-stage" href="${logo.file}" download="ВЭШ-${logo.id}.png" aria-label="Скачать ${logo.name} в PNG"><img src="${logo.file}" alt="${logo.name}" loading="lazy"></a><div class="logo-caption"><div><h3>${logo.name}</h3><p>${logo.usage}</p></div><a class="text-action" href="${logo.file}" download="ВЭШ-${logo.id}.png">Скачать PNG</a></div></article>`).join('')}</div>`;
}
function fontTiles(query='') {
  const fonts=[{name:'Qanelas',role:'Выразительные заголовки',className:'qanelas',example:'Идеи обретают форму',body:'Bold, ExtraBold и Heavy. Для заголовков и коротких смысловых акцентов.'},{name:'Lato',role:'Основной текст',className:'lato',example:'Хороший дизайн помогает понять главное.',body:'Regular для основного текста, Bold для выделений. Для документов, презентаций и интерфейсов.'}].filter(f=>matches(f,query));
  return fonts.length?`<div class="font-grid">${fonts.map(f=>`<article class="font-tile"><div class="font-top"><h3>${f.name}</h3><span>${f.role}</span></div><p class="font-example ${f.className}">${f.example}</p><p>${f.body}</p><button type="button" class="text-action" data-copy-text="${f.name}">Скопировать название</button></article>`).join('')}</div><p class="section-note">Файлы для установки пока не добавлены. Если гарнитура уже установлена, выберите её по названию в своём редакторе.</p>`:'';
}
function homePage() {
  return `<section class="home-intro"><div><p class="eyebrow">ВИЗУАЛЬНЫЙ ЯЗЫК ВЭШ</p><h1>Всё для работы<br>в стиле ВЭШ</h1><p class="lead">Находите, используйте и создавайте<br class="desktop-only"> фирменные материалы.</p></div><form class="hero-search" data-search-form><label for="home-search">С чего начнём?</label><div class="search-field">${searchGlyph}<input id="home-search" name="search" type="search" placeholder="Иконка, цвет, логотип…" autocomplete="off"><kbd>Ctrl K</kbd></div><p>Например: «обучение», «календарь» или «синий»</p></form></section>
  <section class="spaces-grid" aria-label="Пространства платформы">
    <a href="#library" class="space-card space-library"><div class="space-copy"><span class="space-action">Найти и использовать</span><h2>Библиотека</h2><p>Визуальная основа<br> для каждой задачи</p></div><div class="library-illustration" aria-hidden="true"><span></span><span></span><span></span><span></span></div></a>
    <a href="#workshop" class="space-card space-workshop"><div class="space-copy"><span class="space-action">Создать своё</span><h2>Мастерская</h2><p>Ваше содержание.<br> Готовый дизайн.</p></div><div class="workshop-illustration" aria-hidden="true"><span>МАСТЕР-КЛАСС</span><strong>От идеи<br>к результату</strong><i></i></div></a>
    <a href="#knowledge" class="space-card space-knowledge"><div class="space-copy"><span class="space-action">Понять и вдохновиться</span><h2>База знаний</h2><p>Смысл, характер<br> и язык бренда</p></div><img class="knowledge-illustration" src="assets/motif.svg" alt="" aria-hidden="true"></a>
  </section>
  <section class="working-section"><div class="section-heading"><div><h2>Палитра под рукой</h2><p>Нажмите на цвет, чтобы скопировать его код.</p></div><a href="#library/colors" class="text-action">О применении цветов</a></div>${colorTiles()}</section>
  <section class="working-section icons-section"><div class="section-heading"><div><h2>Иконка в нужном цвете</h2><p>Выберите цвет и нажмите на иконку — SVG скопируется.</p></div><a href="#library/icons" class="text-action">Все иконки</a></div>${colorPicker()}${iconTiles(icons.slice(0,6))}<p class="section-note">Демонстрационная подборка. Для Word и PowerPoint также доступно скачивание PNG.</p></section>
  <section class="bottom-callout"><span class="callout-mark" aria-hidden="true">ВЭШ</span><div><h2>Один визуальный язык.<br>Много возможностей.</h2><p>Короткие объяснения и примеры помогут использовать материалы уверенно.</p></div><a class="secondary" href="#knowledge">Изучить принципы</a></section>`;
}
function libraryPage() {
  return `<section class="page-intro"><p class="eyebrow">НАЙТИ И ИСПОЛЬЗОВАТЬ</p><h1>Библиотека</h1><p class="lead">Визуальные материалы для повседневной работы.</p></section><div class="library-toolbar"><div class="filter-tabs" role="group" aria-label="Тип материала">${Object.entries(labels).map(([key,label])=>`<a href="#library${key==='all'?'':'/'+key}${route.query?'?q='+encodeURIComponent(route.query):''}" data-filter="${key}" ${route.type===key?'aria-current="page"':''}>${label}</a>`).join('')}</div><div class="search-field library-search">${searchGlyph}<input id="library-search" type="search" aria-label="Поиск по библиотеке" placeholder="Найти материал" value="${esc(route.query)}" autocomplete="off"></div></div><div id="library-results"></div>`;
}
function renderLibraryResults() {
  const target=document.querySelector('#library-results');if(!target)return;
  const q=route.query,selected=route.type,blocks=[];
  if(selected==='all'||selected==='colors') {
    const items=palette.filter(p=>matches(p,q));
    if(items.length) blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Цвета</h2><p>Нажатие на образец копирует HEX.</p></div><span class="meta">${items.length} цветов</span></div>${colorTiles(items)}${selected==='colors'?`<div class="color-guides">${items.map(c=>`<article><span class="small-dot" style="--swatch:${c.hex}"></span><div><h3>${c.name}</h3><p>${c.usage}</p></div></article>`).join('')}</div><p class="section-note">Палитра драфта собрана по открытым исходникам фирменного стиля. Цвета логотипа сохраняются в оригинале.</p>`:''}</section>`);
  }
  if(selected==='all'||selected==='icons') {
    const items=icons.filter(icon=>matches(icon,q));
    if(items.length) blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Иконки</h2><p>Выберите цвет. Нажмите на иконку, чтобы скопировать SVG.</p></div><span class="meta">${items.length} в подборке</span></div>${colorPicker()}${iconTiles(items)}<p class="section-note">SVG подходит для редактирования в совместимых приложениях. Для документа или презентации можно скачать PNG через значок загрузки.</p></section>`);
  }
  if(selected==='all'||selected==='logos') {
    const items=logos.filter(logo=>matches(logo,q));
    if(items.length)blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Логотипы</h2><p>Сохраняйте исходные цвета и пропорции.</p></div><span class="meta">Открытые брендовые материалы</span></div>${logoTiles(items)}</section>`);
  }
  if(selected==='all'||selected==='fonts') {
    const html=fontTiles(q);if(html)blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Шрифты</h2><p>Гарнитуры и их роль в композиции.</p></div><span class="meta">Описание гарнитур</span></div>${html}</section>`);
  }
  target.innerHTML=blocks.length?blocks.join(''):`<section class="empty-state"><span aria-hidden="true">${searchGlyph}</span><h2>Пока ничего не найдено</h2><p>Попробуйте другое слово или выберите все материалы.</p><button class="secondary" data-reset-search>Сбросить поиск</button></section>`;
}
function knowledgePage() {
  return `<section class="page-intro"><p class="eyebrow">ПОНЯТЬ И ВДОХНОВИТЬСЯ</p><h1>База знаний</h1><p class="lead">Визуальный язык становится понятнее на примерах.</p></section><div class="knowledge-grid">${articles.map(a=>`<button class="article-card" data-article="${a.id}" type="button"><span class="article-cover ${a.className}" aria-hidden="true">${a.id==='color'?'<i></i><i></i><i></i>':a.id==='logo'?'<img src="assets/logo.svg" alt="">':'<strong>Аа</strong><small>Смысл начинается<br>с ясности.</small>'}</span><span class="article-label">${a.label}</span><h2>${a.name}</h2><p>${a.description}</p><span class="text-action">Посмотреть примеры</span></button>`).join('')}</div><div class="knowledge-next"><div><h2>История бренда и концепции продуктов</h2><p>Этот раздел будет развиваться: характер ВЭШ, образы, ассоциации и визуальные решения образовательных продуктов.</p></div><span class="quiet-label">Наполнение впереди</span></div><p class="section-note">В драфте показан пример подачи материалов. Позиционирование и архетип компании здесь пока не описаны.</p>`;
}
function article(id) {
  const content={
    color:`<p>Цвет помогает заметить главное. Начните со светлого фона и тёмного текста, а затем добавьте один смысловой акцент.</p><div class="visual-example color-example"><span>МАСТЕР-КЛАСС</span><h3>Главное должно<br>быть заметно.</h3><i></i></div><h3>Как применить</h3><p>Используйте тёмную основу для заголовка, синий — для связей и графики, бордовый — для небольшого акцента. Светлые оттенки оставляйте подложкам, а не мелкому тексту.</p><a class="secondary" href="#library/colors" data-close>Открыть палитру</a>`,
    logo:`<p>Знак уже содержит собственные пропорции и цвета. Используйте оригинальный файл и оставляйте вокруг него свободное пространство.</p><div class="visual-example logo-example"><img src="assets/logo.svg" alt="Оригинальный логотип ВЭШ со свободным полем"></div><h3>Как применить</h3><p>Не растягивайте знак по одной оси и не перекрашивайте отдельные части. На тёмном фоне размещайте цветной оригинал на белой подложке.</p><a class="secondary" href="#library/logos" data-close>Выбрать логотип</a>`,
    type:`<p>Читатель сначала замечает заголовок, затем пояснение и детали. Разница в размере и свободное пространство помогают ориентироваться.</p><div class="visual-example type-example"><small>ЗАГОЛОВОК И ТЕКСТ</small><h3>Место для<br>главной мысли.</h3><p>Короткое пояснение раскрывает смысл.<br>Воздух между блоками даёт паузу.</p></div><h3>Как применить</h3><p>Qanelas — для выразительного заголовка, Lato — для спокойного основного текста. Ограничьте число размеров и выделений внутри одной композиции.</p><a class="secondary" href="#library/fonts" data-close>Посмотреть гарнитуры</a>`,
  };
  const a=articles.find(x=>x.id===id);if(!a)return;
  showDialog(`<p class="eyebrow">ПРИМЕР ПОДАЧИ ЗНАНИЙ</p><h2 id="dialog-title">${a.name}</h2>${content[id]}`);
}
function workshopPage() {
  return `<section class="page-intro"><p class="eyebrow">СОЗДАТЬ СВОЁ</p><h1>Мастерская</h1><p class="lead">Ваше содержание в готовом дизайне.</p></section><div class="workshop-heading"><div><h2>Обложка мастер-класса</h2><p>Демонстрационный шаблон · 1600 × 900 px</p></div><span class="quiet-label">Пробный инструмент</span></div><div class="workshop-layout"><form id="card-form" class="card-form"><label for="card-title">Название мастер-класса</label><textarea id="card-title" maxlength="90" rows="3" required>${esc(workshop.title)}</textarea><label for="card-label">Надпись над заголовком</label><input id="card-label" maxlength="40" value="${esc(workshop.label)}"><label for="card-date">Дата</label><input id="card-date" type="date" value="${workshop.date}"><fieldset><legend>Оформление</legend><div class="theme-options">${[{id:'light',name:'Светлое',color:'#F2F7FB'},{id:'dark',name:'Тёмное',color:'#0E394B'},{id:'burgundy',name:'Бордовое',color:'#8D1638'}].map(t=>`<label><input type="radio" name="theme" value="${t.id}" ${workshop.theme===t.id?'checked':''}><span><i style="--swatch:${t.color}"></i>${t.name}</span></label>`).join('')}</div></fieldset><p id="card-error" class="field-error" role="status" hidden></p><button class="primary" id="export-card" type="submit">Скачать PNG</button><p class="form-note">Текст обрабатывается только в браузере. Изменения не отправляются на сервер.</p></form><div class="preview-column"><div class="card-preview"><canvas id="card-canvas" width="1600" height="900" role="img" aria-label="Предпросмотр обложки мастер-класса"></canvas></div><div class="preview-note"><span>Предпросмотр</span><span>Готово для презентации или анонса</span></div><div class="tool-note"><strong>Шаблон держит композицию</strong><p>Меняйте текст и оформление — отступы, пропорции и визуальная иерархия уже заданы.</p></div></div></div>`;
}
const imageCache=new Map();
function loadImage(url) {if(!imageCache.has(url))imageCache.set(url,new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=url;}));return imageCache.get(url);}
let renderVersion=0;
async function drawCard() {
  const canvas=document.querySelector('#card-canvas');if(!canvas)return false;
  const version=++renderVersion;
  await document.fonts.ready;
  const logo=await loadImage('assets/logo-full.png');if(version!==renderVersion||!canvas.isConnected)return false;
  const ctx=canvas.getContext('2d'),dark=workshop.theme!=='light';
  const bg=workshop.theme==='dark'?'#0E394B':workshop.theme==='burgundy'?'#8D1638':'#F2F7FB';
  const ink=dark?'#FFFFFF':'#0E394B';
  ctx.fillStyle=bg;ctx.fillRect(0,0,1600,900);
  ctx.fillStyle=dark?'#FFFFFF10':'#6BA6C023';ctx.beginPath();ctx.arc(1570,470,380,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=dark?'#FFFFFF16':'#226D8D12';ctx.beginPath();ctx.arc(1520,490,220,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#FFFFFF';ctx.fillRect(65,47,270,130);ctx.drawImage(logo,86,66,225,94);
  ctx.fillStyle=dark?'#FFFFFFCC':'#226D8D';ctx.font='400 28px Lato, Arial';ctx.fillText(workshop.label,80,250);
  ctx.font='700 88px Qanelas, DesignInter, Arial';ctx.fillStyle=ink;
  const lines=wrapLines(workshop.title,text=>ctx.measureText(text).width,1170,4);
  const error=document.querySelector('#card-error'),button=document.querySelector('#export-card');
  if(!lines) {
    error.textContent=workshop.title.trim()?'Название не помещается. Сократите его или разбейте длинное слово.':'Добавьте название мастер-класса.';error.hidden=false;button.disabled=true;
    ctx.globalAlpha=.5;ctx.fillText('Название мастер-класса',80,390);ctx.globalAlpha=1;
  } else {
    error.hidden=true;button.disabled=false;
    lines.forEach((line,i)=>ctx.fillText(line,80,365+i*105));
  }
  if(workshop.date) {
    const date=new Date(workshop.date+'T12:00:00');
    if(!Number.isNaN(date.getTime())) {ctx.font='400 32px Lato, Arial';ctx.fillStyle=ink;ctx.fillText(new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',year:'numeric'}).format(date),80,805);}
  }
  ctx.fillStyle=dark?'#FFFFFFCC':'#5F7286';ctx.font='400 23px Lato, Arial';ctx.fillText('ДЕМОНСТРАЦИОННАЯ ОБЛОЖКА',80,853);
  return Boolean(lines);
}
async function saveIcon(id,format) {
  const icon=icons.find(i=>i.id===id);if(!icon)return;
  const svg=iconSvg(icon,iconColor,512);
  if(format==='svg')download(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),`ВЭШ-${icon.id}.svg`);
  else {
    const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    try {
      const img=await loadImage(url),canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;canvas.getContext('2d').drawImage(img,0,0);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('PNG');download(blob,`ВЭШ-${icon.id}.png`);
    } catch {notify('Не удалось подготовить PNG. Попробуйте скачать SVG.');return;} finally {URL.revokeObjectURL(url);imageCache.delete(url);}
  }
  notify(`Файл ${format.toUpperCase()} подготовлен`);
}
function iconDialog(id,{copyFailed=false}={}) {
  const icon=icons.find(i=>i.id===id);if(!icon)return;
  showDialog(`<p class="eyebrow">ДЕМОНСТРАЦИОННАЯ ИКОНКА</p><h2 id="dialog-title">${icon.name}</h2><div class="large-icon">${iconSvg(icon,iconColor,96)}</div><p>${copyFailed?'Браузер не разрешил копирование. Можно скачать SVG или скопировать код вручную.':'SVG — для редактирования. PNG с прозрачным фоном — для документов и презентаций.'}</p><div class="dialog-actions"><button class="primary" data-download-icon="${id}" data-format="svg">Скачать SVG</button><button class="secondary" data-download-icon="${id}" data-format="png">Скачать PNG</button></div>${copyFailed?`<label class="code-label" for="manual-svg">Код SVG</label><textarea class="manual-code" id="manual-svg" readonly>${esc(iconSvg(icon,iconColor,64))}</textarea>`:''}`);
}
function selectColor(color) {
  iconColor=color;
  document.querySelectorAll('[data-select-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.selectColor===color)));
  document.querySelectorAll('.selected-color').forEach(el=>el.textContent=color);
  document.querySelectorAll('[data-icon]').forEach(el=>{const icon=icons.find(i=>i.id===el.dataset.icon);el.innerHTML=iconSvg(icon,color,56);});
}
function render({focus=false}={}) {
  route=routeFromHash(location.hash);
  document.querySelectorAll('[data-nav]').forEach(a=>{if(a.dataset.nav===route.page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  main.innerHTML=({home:homePage,library:libraryPage,workshop:workshopPage,knowledge:knowledgePage}[route.page])();
  document.title=`${({home:'Дизайн-пространство',library:'Библиотека',workshop:'Мастерская',knowledge:'База знаний'})[route.page]} — ВЭШ`;
  if(route.page==='library')renderLibraryResults();
  if(route.page==='workshop')drawCard().catch(()=>notify('Не удалось загрузить предпросмотр. Обновите страницу.'));
  if(focus){main.focus({preventScroll:true});window.scrollTo(0,0);}
}
document.addEventListener('click',async event=>{
  const target=event.target.closest('button,a');if(!target)return;
  if(target.classList.contains('skip')){event.preventDefault();main.focus();return;}
  if(target.matches('[data-close]'))dialog.close();
  if(target.id==='about-button'||target.id==='footer-about')about();
  if(target.dataset.copyColor) {
    if(await copy(target.dataset.copyColor))notify(`Скопировано ${target.dataset.copyColor}`);
    else showDialog(`<h2 id="dialog-title">Код цвета</h2><p>Выделите и скопируйте код:</p><input class="manual-code" readonly value="${target.dataset.copyColor}" aria-label="HEX-код">`);
  }
  if(target.dataset.selectColor)selectColor(target.dataset.selectColor);
  if(target.dataset.copyIcon) {
    const icon=icons.find(i=>i.id===target.dataset.copyIcon);
    if(await copy(iconSvg(icon,iconColor,64),{svg:true}))notify(`SVG «${icon.name}» скопирован`);
    else iconDialog(icon.id,{copyFailed:true});
  }
  if(target.dataset.saveIcon)iconDialog(target.dataset.saveIcon);
  if(target.dataset.downloadIcon)await saveIcon(target.dataset.downloadIcon,target.dataset.format);
  if(target.dataset.copyText)notify(await copy(target.dataset.copyText)?`Скопировано ${target.dataset.copyText}`:'Копирование недоступно в этом браузере');
  if(target.dataset.article)article(target.dataset.article);
  if(target.matches('[data-reset-search]')){location.hash='#library';if(route.type==='all'&&!route.query){route.query='';document.querySelector('#library-search').value='';renderLibraryResults();}}
});
document.querySelector('.close-button').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
document.addEventListener('input',event=>{
  if(event.target.id==='library-search') {
    route.query=event.target.value;
    const base='#library'+(route.type==='all'?'':'/'+route.type);
    history.replaceState(null,'',base+(route.query?'?q='+encodeURIComponent(route.query):''));
    document.querySelectorAll('[data-filter]').forEach(a=>{const type=a.dataset.filter;a.href='#library'+(type==='all'?'':'/'+type)+(route.query?'?q='+encodeURIComponent(route.query):'');});
    renderLibraryResults();
  }
  if(event.target.closest('#card-form')) {
    workshop.title=document.querySelector('#card-title').value;workshop.label=document.querySelector('#card-label').value;workshop.date=document.querySelector('#card-date').value;workshop.theme=document.querySelector('[name="theme"]:checked').value;
    document.querySelector('#export-card').disabled=true;
    drawCard().catch(()=>notify('Не удалось обновить обложку.'));
  }
});
document.addEventListener('submit',async event=>{
  if(event.target.matches('[data-search-form]')){event.preventDefault();const q=document.querySelector('#home-search').value.trim();location.hash='#library'+(q?'?q='+encodeURIComponent(q):'');}
  if(event.target.id==='card-form') {
    event.preventDefault();if(!await drawCard())return;
    const canvas=document.querySelector('#card-canvas');
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(blob){download(blob,'ВЭШ-обложка-мастер-класса.png');notify('Обложка PNG подготовлена');}else notify('Не удалось подготовить PNG. Попробуйте ещё раз.');
  }
});
document.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k') {
    event.preventDefault();if(dialog.open)dialog.close();
    if(route.page==='home')document.querySelector('#home-search').focus();
    else {if(route.page!=='library'){location.hash='#library';}requestAnimationFrame(()=>document.querySelector('#library-search')?.focus());}
  }
});
window.addEventListener('hashchange',()=>render({focus:true}));
render();
