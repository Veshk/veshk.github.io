'use strict';
(() => {
  const cards = new Map();
  const courseDialog = document.querySelector('#course-dialog');
  const programDialog = document.querySelector('#program-dialog');
  const list = document.querySelector('#lesson-list');
  let activeCourse = null;
  const corporateForm = document.querySelector('#corporate-form');
  const corporateSubmit = document.querySelector('#corporate-submit');
  const corporateResult = document.querySelector('#corporate-result');
  if (corporateForm && corporateSubmit && corporateResult) {
    corporateSubmit.disabled = false;
    corporateForm.addEventListener('submit', event => event.preventDefault());
    corporateSubmit.addEventListener('click', () => {
      if (corporateForm.reportValidity()) corporateResult.hidden = false;
    });
    corporateForm.addEventListener('input', () => { corporateResult.hidden = true; });
  }
  document.querySelectorAll('[data-course]').forEach(card => {
    const total = Number(card.dataset.total);
    const initial = Number(card.dataset.completed);
    cards.set(card.dataset.course, {
      card, total, initial,
      title: card.querySelector('.course-title').textContent,
      completed: Array.from({length: total}, (_, index) => index < initial)
    });
  });
  function renderProgress(course) {
    const done = course.completed.filter(Boolean).length;
    const percent = Math.round(done / course.total * 100);
    const label = `Пройдено ${done} из ${course.total} уроков`;
    const action = done === 0 ? 'Начать курс' : done === course.total ? 'Открыть курс' : 'Продолжить';
    course.card.querySelector('.lesson-count').textContent = label;
    course.card.querySelector('.percent').textContent = `${percent}%`;
    const progress = course.card.querySelector('progress');
    progress.value = percent;
    progress.textContent = `${percent}%`;
    course.card.querySelector('.action-label').textContent = action;
    course.card.querySelector('[data-open-course]').setAttribute('aria-label', `${action}: ${course.title}`);
    document.querySelector('#dialog-count').textContent = label;
    document.querySelector('#dialog-percent').textContent = `${percent}%`;
    document.querySelector('#dialog-progress').value = percent;
    document.querySelector('#dialog-progress').textContent = `${percent}%`;
  }
  function renderLessons(course) {
    list.replaceChildren();
    course.completed.forEach((done, index) => {
      const item = document.createElement('li');
      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = done;
      const title = document.createElement('span');
      title.textContent = `Урок ${index + 1}. ${index === 0 ? 'Введение' : index === course.total - 1 ? 'Итоги и самостоятельная работа' : 'Учебный материал'}`;
      checkbox.addEventListener('change', () => {
        course.completed[index] = checkbox.checked;
        renderProgress(course);
      });
      label.append(checkbox, title);
      item.append(label);
      list.append(item);
    });
  }
  document.querySelectorAll('[data-open-course]').forEach(button => {
    button.addEventListener('click', () => {
      activeCourse = cards.get(button.dataset.openCourse);
      document.querySelector('#course-dialog-title').textContent = activeCourse.title;
      renderProgress(activeCourse);
      renderLessons(activeCourse);
      courseDialog.showModal();
    });
  });
  document.querySelector('#reset-course').addEventListener('click', () => {
    if (!activeCourse) return;
    activeCourse.completed = activeCourse.completed.map((_, index) => index < activeCourse.initial);
    renderProgress(activeCourse);
    renderLessons(activeCourse);
  });
  document.querySelectorAll('[data-open-program]').forEach(button => {
    button.addEventListener('click', () => {
      const card = button.closest('[data-program]');
      document.querySelector('#program-dialog-title').textContent = card.querySelector('.course-title').textContent;
      const summary = document.querySelector('#program-summary');
      summary.replaceChildren();
      [['Формат', card.querySelector('.program-format').textContent], ['Обучение', card.querySelector('.program-state').textContent], ['Начало обучения', card.querySelector('time').textContent]].forEach(([name, value]) => {
        const row = document.createElement('div');
        const term = document.createElement('dt');
        const description = document.createElement('dd');
        term.textContent = name;
        description.textContent = value;
        row.append(term, description);
        summary.append(row);
      });
      programDialog.showModal();
    });
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  });
})();
