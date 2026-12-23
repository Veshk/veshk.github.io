import {downloadItems,buildIconArchive,safeFilePart} from './icon-downloads.mjs?v=20261209';
import {catalogDate} from './catalog-meta.mjs?v=20261209';
import {proposalForms,prepareProposal} from './material-proposals.mjs?v=20261209';
import {resolveLogoSource,logoPng} from './logo-assets.mjs?v=20261209';
import {fonts,fontSample,groupedPalette,colorGroup,filterIcons,iconPacks,iconThemes,logoVariant} from './library-model.mjs?v=20261209';
import {palette,icons,logos,articles} from './data.mjs?v=20261209';
import {escapeHtml as esc,iconSvg,matches,routeFromHash} from './model.mjs?v=20261209';
import {aboutPage,technicalPage} from './guide.mjs?v=20261223-3';
import {resolveIconSvg} from './icon-assets.mjs?v=20261209';
import {workshopPage,masterclassPage,mountWorkshop,unmountWorkshop} from './workshop.mjs?v=20261223-3';

const main=document.querySelector('main'),dialog=document.querySelector('#dialog');
let route=routeFromHash(location.hash),iconColor='#226D8D',toastTimer;
let iconPackFilter='',iconTopicFilter='';
const libraryIcons=icons.filter(i=>!i.workshopOnly);
const logoChoices=new Map();
const selectedIcons=new Set();
let archiveBusy=false,archiveStatus='';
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
function sectionTools(type,meta=''){
 const date=catalogDate(type);
 return '<div class="section-tools"><span class="catalog-updated">'+(meta?'<span>'+esc(meta)+'</span>':'')+(date?'Обновление от <time datetime="'+date.iso+'">'+date.label+'</time>':'')+'</span><button type="button" class="propose-action" data-propose="'+type+'"><span aria-hidden="true">＋</span> Предложить материал</button></div>';
}
function proposalDialog(type){
 if(!Object.hasOwn(proposalForms,type)){
  showDialog('<h2 id="dialog-title">Предложить материал</h2><p>Выберите раздел для предложения.</p><div class="proposal-types">'+Object.entries(proposalForms).map(([id,f])=>'<button type="button" class="secondary" data-propose="'+id+'">'+f.label+'</button>').join('')+'</div>');return;
 }
 const schema=proposalForms[type];
 const fields=schema.fields.map(f=>{
  if(f.kind==='checkbox')return '<label class="proposal-checkbox"><input type="checkbox" name="'+f.key+'"><span>'+esc(f.label)+'</span></label>';
  const id='proposal-'+f.key,label='<span>'+esc(f.label)+(!f.required?' <small>необязательно</small>':'')+'</span>',attrs='id="'+id+'" name="'+f.key+'" aria-label="'+esc(f.label)+'"'+(f.required?' required':'')+(f.max?' maxlength="'+f.max+'"':'');
  const control=f.kind==='select'?'<select '+attrs+'><option value="">Выберите</option>'+f.options.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select>':f.kind==='textarea'?'<textarea '+attrs+' rows="3" placeholder="'+esc(f.placeholder||'')+'"></textarea>':'<input type="text" '+attrs+' placeholder="'+esc(f.placeholder||'')+'" autocomplete="off"'+(f.key==='hex'?' spellcheck="false"':'')+'>';
  return '<label class="proposal-field '+(f.kind==='textarea'?'proposal-wide':'')+'" for="'+id+'">'+label+control+'</label>';
 }).join('');
 showDialog('<p class="eyebrow">'+schema.label+'</p><h2 id="dialog-title">Предложить материал</h2><p class="proposal-note">Пока доступно копирование предложения. Канал отправки определим позже.</p><form class="proposal-form" data-proposal-form="'+type+'" method="dialog" novalidate><div class="proposal-fields">'+fields+'</div><div class="proposal-errors" role="alert" hidden></div><div class="proposal-footer"><button type="submit" class="primary">Скопировать предложение</button><span>Данные остаются в этой вкладке.</span></div><div class="proposal-result" hidden><label class="code-label" for="proposal-summary">Текст предложения</label><textarea id="proposal-summary" class="proposal-summary" readonly rows="7"></textarea><p role="status" class="proposal-status"></p></div></form>');
}
async function copyProposal(form){
 const result=prepareProposal(form.dataset.proposalForm,Object.fromEntries(new FormData(form))),error=form.querySelector('.proposal-errors');
 if(!result.ok){error.textContent=result.errors.join(' ');error.hidden=false;form.querySelector('.proposal-result').hidden=true;return;}
 error.hidden=true;form.querySelector('.proposal-result').hidden=false;
 const summary=form.querySelector('.proposal-summary');summary.value=result.text;
 const ok=await copy(result.text);form.querySelector('.proposal-status').textContent=ok?'Предложение скопировано. Оно никуда не отправлено.':'Выделите текст предложения и скопируйте вручную.';
 if(!ok){summary.focus();summary.select();}
}
function colorTiles(items=palette) {
  return `<div class="palette-grid">${items.map(c=>`<button class="color-tile" type="button" data-copy-color="${c.hex}" aria-label="Скопировать HEX ${c.hex}, ${esc(c.name)}"><span class="color-sample" style="--swatch:${c.hex}"><span class="copy-mark" aria-hidden="true">Копировать</span></span><span class="color-info"><strong>${esc(c.name)}</strong><span>${c.hex}</span><small class="color-usage" ${c.usage?'':'aria-hidden="true"'}>${c.usage?esc(c.usage):'&nbsp;'}</small></span></button>`).join('')}</div>`;
}
function colorPicker() {
  return `<div class="color-picker" role="group" aria-label="Цвет иконок"><span>Цвет иконок</span><div class="swatches">${palette.filter(c=>c.recolor!==false).map(c=>`<button type="button" class="swatch" style="--swatch:${c.hex}" data-select-color="${c.hex}" aria-label="Выбрать ${esc(c.name)}" aria-pressed="${iconColor===c.hex}"></button>`).join('')}</div><output class="selected-color">${iconColor}</output></div>`;
}
function iconTiles(items) {
 return '<div class="icon-grid">'+items.map(icon=>'<article class="icon-tile" data-selected="'+selectedIcons.has(icon.id)+'"><label class="icon-selection"><input type="checkbox" data-select-icon="'+icon.id+'" aria-label="Выбрать '+esc(icon.name)+'" '+(selectedIcons.has(icon.id)?'checked':'')+'><span class="sr-only">Выбрать '+esc(icon.name)+'</span></label><button type="button" class="icon-copy" data-copy-icon="'+icon.id+'" aria-label="Скопировать SVG: '+esc(icon.name)+'"><span class="icon-art" data-icon="'+icon.id+'" aria-hidden="true">'+(icon.body?iconSvg(icon,icon.recolor===false?(icon.color||'#226D8D'):iconColor,56):'<span class="icon-loading">SVG</span>')+'</span><span>'+esc(icon.name)+'</span><small>Скопировать SVG</small></button><button type="button" class="icon-save" data-save-icon="'+icon.id+'" aria-label="Скачать '+esc(icon.name)+' в SVG или PNG">'+downloadGlyph+'</button></article>').join('')+'</div>';
}
function archiveToolbar(){return '<div class="icon-batch-tools" aria-label="Скачивание иконок архивом"><div class="icon-batch-selection"><span data-selection-count>Выбрано: '+selectedIcons.size+'</span><button type="button" class="download-action" data-download-selected '+(!selectedIcons.size||archiveBusy?'disabled':'')+'>'+downloadGlyph+'Скачать выбранные</button><button type="button" class="text-action" data-clear-selection '+(!selectedIcons.size?'disabled':'')+'>Снять выбор</button></div><button type="button" class="download-action" data-download-pack '+(!iconPackFilter||archiveBusy?'disabled':'')+'>'+downloadGlyph+'Скачать коллекцию</button><p class="archive-hint">SVG в ZIP с выбранным цветом. '+(!iconPackFilter?'Для скачивания всего пака выберите коллекцию.':'Вся коллекция, независимо от поиска и тематики.')+'</p><p class="archive-status" role="status" aria-live="polite">'+esc(archiveStatus)+'</p></div>';}
function updateSelection(){
 document.querySelectorAll('[data-selection-count]').forEach(e=>e.textContent='Выбрано: '+selectedIcons.size);
 document.querySelectorAll('[data-select-icon]').forEach(e=>{e.checked=selectedIcons.has(e.dataset.selectIcon);e.closest('.icon-tile').dataset.selected=e.checked;});
 document.querySelectorAll('[data-download-selected]').forEach(e=>e.disabled=archiveBusy||!selectedIcons.size);
 document.querySelectorAll('[data-clear-selection]').forEach(e=>e.disabled=!selectedIcons.size);
 document.querySelectorAll('[data-download-pack]').forEach(e=>e.disabled=archiveBusy||!iconPackFilter);
 document.querySelectorAll('.archive-status').forEach(e=>e.textContent=archiveStatus);
}
async function saveIconArchive(wholePack=false){
 if(archiveBusy||wholePack&&!iconPackFilter)return;
 const pack=wholePack?iconPackFilter:'',items=downloadItems(libraryIcons,{selection:selectedIcons,pack}),color=iconColor;
 if(!items.length){notify('Выберите иконки');return;}
 archiveBusy=true;archiveStatus='Подготовка архива: 0 из '+items.length;updateSelection();
 try{
  const bytes=await buildIconArchive(items,{color,resolve:resolveIconSvg,progress:(done,total)=>{archiveStatus='Подготовка архива: '+done+' из '+total;updateSelection();}});
  download(new Blob([bytes],{type:'application/zip'}),(pack?safeFilePart(pack):'Выбранные иконки')+'.zip');
  archiveStatus='Архив подготовлен, файлов: '+items.length;notify(archiveStatus);
 }catch{archiveStatus='Не удалось подготовить весь архив. Выбор сохранён, попробуйте ещё раз.';notify(archiveStatus);}
 finally{archiveBusy=false;updateSelection();}
}
function logoChoice(id){return logoChoices.get(id)||{color:'color',signature:'signed'};}
function logoDownloads(logo,choice){const file=logoVariant(logo,choice),name='ВЭШ-'+logo.id+'-'+choice.color+'-'+choice.signature;return '<div class="download-actions"><a class="download-action" href="'+file+'" download="'+name+'.svg">'+downloadGlyph+'Скачать SVG</a><button type="button" class="download-action" data-save-logo="'+logo.id+'">'+downloadGlyph+'Скачать PNG</button></div>';}
function logoTile(logo){
 const choice=logoChoice(logo.id),file=logoVariant(logo,choice),title=logo.name+' / '+(choice.color==='white'?'белый':'цветной')+' / '+(choice.signature==='signed'?'с подписью':'без подписи');
 const options=(field,values,label)=>'<div class="logo-options" role="group" aria-label="'+label+' / '+logo.name+'">'+values.map(([value,name])=>'<button type="button" data-logo="'+logo.id+'" data-logo-field="'+field+'" data-logo-value="'+value+'" aria-pressed="'+(choice[field]===value)+'">'+name+'</button>').join('')+'</div>';
 return '<article class="logo-tile" data-logo-card="'+logo.id+'"><div class="logo-controls"><div class="logo-heading"><h3>'+logo.name.replace(/ логотип$/,'')+'</h3><p>'+logo.usage+'</p></div><div class="logo-switches">'+options('color',[['color','Цветной'],['white','Белый']],'Цвет')+options('signature',[['signed','С подписью'],['plain','Без подписи']],'Подпись')+'</div></div><button type="button" class="logo-stage '+(choice.color==='white'?'logo-stage-dark':'')+'" data-copy-logo="'+logo.id+'" aria-label="Скопировать SVG: '+title+'"><img src="'+file+'" alt="" loading="lazy"><span class="copy-mark" aria-hidden="true">Скопировать SVG</span></button><div class="logo-caption">'+logoDownloads(logo,choice)+'</div></article>';
}
function logoTiles(items=logos){return '<div class="logo-grid">'+items.map(logoTile).join('')+'</div>';}
async function copyLogo(id){
 const logo=logos.find(l=>l.id===id);if(!logo)return;const choice=logoChoice(id),source=await resolveLogoSource(logo,choice);
 if(await copy(source.text,{svg:true})){notify('SVG «'+logo.name+'» скопирован');return;}
 showDialog('<h2 id="dialog-title">Скопировать логотип</h2><p>Браузер ограничил буфер. Выделите код SVG или скачайте файл.</p><label class="code-label" for="manual-svg">Код SVG</label><textarea class="manual-code" id="manual-svg" readonly>'+esc(source.text)+'</textarea>'+logoDownloads(logo,choice));
}
async function saveLogo(id,button){
 const logo=logos.find(l=>l.id===id);if(!logo)return;const choice=logoChoice(id);button.disabled=true;
 try{const result=await logoPng(logo,choice);download(result.blob,'ВЭШ-'+id+'-'+choice.color+'-'+choice.signature+'.png');notify('PNG подготовлен / '+result.width+' × '+result.height+' px');}
 finally{button.disabled=false;}
}
function fontTiles(query='') {
  const items=fonts.filter(f=>matches({...f,description:f.body},query));
  return items.length?'<div class="font-grid">'+items.map(f=>'<article class="font-tile"><div class="font-top"><h3>'+esc(f.name)+'</h3><span>'+esc(f.role)+'</span></div><p class="font-example '+f.className+'">'+fontSample+'</p><p>'+esc(f.body)+'</p><div class="font-actions">'+(f.download?'<a class="download-action" href="'+f.download+'" target="_blank" rel="noopener noreferrer" title="Открыть Google Fonts">'+downloadGlyph+'Скачать шрифт</a>':'<button class="download-action" type="button" disabled>'+downloadGlyph+'Скачать шрифт</button>')+'<button type="button" class="text-action" data-copy-text="'+esc(f.name)+'">Скопировать название</button></div>'+(!f.download?'<p class="font-availability">Файл пока не добавлен.'+(f.example?' Лицензионная гарнитура появится во внутренней версии.':'')+'</p>':'')+'</article>').join('')+'</div>':'';
}
function paletteGroups(items){return '<div class="palette-groups">'+groupedPalette(items).map(g=>'<section class="palette-group'+(g.items.length>3?' palette-group-wide':'')+'"><div class="palette-group-heading"><h3>'+esc(g.name)+'</h3><p>'+esc(g.description)+'</p><span>'+g.items.length+'</span></div>'+colorTiles(g.items)+'</section>').join('')+'</div>';} 
function iconFilters(){return '<div class="icon-catalog-filters"><label>Коллекция<select id="icon-pack" aria-label="Коллекция"><option value="">Все коллекции</option>'+iconPacks(libraryIcons).map(p=>'<option value="'+esc(p)+'" '+(iconPackFilter===p?'selected':'')+'>'+esc(p)+'</option>').join('')+'</select></label><label>Тематика<select id="icon-topic" aria-label="Тематика"><option value="">Все тематики</option>'+iconThemes(libraryIcons,iconPackFilter).map(t=>'<option value="'+esc(t)+'" '+(iconTopicFilter===t?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label><button type="button" class="text-action" data-reset-icon-filters>Сбросить фильтры</button></div>';}
function homePage() {
  return `<section class="home-intro"><div><p class="eyebrow">ВИЗУАЛЬНЫЙ ЯЗЫК ВЭШ</p><h1>Дизайн-пространство<br>ВЭШ</h1><p class="lead">Находите, используйте и создавайте<br class="desktop-only"> фирменные материалы.</p></div><form class="hero-search" data-search-form><label for="home-search">С чего начнём?</label><div class="search-field">${searchGlyph}<input id="home-search" name="search" type="search" placeholder="Иконка, цвет, логотип…" autocomplete="off"><kbd>Ctrl K</kbd></div><p>Например: «обучение», «календарь» или «синий»</p></form></section>
  <section class="spaces-grid" aria-label="Пространства платформы">
    <a href="#library" class="space-card"><div class="space-copy"><span class="space-action">Найти и использовать</span><h2>Библиотека</h2><p>Иконки, цвета, логотипы<br> и шрифты для вашей работы.</p></div></a>
    <a href="#workshop" class="space-card"><div class="space-copy"><span class="space-action">Создать своё</span><h2>Мастерская</h2><p>Ваше содержание<br> в готовом дизайне.</p></div></a>
    <a href="#knowledge" class="space-card"><div class="space-copy"><span class="space-action">Понять и вдохновиться</span><h2>База знаний</h2><p>Характер бренда<br> и принципы его визуального языка.</p></div></a>
  </section>
  <section class="quick-tools" aria-labelledby="quick-tools-title"><div class="quick-tools-intro"><h2 id="quick-tools-title">Быстрые инструменты</h2><p>Самое нужное — прямо здесь.<br> Без перехода в библиотеку.</p></div>
  <section class="working-section"><div class="section-heading"><div><h3>Палитра под рукой</h3><p>Нажмите на цвет, чтобы скопировать его код.</p></div><a href="#library/colors" class="text-action">О применении цветов</a></div>${colorTiles(palette.filter(c=>colorGroup(c.group)!=='Цветовое кодирование'))}</section>
  <section class="working-section home-logos"><div class="section-heading"><div><h3>Логотипы под рукой</h3><p>Выберите вариант и нажмите на знак — SVG скопируется.</p></div><a href="#library/logos" class="text-action">Все варианты</a></div>${logoTiles()}</section>
  <section class="working-section home-icon-showcase"><div class="section-heading"><div><h3>Коллекции иконок</h3><p>Выберите коллекцию — внутри поиск, цвет и скачивание.</p></div><a href="#library/icons" class="text-action">Все иконки</a></div>${iconShowcase()}</section></section>
  <section class="bottom-callout"><span class="callout-mark" aria-hidden="true">ВЭШ</span><div><h2>Один визуальный язык.<br>Много возможностей.</h2><p>Короткие объяснения и примеры помогут использовать материалы уверенно.</p></div><a class="secondary" href="#knowledge">Изучить принципы</a></section>`;
}
function iconShowcase(){return '<div class="icon-showcase-grid">'+iconPacks(libraryIcons).map(pack=>{const items=libraryIcons.filter(i=>i.pack===pack),sample=Array.from({length:Math.min(8,items.length)},(_,i)=>items[Math.round(i*(items.length-1)/Math.max(1,Math.min(8,items.length)-1))]);return '<a class="icon-collection" href="#library/icons" data-open-pack="'+esc(pack)+'"><div class="collection-heading"><h4>'+esc(pack)+'</h4><span>'+items.length+' иконок</span></div><span class="collection-preview" aria-hidden="true">'+sample.map(i=>'<span class="icon-art" data-icon="'+i.id+'">'+(i.body?iconSvg(i,iconColor,32):'')+'</span>').join('')+'</span><span class="collection-open">Открыть коллекцию <span aria-hidden="true">↗</span></span></a>';}).join('')+'</div>';}
function libraryPage(){
 return '<section class="page-intro"><p class="eyebrow">НАЙТИ И ИСПОЛЬЗОВАТЬ</p><h1>Библиотека</h1><p class="lead">Визуальные материалы для повседневной работы.</p></section><div class="library-layout"><aside class="library-sidebar"><nav class="library-menu" aria-label="Тип материала"><span class="library-menu-label">Материалы</span>'+Object.entries(labels).map(([key,label])=>'<a href="#library'+(key==='all'?'':'/'+key)+(route.query?'?q='+encodeURIComponent(route.query):'')+'" data-filter="'+key+'" '+(route.type===key?'aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav></aside><div class="library-content"><div class="library-content-tools"><div class="search-field library-search">'+searchGlyph+'<input id="library-search" type="search" aria-label="Поиск по библиотеке" placeholder="Найти материал" value="'+esc(route.query)+'" autocomplete="off"></div></div><div id="library-results"></div></div></div>';
}
function renderLibraryResults() {
  const target=document.querySelector('#library-results');if(!target)return;
  const q=route.query,selected=route.type,blocks=[];
  if(selected==='all'||selected==='colors') {
    const items=palette.filter(p=>matches(p,q));
    if(items.length||selected==='colors') blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Цвета</h2><p>Нажатие на образец копирует HEX.</p></div>${sectionTools('colors',items.length+' цветов')}</div>${items.length?paletteGroups(items):'<p class="section-note">По этому запросу цвета не найдены. Измените поиск.</p>'}<p class="section-note">Показаны опубликованные цвета. Для копирования нажмите на образец; применение указано в карточке, если оно заполнено.</p></section>`);
  }
  if(selected==='all'||selected==='icons') {
    const items=filterIcons(libraryIcons,{query:q,pack:iconPackFilter,topic:iconTopicFilter});
    if(items.length||selected==='icons') blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Иконки</h2><p>Выберите цвет. Нажмите на иконку, чтобы скопировать SVG.</p></div>${sectionTools('icons',items.length+' в подборке')}</div>${iconFilters()}<p class="section-note catalog-note">Фирменные ВЭШ — оригинальная коллекция. «Бизнес (пример)» показывает, как будут работать новые паки и тематики.</p>${colorPicker()}${archiveToolbar()}${items.length?iconTiles(items):'<p class="section-note">Нет иконок с такими параметрами. Измените поиск или сбросьте фильтры.</p>'}<p class="section-note">SVG подходит для редактирования в совместимых приложениях. Для документа или презентации можно скачать PNG через значок загрузки.</p></section>`);
  }
  if(selected==='all'||selected==='logos') {
    const items=logos.filter(logo=>matches(logo,q));
    if(items.length||selected==='logos')blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Логотипы</h2><p>Выберите вариант и нажмите на знак, чтобы скопировать SVG.</p></div>${sectionTools('logos')}</div>${items.length?logoTiles(items):'<p class="section-note">По этому запросу логотипы не найдены. Измените поиск.</p>'}</section>`);
  }
  if(selected==='all'||selected==='fonts') {
    const html=fontTiles(q);if(html||selected==='fonts')blocks.push(`<section class="library-section"><div class="section-heading"><div><h2>Шрифты</h2><p>Гарнитуры и их роль в композиции.</p></div>${sectionTools('fonts')}</div>${html||'<p class="section-note">По этому запросу шрифты не найдены. Измените поиск.</p>'}</section>`);
  }
  target.innerHTML=blocks.length?blocks.join(''):`<section class="empty-state"><span aria-hidden="true">${searchGlyph}</span><h2>Пока ничего не найдено</h2><p>Попробуйте другое слово или выберите все материалы.</p><div class="empty-actions"><button class="secondary" data-reset-search>Сбросить поиск</button><button class="secondary" data-propose="${selected}">Предложить материал</button></div></section>`;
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
  showDialog(`<p class="eyebrow">ИКОНКА / SVG / PNG</p><h2 id="dialog-title">${icon.name}</h2><div class="large-icon">${await resolveIconSvg(icon,iconColor,96)}</div><p>${copyFailed?'Браузер не разрешил копирование. Можно скачать SVG или скопировать код вручную.':'SVG — для редактирования. PNG с прозрачным фоном — для документов и презентаций.'}</p><div class="dialog-actions"><button class="download-action" data-download-icon="${id}" data-format="svg">Скачать SVG</button><button class="download-action" data-download-icon="${id}" data-format="png">Скачать PNG</button></div>${copyFailed?`<label class="code-label" for="manual-svg">Код SVG</label><textarea class="manual-code" id="manual-svg" readonly>${esc(await resolveIconSvg(icon,iconColor,64))}</textarea>`:''}`);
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
  document.querySelectorAll('[data-icon]').forEach(el=>{const icon=icons.find(i=>i.id===el.dataset.icon);if(icon.body)el.innerHTML=iconSvg(icon,icon.recolor===false?(icon.color||'#226D8D'):color,56);});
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
  if(target.hasAttribute('data-propose')){if(dialog.open)dialog.close();proposalDialog(target.dataset.propose);}
  if(target.dataset.copyColor) {
    if(await copy(target.dataset.copyColor))notify(`Скопировано ${target.dataset.copyColor}`);
    else showDialog(`<h2 id="dialog-title">Код цвета</h2><p>Выделите и скопируйте код:</p><input class="manual-code" readonly value="${target.dataset.copyColor}" aria-label="HEX-код">`);
  }
  if(target.dataset.logo){
    const id=target.dataset.logo,field=target.dataset.logoField,value=target.dataset.logoValue;
    const logo=logos.find(l=>l.id===id);
    if(logo&&((field==='color'&&['color','white'].includes(value))||(field==='signature'&&['signed','plain'].includes(value)))){
      logoChoices.set(id,{...logoChoice(id),[field]:value});
      document.querySelectorAll('[data-logo-card="'+id+'"]').forEach(card=>card.outerHTML=logoTile(logo));
      document.querySelector('[data-logo="'+id+'"][data-logo-field="'+field+'"][data-logo-value="'+value+'"]').focus({preventScroll:true});
    }
  }
  if(target.dataset.openPack){iconPackFilter=target.dataset.openPack;iconTopicFilter='';}
  if(target.dataset.copyLogo)await copyLogo(target.dataset.copyLogo);
  if(target.dataset.saveLogo)await saveLogo(target.dataset.saveLogo,target);
  if(target.hasAttribute('data-download-selected'))await saveIconArchive();
  if(target.hasAttribute('data-download-pack'))await saveIconArchive(true);
  if(target.hasAttribute('data-clear-selection')){selectedIcons.clear();if(!archiveBusy)archiveStatus='';updateSelection();}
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
document.addEventListener('change',event=>{if(event.target.dataset.selectIcon){if(!archiveBusy)archiveStatus='';const id=event.target.dataset.selectIcon;if(event.target.checked)selectedIcons.add(id);else selectedIcons.delete(id);updateSelection();}if(event.target.id==='icon-pack'){iconPackFilter=event.target.value;iconTopicFilter='';renderLibraryResults();}if(event.target.id==='icon-topic'){iconTopicFilter=event.target.value;renderLibraryResults();}});
document.addEventListener('input',event=>{
  const proposal=event.target.closest('[data-proposal-form]');if(proposal){proposal.querySelector('.proposal-result').hidden=true;proposal.querySelector('.proposal-errors').hidden=true;}
  if(event.target.id==='library-search') {
    route.query=event.target.value;
    const base='#library'+(route.type==='all'?'':'/'+route.type);
    history.replaceState(null,'',base+(route.query?'?q='+encodeURIComponent(route.query):''));
    document.querySelectorAll('[data-filter]').forEach(a=>{const type=a.dataset.filter;a.href='#library'+(type==='all'?'':'/'+type)+(route.query?'?q='+encodeURIComponent(route.query):'');});
    renderLibraryResults();
  }

});
document.addEventListener('submit',async event=>{
  if(event.target.matches('[data-proposal-form]')){event.preventDefault();await copyProposal(event.target);return;}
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
