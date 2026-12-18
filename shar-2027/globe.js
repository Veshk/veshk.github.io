'use strict';
const byId = id => document.getElementById(id);
const stage = byId('stage');
const action = byId('action');
const modal = byId('modal');
const gift = byId('gift');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const url = new URL(location.href);
const root = document.documentElement;
const withPosters = url.searchParams.get('covers') === '1';
const wishes = [
  'Пусть новые знания однажды приведут вас туда, куда вы давно хотели попасть',
  'Пусть рядом будут люди, с которыми интересно думать вслух',
  'Пусть в новом году будет больше вечеров, когда все дела могут подождать. А хорошее кино для одного из таких вечеров мы уже подобрали.',
  'Пусть в вашем SWOT-анализе жизни преобладают возможности',
  'Пусть у вас будет достаточно смелости жить так, как хочется именно вам',
  'Пусть в вашей жизни станет немного меньше «надо» и гораздо больше «хочу»',
  'Пусть у вас почаще случаются дни, в которых ничего не хочется изменить',
  'Пусть в новом году вы будете к себе чуточку добрее',
  'Пусть однажды вы поймаете себя на мысли, что живете той жизнью, о которой когда-то мечтали',
  'Пусть чаще получается то, за что раньше было страшно браться',
  'Пусть в новом году случится что-то прекрасное, чего вы даже не планировали',
  'Пусть у вас всегда будет на что опереться и к чему стремиться',
  'Пусть в вашем окружении будет больше людей, рядом с которыми можно просто быть собой',
  'Пусть однажды обычный вторник окажется одним из лучших дней в году',
  'Пусть в новом году вам чаще будет некогда брать в руки телефон, потому что вокруг слишком интересно',
  'Пусть среди больших планов всегда находится место для маленьких радостей',
  'Пусть рядом будут люди, у которых хочется учиться и которым хочется передавать свой опыт',
  'Пусть у вас будет хотя бы один повод воскликнуть: «Ну разве это не чудо?»',
  'Пусть одна маленькая случайность положит начало большой и счастливой истории.'
];
const giftIndex = 2;
const labels = [
  'Потрясти шар',
  'Еще немного волшебства',
  'Продолжим магию?',
  'Шар еще не все рассказал',
  'Хочу еще пожелание',
  'Еще немного магии',
  'Еще одно пожелание',
  'Интересно, что дальше'
];
// Demo events stay on the page. A production integration may subscribe to this event.
function track(name) {
  document.dispatchEvent(new CustomEvent('vesh:globe', { detail: { name } }));
}

// Geometric ice crystals in the outer margins of the postcard.
function decorate() {
  const sky = byId('sky');
  const crystal = Array.from({length:6}, (_, i) =>
    '<path transform="rotate(' + i*60 + ' 20 20)" d="M20 20V1m-5 5 5 5 5-5m-8 7 3 3 3-3"/>').join('');
  const glint = '<path fill="currentColor" stroke="none" d="M20 0Q21 19 39 20Q21 21 20 40Q19 21 1 20Q19 19 20 0Z"/>';
  const positions = [[13,23,56],[84,16,39],[25,65,41],[92,73,74],[6,81,36],[76,37,27],[91,41,20],[26,33,22],[16,52,16],[78,70,19],[68,80,16],[31,11,16],[70,13,16],[8,62,20],[88,30,13],[29,79,12]];
  sky.innerHTML = positions.map(([x,y,size],i) =>
    '<svg viewBox="0 0 40 40" style="--sky-x:'+x+'%;top:'+y+'%;width:min('+size+'px,'+size/9+'vw);color:'+
    (i<6?'#88abc99c':'#bc843aff')+';--turn:'+(i<6?i*14:0)+'deg">'+(i<6?crystal:glint)+'</svg>').join('');
  let seed = 2027;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i=0;i<145;i++) {
    const dot = document.createElement('i');
    dot.style.cssText = 'left:'+rand()*100+'%;top:'+rand()*100+'%;width:'+(1+rand()*5)+'px;--turn:0deg';
    sky.append(dot);
  }
  for (let i=0;i<96;i++) {
    const flake = document.createElement('i');
    flake.style.cssText = 'left:'+(10+rand()*80)+'%;top:'+(-22+rand()*55)+'%;width:'+
      (.38+rand()*.84)+'%;--drift:'+(rand()*9-4.5)+'cqw;--delay:-'+rand()*.42+'s;--start:-'+
      rand()*2.2+'s;--time:calc(var(--duration) * '+(.75+.48*rand())+')';
    byId('snow').append(flake);
  }
}
decorate();

