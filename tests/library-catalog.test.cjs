const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../design-space');

test('palette groups grow from data and retain unknown groups',async()=>{
 const {groupedPalette}=await import('../design-space/library-model.mjs');
 const input=[{id:'a',group:'Дополнительный'},{id:'b',group:'Основной'},{id:'c',group:'Основные'},{id:'d',group:'Продуктовые'},{id:'e'}];
 const groups=groupedPalette(input);
 assert.deepEqual(groups.map(g=>g.name),['Основные','Дополнительные','Продуктовые','Без группы']);
 assert.deepEqual(groups[0].items.map(i=>i.id),['b','c']);
 assert.equal(groups.flatMap(g=>g.items).length,input.length);
});
test('published palette keeps unique IDs, valid HEX and explicit recoloring flags',async()=>{
 const {palette}=await import('../design-space/data.mjs');
 assert.ok(palette.length>0);
 assert.ok(palette.every(c=>/^#[A-F0-9]{6}$/.test(c.hex)));
 assert.equal(new Set(palette.map(c=>c.id)).size,palette.length);
 assert.ok(palette.every(c=>typeof c.recolor==='boolean'));
 assert.ok(palette.every(c=>typeof c.group==='string'));
});
test('pack, topic and search compose; new packs and multiple topics need no UI changes',async()=>{
 const {filterIcons,iconPacks,iconThemes}=await import('../design-space/library-model.mjs');
 const items=[{id:'a',name:'Рост',pack:'Новый пак',topics:['Финансы','Управление']},{id:'b',name:'Книга',pack:'Другой пак',topics:['Обучение']}];
 assert.deepEqual(iconPacks(items),['Новый пак','Другой пак']);
 assert.deepEqual(iconThemes(items,'Новый пак'),['Финансы','Управление']);
 assert.deepEqual(filterIcons(items,{query:'рост',pack:'Новый пак',topic:'Финансы'}).map(i=>i.id),['a']);
 assert.equal(filterIcons(items,{pack:'Другой пак',topic:'Финансы'}).length,0);
 assert.deepEqual(filterIcons(items,{query:'управление'}).map(i=>i.id),['a']);
});
test('published brand pack contains unique local safe SVGs with matching identifiers',async()=>{
 const {icons}=await import('../design-space/data.mjs');
 const brand=icons.filter(i=>i.pack==='Фирменные ВЭШ');
 assert.ok(brand.length>0); assert.equal(new Set(brand.map(i=>i.id)).size,brand.length);
 for(const icon of brand){
  assert.ok(icon.recolor);assert.match(icon.file,/^assets\/icons\/vesh\/icon-\d{2}\.svg$/);
  const svg=fs.readFileSync(path.join(root,icon.file),'utf8');
  assert.match(svg,/viewBox="0 0 280 280"/);
  assert.doesNotMatch(svg,/<(?:script|foreignObject|image|use|style)\b|\son\w+\s*=|(?:href|src)\s*=/i);
 }
 assert.equal(icons.filter(i=>i.example).length,12);
 assert.equal(icons.filter(i=>i.workshopOnly).length,3);
});
test('every family/color/signature combination resolves to its own original SVG',async()=>{
 const {logos}=await import('../design-space/data.mjs');
 const {logoVariant}=await import('../design-space/library-model.mjs');
 const files=[];
 for(const logo of logos)for(const color of ['color','white'])for(const signature of ['signed','plain']){
  const file=logoVariant(logo,{color,signature});files.push(file);
  assert.match(file,new RegExp(logo.id+'-'+color+'-'+signature+'\\.svg$'));
  const svg=fs.readFileSync(path.join(root,file),'utf8');
  assert.match(svg,/<svg\b/);assert.doesNotMatch(svg,/<(?:script|foreignObject)\b|\son\w+\s*=/i);
 }
 assert.equal(new Set(files).size,8);
 assert.equal(logoVariant(logos[0],{color:'unknown'}),logos[0].variants['color-signed']);
});
test('font specimens share text; unavailable licensed files are not linked',async()=>{
 const {fonts,fontSample}=await import('../design-space/library-model.mjs');
 assert.deepEqual(fonts.map(f=>f.id),['lato','roboto','qanelas','handwritten']);
 assert.equal(fontSample,'Идеи обретают форму');
 assert.ok(fonts.slice(0,2).every(f=>f.download.startsWith('https://fonts.google.com/specimen/')));
 assert.equal(fonts[2].download,null);assert.equal(fonts[3].download,null);assert.equal(fonts[3].example,true);
});

test('PNG logo sizes retain viewBox proportions and cap large exports',async()=>{
 const {logoRasterSize}=await import('../design-space/library-model.mjs');
 assert.deepEqual(logoRasterSize('0 0 1090 456'),{width:2180,height:912});
 assert.deepEqual(logoRasterSize('0 0 582.89 340'),{width:1166,height:680});
 const size=logoRasterSize('-10 0 8000 4000');assert.deepEqual(size,{width:4096,height:2048});
 for(const box of ['','0 0 0 4','0 0 -2 3','0 0 Infinity 5','0 0 10','0 0 2 3 4'])assert.throws(()=>logoRasterSize(box));
 assert.throws(()=>logoRasterSize('0 0 4 3',0));
});
