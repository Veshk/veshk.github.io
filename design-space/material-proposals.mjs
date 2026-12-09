const name={key:'name',label:'Название материала',required:true,max:120};
const source={key:'source',label:'Ссылка или путь к файлу',required:true,max:1500,placeholder:'Ссылка на файл, папку или путь на сервере'};
const usage={key:'usage',label:'Применение и комментарий',kind:'textarea',max:1000,placeholder:'Где и как пригодится материал'};
export const proposalForms={
 colors:{label:'Цвета',fields:[{...name,label:'Название цвета'},{key:'hex',label:'HEX',required:true,max:7,placeholder:'#226D8D'},{key:'group',label:'Группа',kind:'select',options:['Основной','Акцентный','Фоновый','Дополнительный'],required:true},{key:'recolor',label:'Можно использовать для перекрашивания иконок',kind:'checkbox'},usage]},
 icons:{label:'Иконки',fields:[{...name,label:'Название иконки или набора'},source,{key:'pack',label:'Коллекция',max:120,placeholder:'Существующая или новая коллекция'},{key:'topics',label:'Тематики',max:250,placeholder:'Например: управление, финансы'},{key:'recolor',label:'Можно перекрашивать',kind:'checkbox'},usage]},
 logos:{label:'Логотипы',fields:[{...name,label:'Название логотипа'},source,{key:'layout',label:'Вид',kind:'select',options:['Полный','Компактный','Другой'],required:true},{key:'color',label:'Цвет',kind:'select',options:['Цветной','Белый','Другой'],required:true},{key:'signature',label:'Есть подпись',kind:'checkbox'},usage]},
 fonts:{label:'Шрифты',fields:[{...name,label:'Название шрифта'},{...source,label:'Ссылка на шрифт или путь к файлу'},{key:'role',label:'Роль',kind:'select',options:['Основной текст','Заголовки','Акцент','Другое'],required:true},{...usage,label:'Применение и ограничения',placeholder:'Где использовать; есть ли ограничения лицензии'}]},
};
export function prepareProposal(type,values){
 const schema=Object.hasOwn(proposalForms,type)?proposalForms[type]:null;if(!schema)throw new TypeError('Неизвестный раздел');
 const normalized={},errors=[];
 for(const field of schema.fields){
  const value=field.kind==='checkbox'?values[field.key]===true||values[field.key]==='on':String(typeof values[field.key]==='string'?values[field.key]:'').trim();normalized[field.key]=value;
  if(field.required&&!value)errors.push('Заполните поле «'+field.label+'».');
  if(field.max&&value.length>field.max)errors.push('Сократите поле «'+field.label+'» до '+field.max+' символов.');
  if(field.options&&value&&!field.options.includes(value))errors.push('Выберите значение поля «'+field.label+'».');
 }
 if(type==='colors'&&normalized.hex){if(!/^#[a-f\d]{6}$/i.test(normalized.hex))errors.push('HEX должен содержать # и шесть символов, например #226D8D.');else normalized.hex=normalized.hex.toUpperCase();}
 if(errors.length)return {ok:false,errors,text:''};
 const lines=['Предложение материала','Раздел: '+schema.label];
 for(const field of schema.fields){const value=normalized[field.key];if(value!==''&&value!==undefined)lines.push(field.label+': '+(typeof value==='boolean'?(value?'Да':'Нет'):value));}
 return {ok:true,errors:[],text:lines.join('\n')};
}