function shuffled() {
  const result = wishes.map((_, i) => i).filter(i => i !== giftIndex);
  for (let i=result.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  result.splice(giftIndex, 0, giftIndex);
  return result;
}
let phase = 'start';
let order = shuffled();
let count = 0;
let current = null;
let giftOpened = false;
let exportFile;

function buttonLabel() {
  if (phase === 'busy') return 'Творится магия ВЭШ';
  if (phase === 'final') return 'Начать заново';
  return labels[count % labels.length];
}

function update(next) {
  phase = next;
  const busy = phase === 'busy';
  const hasWish = current !== null;
  const showParcel = current === giftIndex && !giftOpened && !busy;
  const text = hasWish ? wishes[current] : '';
  const label = buttonLabel();

  stage.className = 'stage ' + (busy ? 'shaking' : hasWish ? 'revealed' : 'idle') +
    (showParcel ? ' is-gift' : '');
  if (!busy) byId('wish').textContent = text;
  stage.classList.toggle('long', text.length > 78);
  stage.classList.toggle('story', current === giftIndex);
  action.querySelector('span').textContent = label;
  action.querySelector('use').setAttribute('href', phase === 'final' ? '#again' : '#spark');
  stage.setAttribute('aria-label', label);
  stage.setAttribute('aria-disabled', String(busy));
  action.setAttribute('aria-disabled', String(busy));
  // A shared preview isn't a shake. Unlock the second button on the first personal wish.
  gift.hidden = count === 0;
  gift.disabled = busy;
  byId('share').disabled = busy;
  byId('share').title = hasWish && current !== giftIndex ? 'Поделиться пожеланием' : 'Поделиться открыткой';
  byId('share').setAttribute('aria-label', byId('share').title);
  const giftNotice = count === 1 ? 'Теперь можно забрать подарок.' : '';
  byId('announce').textContent = busy ? label : [text, label, giftNotice].filter(Boolean).join(' ');
}

async function waitForAnimation(selector, name) {
  const element = stage.querySelector(selector);
  const animation = element.getAnimations?.().find(item => item.animationName === name);
  // Reduced motion can skip an animation or cancel it mid-play.
  if (animation) await animation.finished.catch(() => {});
}
async function advance() {
  if (phase === 'busy' || modal.open) return;
  if (phase === 'final') {
    order = shuffled();
    count = 0;
    current = null;
    giftOpened = false;
    update('start');
    action.focus({preventScroll:true});
    track('restart');
    return;
  }
  if (count === 0) track('first_shake');
  update('busy');
  if (!reduced.matches) {
    await waitForAnimation('.globe', 'rock');
    if (!reduced.matches) {
      stage.classList.replace('shaking', 'freezing');
      await waitForAnimation('.frost', 'freeze-glass');
    }
  }
  current = order[count++];
  update(count === order.length ? 'final' : 'wish');
  track('wish_received');
  if (count === wishes.length) track('completed');
}
function addPosters() {
  modal.classList.add('with-posters');
  for (const item of modal.querySelectorAll('li[data-film]')) {
    const id = item.dataset.film;
    const link = document.createElement('a');
    link.className = 'poster';
    link.href = 'https://www.kinopoisk.ru/film/' + id + '/';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', item.querySelector('strong').textContent + ' на Кинопоиске, откроется в новой вкладке');
    const img = document.createElement('img');
    img.src = 'assets/posters/' + id + '.jpg';
    img.alt = '';
    img.width = 360;
    img.height = 540;
    link.append(img);
    const description = document.createElement('div');
    description.append(...item.childNodes);
    item.append(link, description);
  }
}
function openFilms() {
  if (!count || phase === 'busy' || modal.open) return;
  giftOpened = true;
  if (withPosters && !modal.classList.contains('with-posters')) addPosters();
  byId('feedback').hidden = true;
  if (!exportFile) filmCard().then(blob => {
    if (exportFile) return;
    exportFile = new File([blob], 'Кино для зимних вечеров — ВЭШ 2027.png', {type:'image/png'});
    byId('save').href = URL.createObjectURL(exportFile);
  }).catch(() => { /* The direct download link stays available. */ });
  modal.showModal();
  modal.querySelector('.scroll').scrollTop = 0;
  byId('gift-title').focus({preventScroll:true});
  track('gift_opened');
}
modal.addEventListener('close', () => {
  stage.classList.remove('is-gift');
});
byId('close').onclick = () => modal.close();
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
action.onclick = stage.onclick = advance;
gift.onclick = openFilms;

// A shared wish is a preview. The recipient unlocks the gift with their own first shake.
const initial = Number(url.searchParams.get('wish')) - 1;
if (Number.isInteger(initial) && initial >= 0 && initial < wishes.length && initial !== giftIndex) {
  current = initial;
  const index = order.indexOf(initial);
  [order[index], order[order.length - 1]] = [order[order.length - 1], initial];
  update('wish');
} else {
  update('start');
}

let messageTimer;
function notify(text) {
  clearTimeout(messageTimer);
  const box = byId(modal.open ? 'feedback' : 'message');
  box.textContent = text;
  box.hidden = false;
  messageTimer = setTimeout(() => { box.hidden = true; }, 2800);
}
async function share(filmList) {
  const link = new URL('./', location.href);
  if (!/^https?:$/.test(link.protocol)) link.href = 'https://veshk.github.io/shar-2027/';
  if (root.dataset.layout === 'left') link.searchParams.set('layout', 'left');
  if (withPosters) link.searchParams.set('covers', '1');
  const data = {title:document.title};
  if (filmList) {
    data.text = 'Кино для зимних вечеров. 14 фильмов от ВЭШ';
    data.url = new URL(filmImage, link).href;
  } else {
    if (current !== null && current !== giftIndex) {
      link.searchParams.set('wish', String(current + 1));
      data.text = wishes[current];
    } else data.text = document.querySelector('h1').textContent;
    data.url = link.href;
  }
  if (navigator.share) {
    try { await navigator.share(data); track('shared'); return; }
    catch (error) { if (error.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(data.url);
    notify('Ссылка скопирована');
    track('copied');
  } catch {
    const dialog = byId('copy');
    const input = dialog.querySelector('input');
    input.value = data.url;
    dialog.showModal();
    input.select();
  }
}
byId('share').onclick = () => share(false);
byId('sendFilms').onclick = async () => {
  if (exportFile && navigator.canShare?.({files:[exportFile]})) {
    try { await navigator.share({files:[exportFile]});track('gift_exported');return; }
    catch (error) { if(error.name === 'AbortError')return; }
  }
  await share(true);
};

// The same PNG is used for downloads and native sharing.
if (withPosters) byId('save').href = 'assets/films-posters.png';
const filmImage = byId('save').getAttribute('href');
async function filmCard() {
  const response = await fetch(filmImage);
  if (!response.ok) throw new Error('PNG');
  return response.blob();
}
byId('save').addEventListener('click', () => {
  track('gift_download');
  // Let the browser start the download before closing the gift.
  setTimeout(() => modal.close(), 0);
});
