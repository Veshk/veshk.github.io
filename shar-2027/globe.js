'use strict';
const byId = id => document.getElementById(id);
const stage = byId('stage');
const action = byId('action');
const modal = byId('modal');
const gift = byId('gift');
const more = byId('more');
const subtitle = byId('subtitle');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const url = new URL(location.href);
const root = document.documentElement;
const wishes = [
  'Пусть новые знания превращаются в новые истории',
  'Пусть рядом будут люди, с которыми интересно думать вслух',
  'Пусть любопытство никогда не уходит на пенсию',
  'Пусть будет время не только достигать, но и замечать',
  'Пусть количество открытий превышает количество совещаний',
  'Пусть поводов удивляться будет больше, чем поводов беспокоиться',
  'Пусть в вашем SWOT-анализе жизни преобладают возможности'
];
// Demo events stay on the page. A production integration may subscribe to this event.
function track(name) {
  document.dispatchEvent(new CustomEvent('vesh:globe', { detail: { name } }));
}

const variants = document.querySelector('.variants');
const compare = byId('compare');
const choices = byId('choices');
function setBrand(value) {
  const name = ['logo', 'serif', 'lato'].includes(value) ? value : 'logo';
  root.dataset.brand = name;
  for (const item of choices.querySelectorAll('button')) {
    item.setAttribute('aria-pressed', String(item.dataset.option === name));
  }
  if (name === 'logo') url.searchParams.delete('header');
  else url.searchParams.set('header', name);
  const clean = new URL(url);
  clean.searchParams.delete('compare');
  byId('clean').href = clean.href;
}
setBrand(url.searchParams.get('header'));
variants.hidden = url.searchParams.get('compare') !== '1';
function showChoices(show) {
  compare.setAttribute('aria-expanded', String(show));
  choices.hidden = !show;
}
compare.addEventListener('click', () => showChoices(choices.hidden));
choices.addEventListener('click', event => {
  if (!event.target.dataset.option) return;
  setBrand(event.target.dataset.option);
  history.replaceState(null, '', url.href);
  showChoices(false);
  compare.focus();
});
document.addEventListener('click', event => {
  if (!variants.contains(event.target)) showChoices(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !choices.hidden) {
    showChoices(false);
    compare.focus();
  }
});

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
  const result = wishes.map((_, i) => i);
  for (let i=result.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const giftKey = 'shar-2027-film-list';
let unlocked = false;
try { unlocked = localStorage.getItem(giftKey) === 'open'; } catch {}
let phase = 'start';
let order = shuffled();
let count = 0;
let current = null;
let firstShake = true;
let exportFile;

function update(next, text = '') {
  phase = next;
  const busy = phase === 'busy';
  const hasWish = count > 0;
  const withParcel = hasWish && !unlocked;
  const showParcel = withParcel && !busy;
  const final = phase === 'final';
  const nextLabel = final ? 'Начать заново' : 'Ещё пожелание';
  const label = hasWish ? 'Забрать подарок' : busy ? 'Снежная магия…' : 'Потрясти шар';

  stage.className = 'stage ' + (busy ? 'shaking' : hasWish ? 'revealed' : 'idle') +
    (withParcel ? ' is-gift' : '');
  // Leave the previous wish in place while the glass clears.
  if (!busy) byId('wish').textContent = text;
  subtitle.textContent = busy && !hasWish ? 'Ваше пожелание уже близко…' : '';
  gift.hidden = hasWish || busy;
  gift.querySelector('span').textContent = unlocked ? 'Мой подарок' : 'Забрать подарок от ВЭШ';
  more.hidden = !hasWish;
  more.querySelector('span').textContent = busy ? 'Снежная магия…' : nextLabel;
  more.setAttribute('aria-disabled', String(busy));
  action.classList.toggle('claim', hasWish);
  action.querySelector('span').textContent = label;
  action.querySelector('use').setAttribute('href', hasWish ? '#parcel' : '#spark');
  action.setAttribute('aria-disabled', String(busy && !hasWish));
  action.title = hasWish ? 'Открыть подборку фильмов для зимних вечеров' : '';
  stage.setAttribute('aria-disabled', String(busy));
  stage.setAttribute('aria-label', hasWish && !showParcel ? nextLabel : label);
  for (const [control, opensGift] of [[stage, showParcel], [action, hasWish]]) {
    if (opensGift) {
      control.setAttribute('aria-haspopup', 'dialog');
      control.setAttribute('aria-controls', 'modal');
    } else {
      control.removeAttribute('aria-haspopup');
      control.removeAttribute('aria-controls');
    }
  }
  byId('share').disabled = busy;
  byId('share').title = text ? 'Поделиться пожеланием' : 'Поделиться открыткой';
  byId('share').setAttribute('aria-label', byId('share').title);
  byId('announce').textContent = busy ? 'Снежная магия…' :
    [text, hasWish ? nextLabel : '', label].filter(Boolean).join('. ');
}
function displayWish() {
  update(count === wishes.length ? 'final' : 'wish', wishes[current]);
}
async function waitForAnimation(selector, name) {
  const element = stage.querySelector(selector);
  const animation = element.getAnimations?.().find(item => item.animationName === name);
  // Reduced motion can skip an animation or cancel it mid-play.
  if (animation) await animation.finished.catch(() => {});
}
async function advance() {
  if (phase === 'busy') return;
  if (phase === 'final') {
    order = shuffled();
    count = 0;
    current = null;
    update('start');
    action.focus({preventScroll:true});
    track('restart');
    return;
  }
  const duration = reduced.matches ? 0 : firstShake ? 1550 : 930;
  stage.style.setProperty('--duration', duration + 'ms');
  if (firstShake) track('first_shake');
  firstShake = false;
  update('busy');
  if (duration) {
    await waitForAnimation('.globe', 'rock');
    if (!reduced.matches) {
      stage.classList.replace('shaking', 'freezing');
      await waitForAnimation('.frost', 'freeze-glass');
    }
  }
  current = order[count++];
  displayWish();
  track('wish_received');
  if (count === wishes.length) track('completed');
}
function openFilms() {
  unlocked = true;
  try { localStorage.setItem(giftKey, 'open'); } catch {}
  byId('feedback').hidden = true;
  if (!exportFile) filmCard().then(blob => {
    if (exportFile) return;
    exportFile = new File([blob], 'Кино на каникулы — ВЭШ 2027.png', {type:'image/png'});
    byId('save').href = URL.createObjectURL(exportFile);
  }).catch(() => { /* The direct download link stays available. */ });
  modal.showModal();
  modal.querySelector('.scroll').scrollTop = 0;
  byId('gift-title').focus({preventScroll:true});
  track('gift_opened');
}
modal.addEventListener('close', () => {
  if (phase === 'busy') return;
  if (count > 0) displayWish();
  else gift.querySelector('span').textContent = 'Мой подарок';
});
byId('close').onclick = () => modal.close();
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
action.onclick = () => count > 0 ? openFilms() : advance();
stage.onclick = () => {
  if (phase === 'busy') return;
  if (stage.classList.contains('is-gift')) openFilms();
  else advance();
};
more.onclick = advance;
gift.onclick = openFilms;
const initial = url.searchParams.get('wish');
if (/^[1-7]$/.test(initial || '')) {
  current = Number(initial)-1;
  order = [current, ...order.filter(i => i !== current)];
  count = 1;
  displayWish();
} else {
  update('start');
  if (url.searchParams.get('gift') === 'films') openFilms();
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
  const data = {title:document.title};
  if (filmList) {
    link.searchParams.set('gift','films');
    data.text = 'Кино для зимних вечеров. Четыре фильма от ВЭШ';
  } else if (current !== null) {
    link.searchParams.set('wish', String(current+1));
    data.text = wishes[current] + '!';
  } else data.text = 'Что приготовил вам 2027 год? Потрясите снежный шар ВЭШ!';
  data.url = link.href;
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
async function filmCard() {
  const response = await fetch('assets/films.png?v=ice');
  if (!response.ok) throw new Error('PNG');
  return response.blob();
}
byId('save').addEventListener('click', () => {
  track('gift_download');
  byId('save').lastChild.textContent = 'Скачать ещё раз';
});
