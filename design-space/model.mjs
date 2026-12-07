export function validHex(value) { return /^#[\da-f]{6}$/i.test(value); }
export function escapeHtml(value='') { return String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
export function normalize(value='') { return String(value).toLocaleLowerCase('ru').replace(/ё/g,'е').trim(); }
export function matches(item, query) {
  const haystack=normalize([item.name,item.hex,item.usage,item.description,item.group,item.pack,...(item.topics||[]),...(item.tags||[])].filter(Boolean).join(' '));
  return normalize(query).split(/\s+/).filter(Boolean).every(word=>haystack.includes(word));
}
export function iconSvg(icon,color='#226D8D',size=24) {
  if(!icon.body)throw new TypeError('Для файловой иконки используйте resolveIconSvg');
  if (!validHex(color)) throw new TypeError('Некорректный цвет');
  if (!Number.isInteger(size)||size<1||size>4096) throw new TypeError('Некорректный размер');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color.toUpperCase()}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icon.body}</svg>`;
}
export function routeFromHash(hash='') {
  const [path,query='']=hash.replace(/^#/,'').split('?');
  const [section='home',type='all']=path.split('/');
  const page=['home','library','workshop','knowledge','about','technical'].includes(section)?section:'home';
  const topics={about:['idea','services','usage','roadmap'],technical:['architecture','catalog','publication','development','operations','migration']};
  return {page,tool:page==='workshop'&&type==='masterclass'?'masterclass':'',type:['all','icons','colors','logos','fonts'].includes(type)?type:'all',topic:topics[page]?.includes(type)?type:'',query:new URLSearchParams(query).get('q')||''};
}
export function wrapLines(text,measure,maxWidth,maxLines=5) {
  const words=String(text).trim().split(/\s+/).filter(Boolean),lines=[];
  let line='';
  for (const word of words) {
    if (measure(word)>maxWidth) return null;
    const next=line?`${line} ${word}`:word;
    if (measure(next)>maxWidth) {lines.push(line);line=word;} else line=next;
  }
  if (line) lines.push(line);
  return lines.length&&lines.length<=maxLines?lines:null;
}
