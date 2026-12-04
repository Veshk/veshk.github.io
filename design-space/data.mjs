// Public, hand-curated demonstration data. No live integrations or personal data.
export const palette = [
  {id:'deep',name:'Тёмная основа',hex:'#0E394B',group:'Основные',usage:'Заголовки и тёмные подложки'},
  {id:'blue',name:'Основной синий',hex:'#226D8D',group:'Основные',usage:'Ссылки и графические акценты'},
  {id:'sky',name:'Голубой',hex:'#6BA6C0',group:'Дополнительные',usage:'Крупные элементы и иллюстрации'},
  {id:'burgundy',name:'Бордовый акцент',hex:'#8D1638',group:'Акцентные',usage:'Смысловые акценты в композиции'},
  {id:'paper',name:'Светлый фон',hex:'#F2F7FB',group:'Фоновые',usage:'Спокойные фоны и подложки'},
];
// Simple demo line icons, authored for this prototype; not an approved brand set.
export const icons = [
  {id:'book',name:'Обучение',tags:['книга','знания','учёба','образование'],body:'<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z"/><path d="M12 6v14"/>'},
  {id:'calendar',name:'Календарь',tags:['дата','встреча','событие','расписание'],body:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 5h2m4 0h2"/>'},
  {id:'idea',name:'Идея',tags:['лампочка','решение','мысль','свет'],body:'<path d="M8 15c-1-1-3-3-3-6a7 7 0 0 1 14 0c0 3-2 5-3 6v2H8v-2Zm1 6h6m-3-4v-5m-3-2 3 2 3-2"/>'},
  {id:'dialogue',name:'Обсуждение',tags:['чат','разговор','команда','сообщение'],body:'<path d="M21 11a8 8 0 0 1-8 8H8l-5 3V11a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z"/><path d="M8 10h8m-8 4h5"/>'},
  {id:'goal',name:'Цель',tags:['мишень','результат','задача','фокус'],body:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'},
  {id:'chart',name:'Рост',tags:['график','аналитика','развитие','результат'],body:'<path d="M3 3v18h18M7 16l5-5 4 2 5-7m-5 0h5v5"/>'},
  {id:'folder',name:'Материалы',tags:['папка','файл','документы','библиотека'],body:'<path d="M3 8V5a2 2 0 0 1 2-2h5l3 4h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Zm0 2h18"/>'},
  {id:'team',name:'Команда',tags:['люди','коллеги','группа','сотрудники'],body:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m1-17a3 3 0 0 1 0 6m2 4c2 1 3 3 3 5v2"/>'},
  {id:'play',name:'Видеозапись',tags:['видео','вебинар','просмотр','запись'],body:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m10 8 6 4-6 4V8Z"/>'},
  {id:'check',name:'Готово',tags:['галочка','проверка','согласование','успех'],body:'<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>'},
  {id:'briefcase',name:'Практика',tags:['работа','портфель','проект','бизнес'],body:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12c6 3 12 3 18 0m-9 0v4"/>'},
  {id:'star',name:'Избранное',tags:['звезда','качество','важное','оценка'],body:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>'},
  {id:'vesh-arcs',name:'Дуги ВЭШ',tags:['мотив','фон','эксперт','дуги'],file:'assets/workshop/expert.svg',native:{width:614.198,height:614.198,x:715.9,y:55.9,rotation:0},sourceOpacity:.05},
  {id:'vesh-ribbons',name:'Ленты ВЭШ',tags:['мотив','фон','опыт','ленты'],file:'assets/workshop/experience.svg',native:{width:691.608,height:451.605,x:1041.8025,y:325.196,rotation:-90},sourceOpacity:.1},
  {id:'vesh-rays',name:'Лучи ВЭШ',tags:['мотив','фон','партнеры','лучи'],file:'assets/workshop/partner.svg',native:{width:765,height:724.825,x:699,y:-14,rotation:0},sourceOpacity:.1},
];
export const logos = [
  {id:'full',name:'Горизонтальный с подписью',file:'assets/logo-full.png',format:'PNG',usage:'Для презентаций, документов и обложек.',tags:['логотип','лого','горизонтальный','подпись','документ']},
  {id:'stacked',name:'Компактный с подписью',file:'assets/logo-stacked.png',format:'PNG',usage:'Для небольших и вертикальных форматов.',tags:['логотип','лого','компактный','социальные сети']},
];
export const articles = [
  {id:'color',name:'Цвет задаёт иерархию',label:'Цвет и акценты',description:'Как выделить главное и сохранить спокойствие в композиции.',className:'article-color'},
  {id:'logo',name:'Узнаваемость в деталях',label:'Работа с логотипом',description:'Пропорции, свободное поле и фон для знака ВЭШ.',className:'article-logo'},
  {id:'type',name:'Текст, который легко читать',label:'Типографика',description:'Заголовок, основной текст и паузы между ними.',className:'article-type'},
];
