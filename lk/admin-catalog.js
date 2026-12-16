'use strict';
window.AdminCatalog={init(ctx){
  const esc=ctx.escape;
  const badge=(label,tone='gray')=>`<span class="group-status status-${tone}"><span aria-hidden="true"></span>${esc(label)}</span>`;
  const action=(label,type,id,primary=false)=>`<button class="group-action${primary?' group-action-primary':''}" data-catalog-action="${type}" data-id="${esc(id)}">${label}</button>`;
  const value=id=>document.getElementById(id).value;
  const opts=entries=>entries.map(([id,label])=>`<option value="${esc(id)}">${esc(label)}</option>`).join('');
  const people=opts(Object.entries(ctx.names));
  for(const panel of ['requests','programs']){
    const root=document.getElementById(panel+'-panel'),filters=root.querySelector('.filters'),scroll=root.querySelector('.schedule-scroll');
    const workspace=document.createElement('div');workspace.className='group-workspace';filters.before(workspace);workspace.append(filters);workspace.append(scroll);
    filters.className='group-filters directory-filters';scroll.className='group-grid-scroll';scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label',panel==='requests'?'Таблица заявок':'Таблица программ');scroll.querySelector('table').className='group-grid';
    const bar=document.createElement('div');bar.className='group-toolbar';bar.innerHTML=`<span>${panel==='requests'?'Имя слушателя открывает заявку':'Название открывает карточку программы'}</span><span id="${panel}-count" role="status"></span>`;scroll.before(bar);
  }
  document.getElementById('search').placeholder='Имя, почта, группа или ТЕГ';
  document.querySelector('#requests-panel .group-filters').insertAdjacentHTML('beforeend',`<label class="field">Администратор<select id="request-owner"><option value="">Все администраторы</option><option value="unassigned">Без группы</option>${people}</select></label><label class="field">Обработка<select id="request-scope"><option value="">Все доступные заявки</option><option value="mine">Могу обработать</option></select></label>`);
  document.querySelector('#programs-panel .group-filters').insertAdjacentHTML('beforeend','<label class="field">Группы<select id="program-presence"><option value="">Все программы</option><option value="with">С группами</option><option value="without">Без групп</option></select></label>');
  document.querySelector('#programs-panel .group-filters').insertAdjacentHTML('afterbegin',`<label class="field">Список<select id="program-source-filter"><option value="catalog">Добавленные из каталога школы</option><option value="">Все записи справочника</option></select></label>`);
  document.querySelector('#programs-panel .group-filters').insertAdjacentHTML('beforeend',`<label class="field">Тип программы<select id="program-type-filter"><option value="">Все типы</option>${opts(SchoolPrograms.types.map(t=>[t,SchoolPrograms.typeLabel(t)]))}</select></label><label class="field">Формат<select id="program-format-filter"><option value="">Все форматы</option><option value="онлайн">Онлайн</option><option value="офлайн">Очно</option></select></label>`);
  const students=document.createElement('section');students.id='students-panel';students.hidden=true;document.querySelector('#demo-notice').before(students);
  students.innerHTML=`<div id="student-group-context" class="participant-context" hidden></div><div class="group-workspace"><div class="group-filters"><label class="field">Поиск слушателя<input id="student-search" type="search" placeholder="Имя или почта"></label><label class="field">Группа<select id="student-group"><option value="">Все группы</option></select></label><label class="field">Доступ<select id="student-status"><option value="">Любой статус</option><option value="active">Открыт</option><option value="closed">Завершён</option><option value="scheduled">Ожидает начала</option><option value="waiting">Ожидает одобрения</option><option value="pending">Не открыт</option></select></label><label class="field">Посещения ЛК<select id="student-visits"><option value="">Все слушатели</option><option value="visited">Есть посещения</option><option value="never">Ещё не посещал</option></select></label></div><div class="group-toolbar"><span>Аккаунты слушателей время Екатеринбурга, UTC+5</span><span id="students-count" role="status"></span><button class="btn" type="button" data-student-add>Добавить слушателя</button></div><div class="group-grid-scroll" tabindex="0" role="region" aria-label="Таблица слушателей"><table class="group-grid"><thead></thead><tbody id="students-body"></tbody></table></div></div><p class="group-footnote">Посещения учитываются и при сохранённой авторизации. В демонстрации слушатели и история вымышлены.</p>`;
  const dialog=document.createElement('dialog');dialog.id='student-dialog';dialog.setAttribute('aria-labelledby','student-title');document.body.append(dialog);
  const sorts={requests:{key:'name',dir:1},programs:{key:'title',dir:1},students:{key:'name',dir:1}};
  const head=(kind,columns)=>{const sort=sorts[kind];document.querySelector(`#${kind}-panel thead`).innerHTML='<tr>'+columns.map(([key,label])=>`<th scope="col"${sort.key===key?` aria-sort="${sort.dir===1?'ascending':'descending'}"`:''}>${key?`<button data-directory-sort="${kind}" data-key="${key}">${label}<span aria-hidden="true">${sort.key===key?(sort.dir===1?'↑':'↓'):'↕'}</span></button>`:label}</th>`).join('')+'</tr>';};
  const sorted=(rows,kind)=>rows.sort((a,b)=>String(a[sorts[kind].key]||'').localeCompare(String(b[sorts[kind].key]||''),'ru',{numeric:true})*sorts[kind].dir);
  const count=(kind,n,total)=>document.getElementById(kind+'-count').textContent=`Показано ${n} из ${total}`;
  const empty=n=>`<tr><td class="group-empty" colspan="${n}"><strong>Ничего не найдено</strong><p>Измените поиск или фильтры.</p></td></tr>`;
  function renderPrograms(){
    const all=Object.entries(ctx.programs).map(([id,p])=>({...p,id,count:Object.values(ctx.groups).filter(g=>g.program_id===id).length}));
    const selected=all.filter(p=>!value('program-source-filter')||p.source_id);
    const rows=sorted(selected.filter(p=>(p.title+' '+p.tag).toLocaleLowerCase('ru').includes(value('program-search').trim().toLocaleLowerCase('ru'))&&(!value('program-section-filter')||p.section===value('program-section-filter'))&&(!value('program-type-filter')||p.program_type===value('program-type-filter'))&&(!value('program-format-filter')||(p.formats||[]).includes(value('program-format-filter')))&&(!value('program-presence')||(value('program-presence')==='with'?p.count>0:p.count===0))),'programs');
    head('programs',[['title','Программа'],['program_type','Тип и формат'],['section','Раздел'],['tag','ТЕГ'],['count','Группы'],[null,'Действия']]);count('programs',rows.length,selected.length);
    document.getElementById('programs-body').innerHTML=rows.map(p=>`<tr class="group-data-row"><td><div class="program-name-cell">${SchoolPrograms.coverFor(p)?`<img class="program-cover-thumb" loading="lazy" src="${esc(SchoolPrograms.coverFor(p))}" alt="">`:''}<button class="group-name" data-catalog-action="program-view" data-id="${esc(p.id)}">${esc(p.title)}</button></div></td><td>${esc(SchoolPrograms.typeLabel(p.program_type))}<span class="group-subtitle">${esc((p.formats||[]).map(f=>f==='онлайн'?'Онлайн':'Очно').join(', '))}${p.hours?' '+esc(p.hours)+' ак. ч.':''}</span></td><td>${badge(p.section||'Не указан','purple')}</td><td class="group-code">${esc(p.tag)}</td><td>${action(p.count+' К группам →','program-groups',p.id)}</td><td><div class="group-row-actions">${ctx.senior?`${action('Настройки','program-edit',p.id)}<a class="group-action group-action-primary" href="editor.html?program=${encodeURIComponent(p.id)}&role=${ctx.role}">Шаблон ЛК →</a>`:'<span class="group-readonly">Только просмотр</span>'}</div></td></tr>`).join('')||empty(6);
  }
  function renderRequests(){
    const all=ctx.state.requests.filter(r=>r.group||ctx.state.reviewers.includes(ctx.role));
    const rows=sorted(all.filter(r=>[r.name,r.email,ctx.groups[r.group]?.name,ctx.groups[r.group]?.code].join(' ').toLocaleLowerCase('ru').includes(value('search').trim().toLocaleLowerCase('ru'))&&(value('filter')==='all'||r.status===value('filter'))&&(!value('request-owner')||(value('request-owner')==='unassigned'?!r.group:ctx.groups[r.group]?.id===value('request-owner')))&&(!value('request-scope')||ctx.canReview(r))),'requests');
    head('requests',[['name','Слушатель'],[null,'Группа'],['status','Статус'],[null,'Действия']]);count('requests',rows.length,all.length);
    document.getElementById('requests-body').innerHTML=rows.map(r=>`<tr class="group-data-row"><td><button class="group-name" data-catalog-action="details" data-id="${r.id}">${esc(r.name)}</button><span class="group-subtitle">${esc(r.email)}</span></td><td>${r.group?`<button class="group-name" data-catalog-action="group-view" data-id="${esc(r.group)}">${esc(ctx.groups[r.group]?.name)}</button><span class="group-subtitle">${esc(ctx.groups[r.group]?.code)} ${esc(ctx.groups[r.group]?.owner||'Администратор не назначен')}</span>`:'Группа не выбрана'}</td><td>${badge(ctx.labels[r.status],{pending:'amber',approved:'green',rejected:'rose'}[r.status])}${!ctx.canReview(r)?'<small class="group-readonly">Только просмотр</small>':''}</td><td><div class="group-row-actions">${action('Открыть заявку','details',r.id,true)}</div></td></tr>`).join('')||empty(4);
  }
  const directory=StudentDirectory.create({groups:ctx.groups,sampleGroups:window.PortalDirectorySamples.groups,requests:ctx.state.requests,closes:ctx.closes,accesses:ctx.state.studentAccess||={},names:ctx.state.studentNames||={},isSenior:ctx.senior,canManageGroup:ctx.canEditGroup,canReviewUnassigned:ctx.state.reviewers.includes(ctx.role),staffEmails:Object.values(ctx.staff).map(p=>p.email),canViewRequest:r=>!!r.group||ctx.state.reviewers.includes(ctx.role)});
  const date=v=>v?new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Yekaterinburg',dateStyle:'short',timeStyle:'short'}).format(new Date(v)):'Ещё не посещал';
  const studentRows=directory.rows;
  const addDialog=document.createElement('dialog');addDialog.setAttribute('aria-labelledby','add-student-title');document.body.append(addDialog);
  const openAddStudent=(groupId=document.getElementById('student-group').value)=>{
    if(groupId&&!ctx.canEditGroup(groupId))return;
    addDialog.innerHTML=`<form><button type="button" class="dialog-close" aria-label="Закрыть" data-cancel>×</button><h2 id="add-student-title">Добавить слушателя</h2><p>Если аккаунт с такой почтой уже есть, используем его</p><label class="field">ФИО<input name="name" required maxlength="190"></label><label class="field">Почта для входа<input name="email" type="email" required maxlength="190"></label><label class="field">Группа<select name="group">${ctx.state.reviewers.includes(ctx.role)?'<option value="">Группа пока не выбрана</option>':''}${opts(Object.entries(ctx.groups).filter(([id])=>ctx.canEditGroup(id)).map(([id,g])=>[id,g.code+' — '+g.name]))}</select></label><label class="field">Доступ<select name="mode"><option value="pending">Создать заявку — доступ пока закрыт</option><option value="approved">Зачислить в группу и открыть доступ</option></select></label><label class="check" data-mail-option hidden><input name="send_email" type="checkbox" checked>Отправить письмо о доступе</label><p class="form-note" data-mail-kind hidden>Первый вход: «Создать пароль». Ссылка действует 3 дня (72 часа)</p><p class="form-note">Прототип — данные сохраняются только в браузере, письма не отправляются</p><p data-error role="alert"></p><div class="dialog-actions"><button type="button" class="btn outline" data-cancel>Отмена</button><button class="btn">Добавить слушателя</button></div></form>`;
    const form=addDialog.querySelector('form');
    if(groupId){form.elements.group.value=groupId;form.elements.group.disabled=true;}
    const update=()=>{const active=form.elements.mode.value==='approved';form.querySelector('[data-mail-option]').hidden=!active;form.querySelector('[data-mail-kind]').hidden=!active;const existing=studentRows().find(p=>p.email.toLowerCase()===form.elements.email.value.trim().toLowerCase()&&p.groups.length);form.querySelector('[data-mail-kind]').textContent=existing?'Доступ открыт — письмо со входом по действующему паролю':'Первый вход: «Создать пароль». Ссылка действует 3 дня (72 часа)';};
    form.addEventListener('input',update);
    form.querySelectorAll('[data-cancel]').forEach(button=>button.addEventListener('click',()=>addDialog.close()));
    form.addEventListener('submit',event=>{event.preventDefault();try{const values=Object.fromEntries(new FormData(form));if(groupId)values.group=groupId;const row=directory.add(values);if(values.mode==='approved')row.send_email=!!values.send_email;ctx.save();addDialog.close();renderStudents();renderRequests();document.getElementById('pending-count').textContent=ctx.state.requests.filter(r=>r.status==='pending').length;}catch(error){form.querySelector('[data-error]').textContent=error.message;}});
    addDialog.showModal();
  };
  students.querySelector('[data-student-add]').addEventListener('click',()=>openAddStudent());
  const groupContext=document.getElementById('student-group-context');
  groupContext.addEventListener('click',e=>{if(e.target.closest('[data-participants-back]'))ctx.showGroups();});
  function selectGroup(id){
    ['student-search','student-status','student-visits'].forEach(key=>document.getElementById(key).value='');
    renderStudents();document.getElementById('student-group').value=id;renderStudents();
  }
  function renderStudents(){
    const select=document.getElementById('student-group'),selected=select.value;select.innerHTML='<option value="">Все группы</option>'+opts(Object.entries(ctx.groups).map(([id,g])=>[id,g.code]));select.value=selected;
    const groupId=select.value,group=ctx.groups[groupId];
    students.querySelector('[data-student-add]').hidden=!!groupId&&!ctx.canEditGroup(groupId);
    const all=studentRows().filter(p=>!groupId||directory.belongsTo(p,groupId)).map(p=>({...p,status:directory.statusFor(p,groupId)})),rows=sorted(all.filter(p=>(p.name+' '+p.email).toLocaleLowerCase('ru').includes(value('student-search').trim().toLocaleLowerCase('ru'))&&(!value('student-group')||directory.belongsTo(p,value('student-group')))&&(!value('student-status')||(value('student-status')==='waiting'?p.pendingApplications.some(r=>!groupId||r.group===groupId):p.status===value('student-status')))&&(!value('student-visits')||(value('student-visits')==='never'?!p.last:!!p.last))),'students');
    groupContext.hidden=!group;
    groupContext.innerHTML=group?`<button class="text-button" data-participants-back>← К группам</button><h2 tabindex="-1">Участники группы «${esc(group.name)}»</h2><p>${esc(group.code)} Зачислено: <strong>${directory.participants(groupId).length}</strong> Ожидают одобрения: <strong>${directory.applicants(groupId).length}</strong></p><p class="form-note">Зачисленные слушатели и ожидающие одобрения. Заявка сама по себе не открывает доступ к обучению.</p>`:'';
    if(new URLSearchParams(location.search).get('panel')==='students'){const url=new URL(location.href);if(groupId)url.searchParams.set('group',groupId);else url.searchParams.delete('group');history.replaceState(null,'',url);}
    head('students',[['name','Слушатель'],[null,'Email'],['status','Доступ'],[null,'Группы и заявки'],['last','Последний визит в ЛК'],[null,'Действия']]);count('students',rows.length,all.length);
    document.getElementById('students-body').innerHTML=rows.map(p=>`<tr class="group-data-row"><td><button class="group-name" data-catalog-action="student-view" data-id="${p.id}">${esc(p.name)}</button></td><td>${p.email?`<button type="button" class="student-copy-email" title="Скопировать email" aria-label="Скопировать email ${esc(p.email)}"><span>${esc(p.email)}</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="8" y="8" width="12" height="14" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V4a2 2 0 0 1 2-2h10a1 1 0 0 1 1 1v2"/></svg></button><span class="student-copy-status" role="status"></span>`:'Нет адреса'}</td><td>${badge({active:'Открыт',scheduled:'Ожидает начала',closed:'Завершён',pending:'Не открыт',waiting:'Ожидает одобрения'}[p.status],{active:'green',scheduled:'amber',closed:'gray',pending:'amber',waiting:'amber'}[p.status])}</td><td>${p.groups.map(id=>`<button class="group-name" data-catalog-action="group-view" data-id="${esc(id)}">${esc(ctx.groups[id]?.code)}</button>`).join('<br>')||(!p.pendingApplications.length?'<span class="group-unset">Нет доступа к группам</span>':'')}${p.pendingApplications.map(r=>`<div class="student-pending-group">${r.group?`<button class="group-name" data-catalog-action="group-view" data-id="${esc(r.group)}">${esc(ctx.groups[r.group]?.code||r.group)}</button>`:'Группа не выбрана'}${badge('Ожидает одобрения','amber')}</div>`).join('')}</td><td>${date(p.last)}</td><td>${action('Карточка слушателя','student-view',p.id)}</td></tr>`).join('')||(group&&!all.length?'<tr><td class="group-empty" colspan="6"><strong>В группе пока нет участников</strong><p>Здесь появятся заявки в группу и зачисленные слушатели.</p></td></tr>':empty(6));
  }
  document.getElementById('students-body').addEventListener('click',async event=>{
    const button=event.target.closest('.student-copy-email');
    if(!button)return;
    const status=button.nextElementSibling;
    try {
      await navigator.clipboard.writeText(button.querySelector('span').textContent);
      status.textContent='Email скопирован';
    } catch {
      status.textContent='Скопируйте адрес вручную';
    }
    setTimeout(()=>{status.textContent='';},2500);
  });
  const courseModule=()=>import('./student-learning-access.mjs?v=20261126-student-access-1');
  async function openLearningAccess(person,target=''){
    const module=await courseModule(),state=module.readCourses();
    const localDay=value=>value?new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Yekaterinburg'}).format(new Date(value)):'';
    const existing=module.courseAccesses(state,person.email);
    dialog.close();
    dialog.innerHTML=`<form><button type="button" class="dialog-close" aria-label="Закрыть" data-access-cancel>×</button><h2 id="student-title">Доступ к обучению</h2><p>${esc(person.name)} — ${esc(person.email)}</p><label class="field">Программа или курс<select name="target" required><option value="">Выберите обучение</option><optgroup label="Программы обучения">${opts(Object.entries(ctx.groups).filter(([id])=>ctx.canEditGroup(id)).map(([id,g])=>['group:'+id,g.name+' — '+g.code]))}</optgroup>${ctx.senior?`<optgroup label="Бесплатные и платные курсы">${opts(module.courses.map(c=>['course:'+c.id,c.title+' — '+(module.isPaidCourse(c)?'Платный курс':'Бесплатный курс')]))}</optgroup>`:''}</select></label><label class="field">Доступ с<input type="date" name="from" required></label><label class="field">Доступ по включительно<input type="date" name="until" required min="${new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Yekaterinburg'}).format(new Date())}"></label><p class="form-note">Индивидуальный период: с начала первого дня до конца последнего, по Екатеринбургу. Письмо не отправляется.</p><p class="form-note">Демонстрация: изменения сохраняются только в этом браузере.</p><p role="alert" data-access-error></p><div class="dialog-actions"><button type="button" class="btn outline" data-access-cancel>Отмена</button><button class="btn">Сохранить доступ</button></div></form>`;
    const form=dialog.querySelector('form');
    const select=form.elements.target,until=form.elements.until,from=form.elements.from;from.value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Yekaterinburg'}).format(new Date());
    const suggest=()=>{const [kind,id]=select.value.split(':');from.value=(kind==='group'?directory.fromFor(person,id):localDay(existing.find(e=>e.courseId===id)?.start))||new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Yekaterinburg'}).format(new Date());until.value=kind==='group'?directory.untilFor(person,id):localDay(existing.find(e=>e.courseId===id)?.until)||new Date(Date.now()+30*86400000).toISOString().slice(0,10);};
    select.onchange=suggest;if(target){select.value=target;suggest();}
    form.querySelectorAll('[data-access-cancel]').forEach(b=>b.onclick=()=>{dialog.close();openStudent(person.id);});
    form.onsubmit=e=>{e.preventDefault();try{const [kind,id]=select.value.split(':');if(kind==='group'){directory.grant(person.id,id,until.value,from.value);ctx.save();}else{const fresh=module.readCourses();module.grantCourse(fresh,person,id,until.value,ctx.senior,new Date().toISOString(),from.value);module.writeCourses(fresh);}dialog.close();renderStudents();renderRequests();openStudent(person.id);}catch(error){form.querySelector('[data-access-error]').textContent=error.message;}};
    dialog.showModal();
  }
  function editStudentName(person) {
    const heading=dialog.querySelector('#student-title');
    const form=document.createElement('form');
    form.innerHTML=`<label class="field">ФИО<input name="name" value="${esc(person.name)}" required maxlength="190" autocomplete="name"></label><p data-name-error role="alert"></p><div class="dialog-actions"><button class="btn" type="submit">Сохранить ФИО</button><button class="btn outline" type="button" data-name-cancel>Отмена</button></div>`;
    dialog.querySelector('[data-edit-name]').hidden=true;
    heading.after(form);
    form.querySelector('[data-name-cancel]').onclick=()=>openStudent(person.id);
    form.onsubmit=event=>{
      event.preventDefault();
      try {
        directory.rename(person.id,form.elements.name.value,person.name);
        ctx.save();renderStudents();renderRequests();openStudent(person.id);
      } catch(error) { form.querySelector('[data-name-error]').textContent=error.message; }
    };
    form.elements.name.focus();
  }
  async function openStudent(id){
    const p=studentRows().find(p=>p.id===id);if(!p)return;
    const module=await courseModule(),courseState=module.readCourses(),accesses=module.courseAccesses(courseState,p.email);
    dialog.innerHTML=`<button class="dialog-close" type="button" aria-label="Закрыть">×</button><h2 id="student-title">${esc(p.name)}</h2><p>${esc(p.email)}</p><p><a class="btn outline" href="courses.html?as_student=${encodeURIComponent(p.id)}&role=${ctx.senior?'senior':ctx.role}" target="_blank" rel="noopener">Открыть ЛК слушателя ↗</a></p><button class="btn" data-open-learning>Открыть доступ к обучению</button><h3>Группы и доступ</h3>${p.groups.length?p.groups.map(id=>`<p>${esc(ctx.groups[id]?.name)}<br><span class="group-subtitle">${esc(ctx.groups[id]?.code)} ${directory.fromFor(p,id)?'доступ с '+esc(directory.fromFor(p,id))+' по':'доступ по'} ${esc(directory.untilFor(p,id))} включительно</span>${ctx.canEditGroup(id)?`<br><button class="btn outline" data-edit-learning="group:${esc(id)}">Изменить период доступа</button>`:''}</p>`).join(''):'<p>Доступ к группам ещё не открыт.</p>'}${p.pendingApplications.length?`<h3>Ожидающие заявки</h3>${p.pendingApplications.map(r=>`<p>${esc(ctx.groups[r.group]?.name||'Группа не выбрана')} ${esc(ctx.groups[r.group]?.code||'')}<br>${badge('Ожидает одобрения','amber')} ${action('Перейти к заявке →','details',r.id)}</p>`).join('')}`:''}<h3>Бесплатные и платные курсы</h3>${accesses.length?accesses.map(e=>`<p>${esc(module.courses.find(c=>c.id===e.courseId)?.title)}<br>Доступ с ${esc(new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Yekaterinburg'}).format(new Date(e.start)))} по ${esc(new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Yekaterinburg'}).format(new Date(e.until)))} включительно${ctx.senior?`<br><button class="btn outline" data-edit-learning="course:${esc(e.courseId)}">Изменить период доступа</button>`:''}</p>`).join(''):'<p>Зачислений на курсы пока нет.</p>'}<h3>История посещений в ЛК</h3><p class="form-note">Открытия страниц Екатеринбург, UTC+5. История в демо вымышленная.</p>${p.visits.length?`<table class="group-grid"><thead><tr><th>Дата и время</th><th>Открытая страница</th></tr></thead><tbody>${p.visits.map(v=>`<tr><td>${date(v)}</td><td>Моё обучение</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Посещений пока нет.</div>'}<div class="dialog-actions"><button class="btn outline" data-student-close>Закрыть</button></div>`;
    if(directory.canRename(p)){
      const edit=document.createElement('button');edit.type='button';edit.className='btn outline';edit.dataset.editName='';edit.textContent='Изменить ФИО';
      dialog.querySelector('#student-title').after(edit);edit.onclick=()=>editStudentName(p);
    }
    dialog.querySelector('[data-open-learning]').onclick=()=>openLearningAccess(p);
    dialog.querySelectorAll('[data-edit-learning]').forEach(b=>b.onclick=()=>openLearningAccess(p,b.dataset.editLearning));
    if(ctx.canNotify?.(p)){const b=document.createElement('button');b.className='btn outline';b.textContent='Написать уведомление';dialog.querySelector('h3').before(b);b.onclick=()=>{dialog.close();ctx.composePersonal(p);};const h=document.createElement('a');h.className='btn outline';h.textContent='История уведомлений';h.href='admin.html?role='+encodeURIComponent(ctx.role)+'&panel=personalNotifications&history_student='+encodeURIComponent(p.id);b.after(h);}
    dialog.querySelectorAll('.dialog-close,[data-student-close]').forEach(b=>b.onclick=()=>dialog.close());dialog.showModal();
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-catalog-action]');if(!b)return;const type=b.dataset.catalogAction,id=b.dataset.id;
    if(type==='student-view')openStudent(id);else if(type==='program-groups')ctx.openGroups('',id);else {if(dialog.open)dialog.close();ctx.open(type,['details','approve','assign','reject','mail'].includes(type)?Number(id):id);}
  });
  const renders={requests:renderRequests,programs:renderPrograms,students:renderStudents};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-directory-sort]');if(!b)return;const kind=b.dataset.directorySort,s=sorts[kind],key=b.dataset.key;s.dir=s.key===key?-s.dir:1;s.key=key;renders[kind]();});
  ['request-owner','request-scope'].forEach(id=>document.getElementById(id).onchange=renderRequests);
  document.getElementById('program-presence').onchange=renderPrograms;
  ['program-source-filter','program-type-filter','program-format-filter'].forEach(id=>document.getElementById(id).onchange=renderPrograms);
  ['student-search','student-group','student-status','student-visits'].forEach(id=>document.getElementById(id).addEventListener(id==='student-search'?'input':'change',renderStudents));
  return {renderPrograms,renderRequests,renderStudents,selectGroup,openAddStudent,participantCount:id=>directory.participants(id).length,pendingCount:id=>directory.applicants(id).length};
}};
