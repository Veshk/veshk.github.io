'use strict';

const $ = selector => document.querySelector(selector);
const main = $('#main');
const modal = $('dialog');
const key = 'veshk.student-demo.20261225.v1';
const esc = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);
const icons = {
  down: 'M12 4v16m-6-6 6 6 6-6',
  right: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
  external: 'M5 19 19 5M6 5h13v13',
  check: 'm4 12 5 5L20 6',
  page: 'M5 2h10l4 4v16H5zM14 2v5h5M9 12h6m-6 4h6',
  play: 'M6 4v16l13-8z',
  pause: 'M8 5v14m8-14v14',
  next: 'M9 5l7 7-7 7',
  prev: 'M15 5l-7 7 7 7'
};
const icon = name => `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
const media = file => 'img/' + file;
const portrait = key => `<img class="portrait ${key}" src="${media(teachers[key][1])}" alt="">`;
const progress = id => Math.round(state.done[id].filter(Boolean).length * 100 / courses[id].lessons.length);
const lessonLink = (id, index) => `#/course/${id}/${index + 1}`;
const fallbackIndex = id => Math.max(0, state.done[id].indexOf(false));
function targetLesson(id) {
  const index = state.last[id];
  return Number.isInteger(index) && index >= 0 && index < courses[id].lessons.length ? index : fallbackIndex(id);
}
let storageAvailable = true;
let timer, toastTimer, player, activeGroup;
function initialState() {
  return {
    done: Object.fromEntries(Object.entries(courses).map(([id,c]) => [id, c.lessons.map((_,i) => i < c.initial)])),
    last:{}, homework:{}, ratings:{}, messages:[], read:false
  };
}
function loadState() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (saved && Object.keys(courses).every(id => Array.isArray(saved.done[id]) &&
      saved.done[id].length === courses[id].lessons.length && saved.done[id].every(x => typeof x === 'boolean')) &&
      Array.isArray(saved.messages) && saved.last && saved.homework && saved.ratings) return saved;
  } catch { storageAvailable = false; }
  return initialState();
}
let state = loadState();
function save() {
  try { sessionStorage.setItem(key, JSON.stringify(state)); }
  catch { storageAvailable = false; }
}
function tell(text) {
  clearTimeout(toastTimer);
  $('#notice').textContent = text;
  toastTimer = setTimeout(() => { $('#notice').textContent = ''; }, 3000);
}
function showDialog(title, html) {
  stopSlides();
  $('#modal-heading').textContent = title;
  $('#modal-content').innerHTML = html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  modal.querySelector('[data-action="close"]').focus({preventScroll:true});
}
function jump(id) {
  const section = document.getElementById(id);
  if (!section) return;
  section.tabIndex = -1;
  section.focus({preventScroll:true});
  section.scrollIntoView({block:'start'});
}
function download(name, text) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\uFEFF', text], {type:'text/plain;charset=utf-8'}));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
function courseTags(id) {
  return `<div class="course-tags"><span class="course-type">Бесплатный курс</span><span class="course-topic ${id}">${courses[id].topic}</span></div>`;
}
function groupTile(id,group) {
  const ended = id === 'strategy';
  return `<article class="card course-tile">
    <div class="tile-cover cover ${id}">
      <span class="group-code">${group.code}</span>
      <h2>${group.title}</h2>
    </div>
    <div class="tile-bottom">
      <div>
        <span class="badge${ended ? ' closed' : ''}">${ended ? 'Обучение завершено' : 'Доступ открыт'}</span>
        <p class="learning-dates">${group.format}<span class="divider"></span>Начало обучения ${group.start}</p>
        <p class="learning-access">Материалы доступны до ${group.access}</p>
      </div>
      <a class="btn stretched" href="#/group/${id}" aria-label="Перейти в группу «${group.title}»">Перейти ${icon('right')}</a>
    </div>
  </article>`;
}
function courseTile(id, course) {
  const value = progress(id);
  const completed = state.done[id].filter(Boolean).length;
  const total = course.lessons.length;
  const label = value === 0 ? 'Начать курс' : value === 100 ? 'Открыть курс' : 'Продолжить';
  const status = value === 0 ? 'Не начат' : value === 100 ? 'Курс завершён' : 'В процессе';
  return `<article class="card course-tile free" data-course="${id}">
    <div class="tile-cover free-cover ${id}">${courseTags(id)}
      <h2>${course.title}</h2><p class="tile-expert">${portrait(course.teacher)} ${teachers[course.teacher][0]}</p>
    </div>
    <div class="tile-bottom">
      <div class="meter">
        <div class="progress-label"><span>${status}</span><strong>${value}%</strong></div>
        <progress value="${value}" max="100" aria-label="Прогресс курса «${course.title}»">${value}%</progress>
        <p class="learning-dates">Пройдено ${completed} из ${total} уроков</p>
      </div>
      <div class="course-actions">
        <span>До 24.01.2027</span>
        <a class="btn stretched" href="${lessonLink(id, targetLesson(id))}" aria-label="${label} «${course.title}»">${label} ${icon('right')}</a>
      </div>
    </div>
  </article>`;
}
function home() {
  document.title = 'Моё обучение — Иванов Иван — ВЭШ';
  return `<div class="shell learning-home">
    <div class="page-heading"><div><div class="eyebrow muted">Личный кабинет</div><h1>Моё обучение</h1></div>
      <nav class="learning-category-nav" aria-label="Виды обучения">
        <button data-jump="programs">Программы обучения ${icon('down')}</button>
        <button data-jump="free">Бесплатные курсы ${icon('down')}</button>
      </nav>
    </div>
    <section id="programs"><div class="section-title"><h2>Программы обучения</h2></div>
      <div class="cards">${Object.entries(groups).map(([id,g]) => groupTile(id,g)).join('')}</div>
    </section>
    <section id="free"><div class="section-title"><h2>Бесплатные курсы</h2>
      <a class="learning-catalog-link" href="https://lk.veshk.ru/demo" target="_blank" rel="noopener noreferrer">Каталог бесплатных курсов ${icon('external')}</a></div>
      <div class="cards">${Object.entries(courses).map(([id,c]) => courseTile(id,c)).join('')}</div>
    </section>
  </div>`;
}
function faculty(team) {
  return team.map(key => `<div class="faculty">${portrait(key)}<div><h3>${teachers[key][0]}</h3><p class="muted">${teachers[key][2]}</p></div></div>`).join('');
}
function groupPage(id) {
  const g = groups[id], online = id === 'interview';
  activeGroup = id;
  document.title = g.title + ' — ВЭШ';
  const sectionNames = {schedule:'Расписание', materials:'Материалы для обучения', assignment: online ? 'Домашнее задание' : 'Проектная работа', teachers:'Преподаватели', questions:'Вопросы об обучении'};
  const task = state.homework[id] || '';
  return `<section class="course-hero cover ${id}">
    <div class="course-hero-inner">
      <div class="breadcrumb"><a href="#/">Моё обучение</a><span>/</span><span>${g.code}</span></div>
      <div class="group-heading"><h1>${g.title}</h1><span class="badge">Доступ открыт</span></div>
      <div class="hero-meta"><div>Формат<strong>${g.format}</strong></div><div>Начало обучения<strong>${g.start}</strong></div><div>Дата выпуска<strong>${g.end}</strong></div></div>
      <div class="overview">
        ${online ? `<div class="upcoming"><div>Ближайшее занятие</div><strong>13.01.2027</strong>
          <div class="time"><span>18:00–21:00 ЕКБ</span><span>16:00–19:00 МСК</span></div></div>
          <div class="upcoming"><div>Онлайн</div><strong>Интервью по компетенциям</strong><div>Десятник Н. И.</div></div>
          <button class="plain" data-jump="schedule">Всё расписание ${icon('down')}</button>` :
          `<div class="upcoming"><div>Обучение завершено</div><strong>Материалы доступны до ${g.access}</strong></div>
          <button class="plain" data-jump="materials">К материалам ${icon('down')}</button>`}
      </div>
    </div>
  </section>
  <nav class="course-nav" aria-label="Разделы программы"><div class="course-nav-inner">
    ${Object.entries(sectionNames).map(([key,title]) => `<button class="plain" data-jump="${key}">${title}</button>`).join('')}
  </div></nav>
  <div class="shell group-page">
    <section id="schedule">
      <div class="section-title"><h2>${online ? 'Расписание' : 'Прошедшие занятия'}</h2><button class="btn outline" data-action="schedule">Скачать расписание</button></div>
      <div class="card schedule">
        <div class="appointment muted header-row"><span>Дата</span>${online ? '<span>Время ЕКБ / МСК</span>' : ''}<span>Занятие</span><span>Преподаватель</span></div>
        ${g.sessions.map(([date,topic,teacher]) => `<div class="appointment"><strong>${date}</strong>${online ? '<span class="time"><span>18:00–21:00 ЕКБ</span><span>16:00–19:00 МСК</span></span>' : ''}<span class="topic">${topic}<small>${g.format}</small></span><span>${teacher}</span></div>`).join('')}
      </div>
    </section>
    <section id="materials"><div class="section-title"><h2>Материалы для обучения</h2></div>
      <div class="cards resources">${g.materials.map(([title,desc],i) => `<button class="card resource" data-action="material" data-index="${i}">${icon('page')}<span><strong>${title}</strong><small>${desc}</small></span>${icon('right')}</button>`).join('')}</div>
    </section>
    <section id="assignment"><div class="section-title"><h2>${sectionNames.assignment}</h2></div>
      <div class="card assignment"><div><span class="badge ${task ? '' : 'wait'}" id="task-status">${task ? 'Выполнено в демо' : 'К выполнению'}</span>
        <h3>${g.assignment}</h3><p id="response">${esc(task)}</p></div>
        <button class="btn" data-action="homework">${task ? 'Изменить ответ' : 'Выполнить задание'}</button>
      </div>
    </section>
    <section id="teachers"><div class="section-title"><h2>Преподаватели</h2></div>
      <div class="card faculty-grid">${faculty(g.teachers)}</div>
    </section>
    <section id="questions"><div class="section-title"><h2>Вопросы об обучении</h2></div>
      <div class="card faq">${g.faq.map(([q,a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
      <div class="bottom-actions"><button class="btn outline" data-action="messages">Написать администратору</button>
      <a class="out" target="_blank" rel="noopener noreferrer" href="${g.page}">Программа на сайте школы ${icon('external')}</a></div>
    </section>
    <a class="out back" href="#/">${icon('back')} Моё обучение</a>
  </div>`;
}

