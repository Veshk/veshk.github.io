import {fonts,fontSample,groupedPalette,colorGroup,filterIcons,iconPacks,iconThemes,logoVariant} from './library-model.mjs?v=20261207';
import {palette,icons,logos,articles} from './data.mjs?v=20261207';
import {escapeHtml as esc,iconSvg,matches,routeFromHash} from './model.mjs?v=20261207';
import {aboutPage,technicalPage} from './guide.mjs?v=20261207';
import {resolveIconSvg} from './icon-assets.mjs?v=20261207';
import {workshopPage,masterclassPage,mountWorkshop,unmountWorkshop} from './workshop.mjs?v=20261207';

const main=document.querySelector('main'),dialog=document.querySelector('#dialog');
let route=routeFromHash(location.hash),iconColor='#226D8D',toastTimer;
let iconPackFilter='',iconTopicFilter='';
const libraryIcons=icons.filter(i=>!i.workshopOnly);
const logoChoices=new Map();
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
function colorTiles(items=palette) {
  return `<div class="palette-grid">${items.map(c=>`<button class="color-tile" type="button" data-copy-color="${c.hex}" aria-label="Скопировать HEX ${c.hex}, ${c.name}"><span class="color-sample" style="--swatch:${c.hex}"><span class="copy-mark" aria-hidden="true">Копировать</span></span><span class="color-info"><strong>${c.name}</strong><span>${c.hex}</span>${c.usage?`<small>${esc(c.usage)}</small>`:''}</span></button>`).join('')}</div>`;
}
function colorPicker() {
  return `<div class="color-picker" role="group" aria-label="Цвет иконок"><span>Цвет иконок</span><div class="swatches">${palette.filter(c=>c.recolor!==false).map(c=>`<button type="button" class="swatch" style="--swatch:${c.hex}" data-select-color="${c.hex}" aria-label="Выбрать ${c.name}" aria-pressed="${iconColor===c.hex}"></button>`).join('')}</div><output class="selected-color">${iconColor}</output></div>`;
}
function iconTiles(items) {
  return `<div class="icon-grid">${items.map(icon=>`<article class="icon-tile"><button type="button" class="icon-copy" data-copy-icon="${icon.id}" aria-label="Скопировать SVG: ${icon.name}"><span class="icon-art" data-icon="${icon.id}" aria-hidden="true">${icon.body?iconSvg(icon,iconColor,56):'<span class="icon-loading">SVG</span>'}</span><span>${icon.name}</span><small>Скопировать SVG</small></button><button type="button" class="icon-save" data-save-icon="${icon.id}" aria-label="Скачать ${icon.name} в SVG или PNG">${downloadGlyph}</button></article>`).join('')}</div>`;
}
function logoTiles(items=logos) {
  return '<div class="logo-grid">'+items.map(logo=>{
    const choice=logoChoices.get(logo.id)||{color:'color',signature:'signed'},file=logoVariant(logo,choice);
    const title=logo.name+' · '+(choice.color==='white'?'белый':'цветной')+' · '+(choice.signature==='signed'?'с подписью':'без подписи');
    const options=(field,values,label)=>'<div class="logo-options" role="group" aria-label="'+label+' · '+logo.name+'">'+values.map(([value,name])=>'<button type="button" data-logo="'+logo.id+'" data-logo-field="'+field+'" data-logo-value="'+value+'" aria-pressed="'+(choice[field]===value)+'">'+name+'</button>').join('')+'</div>';
    return '<article class="logo-tile"><div class="logo-controls"><h3>'+logo.name+'</h3>'+options('color',[['color','Цветное'],['white','Белое']],'Цвет')+options('signature',[['signed','С подписью'],['plain','Без подписи']],'Подпись')+'</div><a class="logo-stage '+(choice.color==='white'?'logo-stage-dark':'')+'" href="'+file+'" download="ВЭШ-'+logo.id+'-'+choice.color+'-'+choice.signature+'.svg" aria-label="Скачать '+title+' в SVG"><img src="'+file+'" alt="'+title+'" loading="lazy"></a><div class="logo-caption"><p>'+logo.usage+'</p><a class="text-action" href="'+file+'" download="ВЭШ-'+logo.id+'-'+choice.color+'-'+choice.signature+'.svg">Скачать SVG</a></div></article>';
  }).join('')+'</div>';
}
function fontTiles(query='') {
  const items=fonts.filter(f=>matches({...f,description:f.body},query));
  return items.length?'<div class="font-grid">'+items.map(f=>'<article class="font-tile"><div class="font-top"><h3>'+esc(f.name)+'</h3><span>'+esc(f.role)+'</span></div><p class="font-example '+f.className+'">'+fontSample+'</p><p>'+esc(f.body)+'</p><div class="font-actions">'+(f.download?'<a class="secondary" href="'+f.download+'" target="_blank" rel="noopener noreferrer">Скачать · Google Fonts</a>':'<button class="secondary" type="button" disabled>Скачать шрифт</button>')+'<button type="button" class="text-action" data-copy-text="'+esc(f.name)+'">Скопировать название</button></div>'+(!f.download?'<p class="font-availability">Файл пока не добавлен.'+(f.example?' Лицензионная гарнитура появится во внутренней версии.':'')+'</p>':'')+'</article>').join('')+'</div>':'';
}
function paletteGroups(items){return groupedPalette(items).map(g=>'<section class="palette-group"><div class="palette-group-heading"><h3>'+esc(g.name)+'</h3><p>'+esc(g.description)+'</p><span>'+g.items.length+'</span></div>'+colorTiles(g.items)+'</section>').join('');}
function iconFilters(){return '<div class="icon-catalog-filters"><label>Пак<select id="icon-pack" aria-label="Пак"><option value="">Все паки</option>'+iconPacks(libraryIcons).map(p=>'<option value="'+esc(p)+'" '+(iconPackFilter===p?'selected':'')+'>'+esc(p)+'</option>').join('')+'</select></label><label>Тематика<select id="icon-topic" aria-label="Тематика"><option value="">Все тематики</option>'+iconThemes(libraryIcons,iconPackFilter).map(t=>'<option value="'+esc(t)+'" '+(iconTopicFilter===t?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label><button type="button" class="text-action" data-reset-icon-filters>Сбросить фильтры</button></div>';}
function homePage() {
  return `<section class="home-intro"><div><p class="eyebrow">ВИЗУАЛЬНЫЙ ЯЗЫК ВЭШ</p><h1>Дизайн-пространство<br>ВЭШ</h1><p class="lead">Находите, используйте и создавайте<br class="desktop-only"> фирменные материалы.</p></div><form class="hero-search" data-search-form><label for="home-search">С чего начнём?</label><div class="search-field">${searchGlyph}<input id="home-search" name="search" type="search" placeholder="Иконка, цвет, логотип…" autocomplete="off"><kbd>Ctrl K</kbd></div><p>Например: «обучение», «календарь» или «синий»</p></form></section>
  <section class="spaces-grid" aria-label="Пространства платформы">
    <a href="#library" class="space-card"><div class="space-copy"><span class="space-action">Найти и использовать</span><h2>Библиотека</h2><p>Иконки, цвета, логотипы<br> и шрифты для вашей работы.</p></div></a>
    <a href="#workshop" class="space-card"><div class="space-copy"><span class="space-action">Создать своё</span><h2>Мастерская</h2><p>Ваше содержание<br> в готовом дизайне.</p></div></a>
    <a href="#knowledge" class="space-card"><div class="space-copy"><span class="space-action">Понять и вдохновиться</span><h2>База знаний</h2><p>Характер бренда<br> и принципы его визуального языка.</p></div></a>
  </section>
  <section class="quick-tools" aria-labelledby="quick-tools-title"><div class="quick-tools-intro"><h2 id="quick-tools-title">Быстрые инструменты</h2><p>Самое нужное — прямо здесь.<br> Без перехода в библиотеку.</p></div>
  <section class="working-section"><div class="section-heading"><div><h3>Палитра под рукой</h3><p>Нажмите на цвет, чтобы скопировать его код.</p></div><a href="#library/colors" class="text-action">О применении цветов</a></div>${colorTiles()}</section>
  <section class="working-section icons-section"><div class="section-heading"><div><h3>Иконка в нужном цвете</h3><p>Выберите цвет и нажмите на иконку — SVG скопируется.</p></div><a href="#library/icons" class="text-action">Все иконки</a></div>${colorPicker()}${iconTiles(libraryIcons.slice(0,6))}<p class="section-note">Фирменные иконки ВЭШ. Для Word и PowerPoint также доступно скачивание PNG.</p></section></section>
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
    if(items.length) blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Цвета</h2><p>Нажатие на образец копирует HEX.</p></div><span class="meta">${items.length} цветов</span></div>${paletteGroups(items)}<p class="section-note">Показаны опубликованные цвета. Для копирования нажмите на образец; применение указано в карточке, если оно заполнено.</p></section>`);
  }
  if(selected==='all'||selected==='icons') {
    const items=filterIcons(libraryIcons,{query:q,pack:iconPackFilter,topic:iconTopicFilter});
    if(items.length||selected==='icons') blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Иконки</h2><p>Выберите цвет. Нажмите на иконку, чтобы скопировать SVG.</p></div><span class="meta">${items.length} в подборке</span></div>${iconFilters()}<p class="section-note catalog-note">Фирменные ВЭШ — оригинальная коллекция. «Бизнес · пример» показывает, как будут работать новые паки и тематики.</p>${colorPicker()}${items.length?iconTiles(items):'<p class="section-note">Нет иконок с такими параметрами. Измените поиск или сбросьте фильтры.</p>'}<p class="section-note">SVG подходит для редактирования в совместимых приложениях. Для документа или презентации можно скачать PNG через значок загрузки.</p></section>`);
  }
  if(selected==='all'||selected==='logos') {
    const items=logos.filter(logo=>matches(logo,q));
    if(items.length)blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Логотипы</h2><p>Сохраняйте исходные цвета и пропорции.</p></div><span class="meta">Открытые брендовые материалы</span></div>${logoTiles(items)}</section>`);
  }
  if(selected==='all'||selected==='fonts') {
    const html=fontTiles(q);if(html)blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Шрифты</h2><p>Гарнитуры и их роль в композиции.</p></div><span class="meta">Описание гарнитур</span></div>${html}</section>`);
  }
  target.innerHTML=blocks.length?blocks.join(''):`<section class="empty-state"><span aria-hidden="true">${searchGlyph}</span><h2>Пока ничего не найдено</h2><p>Попробуйте другое слово или выберите все материалы.</p><button class="secondary" data-reset-search>Сбросить поиск</button></section>`;
  hydrateIconTiles();
}
function knowledgePage() {
  return `<section class="page-intro"><p class="eyebrow">ПОНЯТЬ И ВДОХНОВИТЬСЯ</p><h1>База знаний</h1><p class="lead">Визуальный язык становится понятнее на примерах.</p></section><div class="knowledge-grid">${articles.map(a=>`<button class="article-card" data-article="${a.id}" type="button"><span class="article-cover ${a.className}" aria-hidden="true">${a.id==='color'?'<i></i><i></i><i></i>':a.id==='logo'?'<img src="assets/logo.svg" alt="">':'<strong>Аа</strong><small>Смысл начинается<br>с ясности.</small>'}</span><span class="article-label">${a.label}</span><h2>${a.name}</h2><p>${a.description}</p><span class="text-action">Посмотреть примеры</span></button>`).join('')}</div><div class="knowledge-next"><div><h2>История бренда и концепции продуктов</h2><p>Этот раздел будет развиваться: характер ВЭШ, образы, ассоциации и визуальные решения образовательных продуктов.</p></div><span class="quiet-label">Наполнение впереди</span></div><p class="section-note">В драфте показан пример подачи материалов. Позиционирование и архетип компании здесь пока не описаны.</p>`;
}
function article(id) {
  const content={
    color:`<p>Цвет помогает заметить главное. Начните со светлого фона и тёмного текста, а затем добавьте один смысловой акцент.</p><div class="visual-example color-example"><span>МАСТЕР-КЛАСС</span><h3>Главное должно<br>быть заметно.</h3><i></i></div><h3>Как применить</h3><p>Используйте тёмную основу для заголовка, синий — для связей и графики, красный — для небольшого акцента. Светлые оттенки оставляйте подложкам, а не мелкому тексту.</p><a class="secondary" href="#library/colors" data-close>Открыть палитру</a>`,
    logo:`<p>Знак уже содержит собственные пропорции и цвета. Используйте оригинальный файл и оставляйте вокруг него свободное пространство.</p><div class="visual-example logo-example"><img src="assets/logo.svg" alt="Оригинальный логотип ВЭШ со свободным полем"></div><h3>Как применить</h3><p>Не растягивайте знак по одной оси и не перекрашивайте отдельные части. Для тёмного фона выберите белую версию логотипа.</p><a class="secondary" href="#library/logos" data-close>Выбрать логотип</a>`,
    type:`<p>Читатель сначала замечает заголовок, затем пояснение и детали. Разница в размере и свободное пространство помогают ориентироваться.</p><div class="visual-example type-example"><small>ЗАГОЛОВОК И ТЕКСТ</small><h3>Место для<br>главной мысли.</h3><p>Короткое пояснение раскрывает смысл.<br>Воздух между блоками даёт паузу.</p></div><h3>Как применить</h3><p>Qanelas — для выразительного заголовка, Lato — для спокойного основного текста. Ограничьте число размеров и выделений внутри одной композиции.</p><a class="secondary" href="#library/fonts" data-close>Посмотреть гарнитуры</a>`,
  };
  const a=articles.find(x=>x.id===id);if(!a)return;
  showDialog(`<p class="eyebrow">ПРИМЕР ПОДАЧИ ЗНАНИЙ</p><h2 id="dialog-title">${a.name}</h2>${content[id]}`);
}
const imageCache=new Map();
function loadImage(url) {if(!imageCache.has(url))imageCache.set(url,new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=url;}));return imageCache.get(url);}
async function saveIcon(id,format) {
  const icon=icons.find(i=>i.id===id);if(!icon)return;
  const svg=await resolveIconSvg(icon,iconColor,512);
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
async function iconDialog(id,{copyFailed=false}={}) {
  const icon=icons.find(i=>i.id===id);if(!icon)return;
  showDialog(`<p class="eyebrow">ИКОНКА · SVG / PNG</p><h2 id="dialog-title">${icon.name}</h2><div class="large-icon">${await resolveIconSvg(icon,iconColor,96)}</div><p>${copyFailed?'Браузер не разрешил копирование. Можно скачать SVG или скопировать код вручную.':'SVG — для редактирования. PNG с прозрачным фоном — для документов и презентаций.'}</p><div class="dialog-actions"><button class="primary" data-download-icon="${id}" data-format="svg">Скачать SVG</button><button class="secondary" data-download-icon="${id}" data-format="png">Скачать PNG</button></div>${copyFailed?`<label class="code-label" for="manual-svg">Код SVG</label><textarea class="manual-code" id="manual-svg" readonly>${esc(await resolveIconSvg(icon,iconColor,64))}</textarea>`:''}`);
}
async function hydrateIconTiles() {
  const color=iconColor;
  await Promise.all([...document.querySelectorAll('[data-icon]')].map(async el=>{
    const icon=icons.find(i=>i.id===el.dataset.icon);if(!icon?.file)return;
    try{const svg=await resolveIconSvg(icon,color,56);if(el.isConnected&&iconColor===color)el.innerHTML=svg;}catch{if(el.isConnected)el.textContent='SVG';}
  }));
}
function selectColor(color) {
  iconColor=color;
  document.querySelectorAll('[data-select-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.selectColor===color)));
  document.querySelectorAll('.selected-color').forEach(el=>el.textContent=color);
  document.querySelectorAll('[data-icon]').forEach(el=>{const icon=icons.find(i=>i.id===el.dataset.icon);if(icon.body)el.innerHTML=iconSvg(icon,color,56);});
  hydrateIconTiles();
}
function render({focus=false}={}) {
  unmountWorkshop();
  route=routeFromHash(location.hash);
  document.querySelectorAll('[data-nav]').forEach(a=>{if(a.dataset.nav===route.page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  main.innerHTML=({home:homePage,library:libraryPage,workshop:()=>route.tool==='masterclass'?masterclassPage():workshopPage(),knowledge:knowledgePage,about:aboutPage,technical:technicalPage}[route.page])();
  document.title=`${route.tool==='masterclass'?'Карточки для МК':({home:'Дизайн-пространство',library:'Библиотека',workshop:'Мастерская',knowledge:'База знаний',about:'О пространстве',technical:'Технический раздел'})[route.page]} — ВЭШ`;
  if(route.page==='library')renderLibraryResults();
  if(route.page==='workshop'&&route.tool==='masterclass')mountWorkshop(notify);
  hydrateIconTiles();
  if(focus){main.focus({preventScroll:true});window.scrollTo(0,0);}
  if(route.topic)document.getElementById(route.topic)?.scrollIntoView({block:'start'});
}
document.addEventListener('click',async event=>{
  const target=event.target.closest('button,a');if(!target)return;
  if(target.classList.contains('skip')){event.preventDefault();main.focus();return;}
  if(target.matches('[data-close]'))dialog.close();
  try {
  if(target.dataset.copyColor) {
    if(await copy(target.dataset.copyColor))notify(`Скопировано ${target.dataset.copyColor}`);
    else showDialog(`<h2 id="dialog-title">Код цвета</h2><p>Выделите и скопируйте код:</p><input class="manual-code" readonly value="${target.dataset.copyColor}" aria-label="HEX-код">`);
  }
  if(target.dataset.logo){
    const id=target.dataset.logo,field=target.dataset.logoField,value=target.dataset.logoValue;
    const logo=logos.find(l=>l.id===id);
    if(logo&&((field==='color'&&['color','white'].includes(value))||(field==='signature'&&['signed','plain'].includes(value)))){
      logoChoices.set(id,{...(logoChoices.get(id)||{color:'color',signature:'signed'}),[field]:value});renderLibraryResults();
      document.querySelector('[data-logo="'+id+'"][data-logo-field="'+field+'"][data-logo-value="'+value+'"]').focus({preventScroll:true});
    }
  }
  if(target.hasAttribute('data-reset-icon-filters')){iconPackFilter='';iconTopicFilter='';renderLibraryResults();}
  if(target.dataset.selectColor)selectColor(target.dataset.selectColor);
  if(target.dataset.copyIcon) {
    const icon=icons.find(i=>i.id===target.dataset.copyIcon);
    if(await copy(await resolveIconSvg(icon,iconColor,64),{svg:true}))notify(`SVG «${icon.name}» скопирован`);
    else await iconDialog(icon.id,{copyFailed:true});
  }
  if(target.dataset.saveIcon)await iconDialog(target.dataset.saveIcon);
  if(target.dataset.downloadIcon)await saveIcon(target.dataset.downloadIcon,target.dataset.format);
  if(target.dataset.copyText)notify(await copy(target.dataset.copyText)?`Скопировано ${target.dataset.copyText}`:'Копирование недоступно в этом браузере');
  if(target.dataset.article)article(target.dataset.article);
  if(target.matches('[data-reset-search]')){location.hash='#library';if(route.type==='all'&&!route.query){route.query='';document.querySelector('#library-search').value='';renderLibraryResults();}}
  } catch {notify('Не удалось загрузить материал. Попробуйте ещё раз.');}
});
document.querySelector('.close-button').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
document.addEventListener('change',event=>{if(event.target.id==='icon-pack'){iconPackFilter=event.target.value;iconTopicFilter='';renderLibraryResults();}if(event.target.id==='icon-topic'){iconTopicFilter=event.target.value;renderLibraryResults();}});
document.addEventListener('input',event=>{
  if(event.target.id==='library-search') {
    route.query=event.target.value;
    const base='#library'+(route.type==='all'?'':'/'+route.type);
    history.replaceState(null,'',base+(route.query?'?q='+encodeURIComponent(route.query):''));
    document.querySelectorAll('[data-filter]').forEach(a=>{const type=a.dataset.filter;a.href='#library'+(type==='all'?'':'/'+type)+(route.query?'?q='+encodeURIComponent(route.query):'');});
    renderLibraryResults();
  }

});
document.addEventListener('submit',async event=>{
  if(event.target.matches('[data-search-form]')){event.preventDefault();const q=document.querySelector('#home-search').value.trim();location.hash='#library'+(q?'?q='+encodeURIComponent(q):'');}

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