let lesson;
function salesExample() {
  const sales = [
    ['09.12', 'Екатеринбург', 15600],
    ['10.12', 'Пермь', 7600],
    ['11.12', 'Екатеринбург', 12400],
    ['12.12', 'Пермь', 9800]
  ];
  return `<div class="mini-report">
    <strong>Продажи за неделю</strong>
    <div role="group" aria-label="Срез по городу">
      ${['Все города', 'Екатеринбург', 'Пермь'].map((city,i) => `<button class="btn outline" data-action="slice" aria-pressed="${i===0}">${city}</button>`).join('')}
    </div>
    <table aria-label="Учебный пример продаж">
      <thead><tr><th>Дата</th><th>Город</th><th>Сумма, ₽</th></tr></thead>
      <tbody>${sales.map(([date,city,sum]) => `<tr data-city="${city}" data-amount="${sum}"><td>${date}</td><td>${city}</td><td>${sum.toLocaleString('ru-RU')}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th colspan="2">Итого</th><td aria-live="polite">${sales.reduce((total,row)=>total+row[2],0).toLocaleString('ru-RU')}</td></tr></tfoot>
    </table>
  </div>`;
}
function sliceReport(button) {
  let total = 0;
  document.querySelectorAll('.mini-report button').forEach(item => item.setAttribute('aria-pressed',String(item===button)));
  document.querySelectorAll('[data-city]').forEach(row => {
    row.hidden = button.textContent !== 'Все города' && row.dataset.city !== button.textContent;
    if (!row.hidden) total += Number(row.dataset.amount);
  });
  $('.mini-report tfoot td').textContent = total.toLocaleString('ru-RU');
}
function coursePage(id, index) {
  const c = courses[id], total = c.lessons.length;
  const rating = index === total;
  const title = rating ? 'Анкета обратной связи' : c.lessons[index][0];
  const value = progress(id);
  lesson = {id, index};
  document.title = title + ' — ' + c.title;
  if (!rating) { state.last[id] = index; save(); }
  return `<div class="shell self-study">
    <a class="out" href="#/">${icon('back')} Моё обучение</a>
    <section class="course-hero self-study-hero free-cover ${id}">
      ${courseTags(id)}<h1>${c.title}</h1>
      <p class="tile-expert">${portrait(c.teacher)}${teachers[c.teacher][0]}</p>
    </section>
    <div class="course-status">Доступ до 24.01.2027 <span>Пройдено <strong id="percent">${value}%</strong></span>
      <progress aria-label="Прогресс курса" max="100" value="${value}"></progress></div>
    <div class="self-study-grid">
      <aside class="card self-study-menu">
        <h2>Уроки курса</h2>
        <nav aria-label="Уроки курса">
          ${[...c.lessons,['Анкета обратной связи']].map(([label],i) =>
            `<a href="${lessonLink(id,i)}" ${index === i ? 'aria-current="page"' : ''}>
              <span class="muted">${i+1}</span><span>${label}</span>
              <span class="completion" ${(i === total ? state.ratings[id] : state.done[id][i]) ? '' : 'hidden'} aria-label="Пройдено">${icon('check')}</span>
            </a>`).join('')}
        </nav>
      </aside>
      <section class="card self-study-lesson" id="lesson">
        <div class="eyebrow muted">${rating ? 'Завершение курса' : `Урок ${index+1} из ${total}`}</div>
        <h2>${title}</h2>
        ${rating ? survey(id) : `
          <div class="player">
            <div class="slide"><span id="slide-label"></span><p id="slide-text"></p></div>
            <div class="controls">
              <button class="plain" data-action="toggle-slides" aria-label="Смотреть пример">${icon('play')}Смотреть пример</button>
              <button class="plain" data-action="prev-slide" aria-label="Предыдущий слайд">${icon('prev')}</button>
              <span id="slide-count"></span>
              <button class="plain" data-action="next-slide" aria-label="Следующий слайд">${icon('next')}</button>
            </div>
          </div>
          <div class="lesson-tools">
            <button class="plain out" data-action="summary">${icon('page')}Конспект урока</button>
            <button class="btn outline" data-action="complete"></button>
          </div>
          <details class="practice"><summary>Практическое задание</summary><p>${c.lessons[index][3]}</p>${id === 'query' && index === 3 ? salesExample() : ''}</details>
          <nav class="step-nav" aria-label="Переход между уроками">
            ${index > 0 ? `<a class="btn outline" href="${lessonLink(id,index-1)}">${icon('back')} Предыдущий урок</a>` : ''}
            <a class="btn" href="${lessonLink(id,index+1)}">${index === total-1 ? 'Перейти к анкете' : 'Следующий урок'} ${icon('right')}</a>
          </nav>`}
      </section>
    </div>
  </div>`;
}
function survey(id) {
  const score = state.ratings[id];
  return `<form id="survey"><fieldset><legend>Насколько полезным оказался курс?</legend>
    <div class="scores">${[1,2,3,4,5].map(n=> `<label><input type="radio" name="score" value="${n}" ${score === n ? 'checked' : ''} required><span>${n}</span></label>`).join('')}</div>
    <p class="muted">1 — совсем не полезен, 5 — очень полезен</p></fieldset>
    <p>Оценка останется только в этой вкладке.</p>
    <button class="btn">${score ? 'Обновить оценку' : 'Сохранить оценку'}</button>
    <a class="out" href="#/">К моему обучению ${icon('right')}</a>
    <p role="status" id="saved-score">${score ? 'Оценка сохранена в демо' : ''}</p>
  </form>`;
}
function paintProgress() {
  const {id,index} = lesson;
  const done = state.done[id][index], value = progress(id);
  $('#percent').textContent = value + '%';
  $('.course-status progress').value = value;
  $('[aria-current] .completion').hidden = !done;
  $('[data-action="complete"]').innerHTML = done ? 'Снять отметку о прохождении' : icon('check') + 'Отметить пройденным';
}
function stopSlides() {
  clearInterval(timer);
  timer = null;
  if ($('[data-action="toggle-slides"]')) showSlide();
}
function showSlide() {
  const {id,index} = lesson;
  const label = ['Ситуация','Пример решения','Попробуйте сами'][player];
  $('#slide-label').textContent = 'Демоурок / ' + label;
  $('#slide-text').textContent = courses[id].lessons[index][player+1];
  $('#slide-count').textContent = (player+1)+' / 3';
  const play = $('[data-action="toggle-slides"]');
  const text = timer ? 'Пауза' : player === 2 ? 'Сначала' : player ? 'Продолжить' : 'Смотреть пример';
  play.innerHTML = icon(timer ? 'pause' : 'play') + text;
  play.setAttribute('aria-label', text);
  $('[data-action="prev-slide"]').disabled = player === 0;
  $('[data-action="next-slide"]').disabled = player === 2;
}
function playSlides() {
  if (timer) { stopSlides(); return; }
  if (player === 2) player = 0;
  timer = setInterval(() => {
    player++;
    if (player === 2) stopSlides();
    else showSlide();
  }, 7500);
  showSlide();
}
function material(title, paragraphs) {
  showDialog(title, `<p class="muted">Демонстрационный материал</p>${paragraphs.map(p=>`<p>${p}</p>`).join('')}
    <button class="btn" data-action="download">Скачать материал</button>`);
  $('[data-action="download"]').onclick = () => download(title.replace(/[?<>:/\\*|"]/g,'')+'.txt',
    [title,'ВЭШ. Материал для демонстрации',...paragraphs].join('\n\n'));
}
function messages() {
  const options = Object.entries(groups).map(([id,g])=> `<option value="${id}" ${id === activeGroup ? 'selected' : ''}>${g.title}</option>`).join('');
  showDialog('Сообщения', `<p class="muted">Демо переписки с администратором. Сообщения видны только в этой вкладке и никуда не отправляются.</p>
    <div class="messages">${state.messages.map(([id,text])=> `<div><small>Иванов Иван / ${esc(groups[id]?.code || '')}</small><p>${esc(text)}</p></div>`).join('')}</div>
    <form id="message"><label class="field">Группа<select name="group">${options}</select></label>
    <label class="field">Сообщение<textarea rows="3" name="text" required maxlength="600" placeholder="Напишите учебный вопрос без личных данных"></textarea></label>
    <button type="submit" class="btn">Добавить в демо</button></form>`);
  $('.messages').scrollTop = $('.messages').scrollHeight;
}
function actions(action,button) {
  const g = groups[activeGroup];
  switch (action) {
    case 'profile':
      showDialog('Иванов Иван', `<p>Демонстрационный кабинет слушателя. У вас открыты две программы и три бесплатных курса.</p>
        <p>${storageAvailable ? 'Изменения сохраняются в этой вкладке до её закрытия.' : 'Изменения сохраняются до перезагрузки страницы.'} Рабочие аккаунты и данные слушателей не меняются.</p>
        <button class="btn" data-action="reset">Сбросить демо</button>`);
      break;
    case 'reset':
      showDialog('Вернуть исходный пример?', '<p>Прогресс курсов вернётся к 0%, 50% и 100%. Ответы, оценки и сообщения из этой демонстрации исчезнут.</p><div class="modal-actions"><button class="btn" data-action="restart">Сбросить и открыть обучение</button><button class="btn outline" data-action="close">Отмена</button></div>');
      break;
    case 'restart':
      state = initialState(); save(); modal.close();
      if (location.hash === '#/') render();
      else location.hash = '#/';
      tell('Исходные данные восстановлены');
      break;
    case 'close': modal.close(); break;
    case 'notifications':
      state.read = true; save(); $('#unread').textContent = '';
      showDialog('Уведомления', `<div class="notifications">
        <a href="#/group/interview"><strong>Опубликовано расписание</strong>Первое занятие по интервью пройдёт 13 января в 18:00 ЕКБ.${icon('right')}</a>
        <a href="#/group/strategy"><strong>Материалы после выпуска</strong>В группе «Стратегия-27.2» доступны материалы занятий.${icon('right')}</a></div>`);
      break;
    case 'messages': messages(); break;
    case 'schedule':
      download(g.code + '.txt', ['ВЭШ. Пример расписания', g.title, g.format, ...g.sessions.map(([day,topic,t]) =>
        [day,activeGroup === 'interview' ? '18:00–21:00 ЕКБ / 16:00–19:00 МСК' : '',topic,t].filter(Boolean).join('\n'))].join('\n\n'));
      break;
    case 'material': {
      const [title,,body] = g.materials[Number(button.dataset.index)];
      material(title,body);
      break;
    }
    case 'homework':
      showDialog('Ответ на задание', `<p>${g.assignment}</p><form id="homework">
        <label class="field">Ваш ответ<textarea name="text" rows="5" required maxlength="1400">${esc(state.homework[activeGroup] || '')}</textarea></label>
        <button type="button" class="out plain" data-action="example">Подставить пример</button>
        <p class="muted">Ответ останется в этой вкладке. Преподаватель его не получит.</p>
        <button class="btn">Сохранить ответ</button></form>`);
      break;
    case 'example': $('#homework textarea').value = g.sample; $('#homework textarea').setCustomValidity(''); break;
    case 'summary': {
      const [title,...body] = courses[lesson.id].lessons[lesson.index];
      material(title,body); break;
    }
    case 'complete': {
      const {id,index} = lesson;
      const done = state.done[id];
      done[index] = !done[index];
      state.last[id] = done[index] ? fallbackIndex(id) : index;
      save(); paintProgress();
      tell(progress(id) === 100 ? 'Курс завершён' : (done[index] ? 'Урок пройден' : 'Отметка снята') + ' — ' + progress(id) + '%');
      break;
    }
    case 'slice': sliceReport(button); break;
    case 'toggle-slides': playSlides(); break;
    case 'prev-slide': player = Math.max(0,player-1); stopSlides(); break;
    case 'next-slide': player = Math.min(2,player+1); stopSlides(); break;
  }
}
modal.addEventListener('close', () => { if (!modal.open) $('#modal-content').replaceChildren(); });
document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  const text = String(data.get('text') || '').trim();
  if (form.querySelector('textarea') && !text) {
    const input = form.querySelector('textarea');
    input.setCustomValidity('Введите текст'); input.reportValidity(); return;
  }
  if (form.id === 'message') {
    state.messages.push([String(data.get('group')),text]);
    state.messages = state.messages.slice(-20);
    save(); messages(); tell('Сообщение добавлено только в демо');
  } else if (form.id === 'homework') {
    state.homework[activeGroup] = text; save(); modal.close();
    $('#task-status').textContent = 'Выполнено в демо';
    $('#task-status').classList.remove('wait');
    $('#response').textContent = text;
    $('[data-action="homework"]').textContent = 'Изменить ответ';
    tell('Ответ сохранён в демо');
  } else if (form.id === 'survey') {
    state.ratings[lesson.id] = Number(data.get('score')); save();
    $('#saved-score').textContent = 'Оценка сохранена в демо';
    $('[aria-current] .completion').hidden = false;
    $('#survey button').textContent = 'Обновить оценку';
  }
});
document.addEventListener('input', event => {
  if (event.target.matches('textarea')) event.target.setCustomValidity('');
});
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button?.dataset.jump) jump(button.dataset.jump);
  if (button?.dataset.action) actions(button.dataset.action,button);
  const link = event.target.closest('a[href^="#/"]');
  if (link) {
    if (modal.open) modal.close();
    if (link.hash === location.hash) {
      event.preventDefault(); jump(lesson ? 'lesson' : 'main');
    }
  }
});
function render() {
  stopSlides();
  modal.close();
  const prior = lesson;
  lesson = null; activeGroup = null;
  const [,type,id,item] = location.hash.split('/');
  if (type === 'group' && Object.hasOwn(groups,id)) {
    main.innerHTML = groupPage(id);
  } else if (type === 'course' && Object.hasOwn(courses,id)) {
    const n = Number(item);
    main.innerHTML = coursePage(id, Number.isInteger(n) && n > 0 && n <= courses[id].lessons.length+1 ? n-1 : fallbackIndex(id));
    if ($('.player')) { player = 0; showSlide(); paintProgress(); }
    const nav = $('.self-study-menu nav'), link = nav.querySelector('[aria-current]');
    nav.scrollTop = link.getBoundingClientRect().top - nav.getBoundingClientRect().top;
  } else {
    main.innerHTML = home();
  }
  $('#unread').textContent = state.read ? '' : '2';
  main.focus({preventScroll:true});
  if (lesson && prior?.id === lesson.id) jump('lesson');
  else window.scrollTo(0,0);
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.addEventListener('hashchange', render);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopSlides(); });
render();
