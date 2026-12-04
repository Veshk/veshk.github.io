const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const load=()=>import('../design-space/workshop-model.mjs');

test('all entities use one library catalog and their Figma backgrounds exist locally',async()=>{
  const {entities,initialProject,effectiveIcon,CARD}=await load();
  const modelUrl=pathToFileURL(path.join(__dirname,'../design-space/workshop-model.mjs'));
  const catalogImport=fs.readFileSync(modelUrl,'utf8').match(/from '([^']+data\.mjs[^']*)'/)[1];
  const {icons}=await import(new URL(catalogImport,modelUrl));
  for(const file of ['app.mjs','workshop.mjs']){
    const source=fs.readFileSync(path.join(__dirname,'../design-space',file),'utf8');
    assert.equal(source.match(/from '([^']+data\.mjs[^']*)'/)[1],catalogImport);
  }
  assert.equal(CARD.width,1197);assert.equal(CARD.height,657);assert.equal(CARD.avatar,190);
  for(const entity of Object.keys(entities)){
    const icon=effectiveIcon({...initialProject(),entity});
    assert.ok(icons.includes(icon));
    const svg=fs.readFileSync(path.join(__dirname,'../design-space',icon.file),'utf8');
    assert.match(svg,/<svg\b/);assert.match(svg,/<path\b/);assert.doesNotMatch(svg,/<script|foreignObject|href=/i);
  }
});
test('title layout shrinks or rejects instead of crossing photo and author slots',async()=>{
  const {entities,initialProject,textLayout}=await load();
  const measure=(text,font)=>text.length*Number(font.match(/([\d.]+)px/)[1])*.53;
  for(const entity of Object.keys(entities))for(const format of ['announcement','recording']){
    const p={...initialProject(),entity,title:'Как превратить идеи в результат'};
    const result=textLayout(p,format,measure);assert.ok(result);
    assert.ok(result.y+result.lines.length*result.lineHeight<=result.bottom+.01);
    assert.equal(textLayout({...p,title:'Н'.repeat(240)},format,measure),null);
  }
  const result=textLayout({...initialProject(),title:'Первая строка\nВторая строка'},'announcement',measure);
  assert.equal(result.lines.length,2);
});
test('announcement requires date, time and transparent cutout; recording does not',async()=>{
  const {initialProject,projectErrors,formatDate}=await load();
  const p={...initialProject(),date:'',time:''};
  assert.deepEqual(projectErrors(p,'recording',{photo:true}),[]);
  const errors=projectErrors(p,'announcement',{photo:true,cutoutTransparent:false});
  assert.ok(errors.some(s=>s.includes('дату')));assert.ok(errors.some(s=>s.includes('время')));assert.ok(errors.some(s=>s.includes('прозрачного')));
  assert.equal(formatDate('2026-02-30'),'');assert.equal(formatDate('2026-12-10'),'10 декабря');
});
test('circular crop covers the entire 190px frame for extreme aspect ratios and positions',async()=>{
  const {coverRect}=await load(),box={x:40,y:414,width:190,height:190};
  for(const [w,h] of [[50,1000],[1000,50],[200,200]])for(const x of [0,50,100])for(const y of [0,50,100]){
    const r=coverRect(w,h,box,1.5,x,y);
    assert.ok(r.x<=box.x&&r.y<=box.y);
    assert.ok(r.x+r.width>=box.x+190-.001&&r.y+r.height>=box.y+190-.001);
    assert.ok(Math.abs(r.width/r.height-w/h)<.0001);
  }
});
test('imported project rejects external photos, invalid ranges and unavailable icons',async()=>{
  const {initialProject,parseProject}=await load();
  const p=initialProject();
  assert.equal(parseProject(JSON.parse(JSON.stringify(p))).title,p.title);
  for(const change of [{portrait:'https://example.test/photo.jpg'},{cutoutZoom:Infinity},{portraitX:-1},{motif:'missing'},{entity:'other'},{entity:'__proto__'},{speaker:'x'.repeat(81)}])assert.throws(()=>parseProject({...p,...change}));
  assert.equal(parseProject({...p,cutoutTransparent:true}).cutoutTransparent,false);
});

test('short Russian words stay with the next word, including a manual break after a preposition',async()=>{
  const {protectShortWords,wrapText}=await load();
  assert.equal(protectShortWords('От идеи к результату'),'От\u00a0идеи к\u00a0результату');
  assert.equal(protectShortWords('И в новой команде'),'И\u00a0в\u00a0новой команде');
  const lines=wrapText('Как говорить о\nновой системе',s=>s.length,18);
  assert.deepEqual(lines,['Как говорить','о\u00a0новой системе']);
  const result=wrapText('Работа в команде и с людьми',s=>s.length,12);
  assert.ok(result.every(line=>!/(?:^| )[вис]$/i.test(line)));
  assert.equal(protectShortWords(protectShortWords('К цели и к росту')),protectShortWords('К цели и к росту'));
});

test('custom entities keep independent palettes and layout and survive draft round-trip; version 1 still opens',async()=>{
  const {initialProject,parseProject,validateCustomEntities,entityTheme,textLayout,portraitBox,badgeInk}=await load();
  const item={id:'custom-12345678',base:'experience',name:'Встречи сообщества',background:'#f2f7fb',accent:'#8d1638',ink:'#18252a',avatar:'#f6f6f6'};
  const p={...initialProject(),entity:item.id,customEntities:validateCustomEntities([item])};
  const restored=parseProject(JSON.parse(JSON.stringify(p))),theme=entityTheme(restored);
  assert.equal(theme.name,item.name);assert.equal(theme.base,'experience');assert.equal(theme.accent,'#8D1638');assert.equal(theme.font,'DesignInter');
  assert.ok(textLayout(restored,'announcement',(s,f)=>s.length*Number(f.match(/([\d.]+)px/)[1])*.5));
  assert.deepEqual(portraitBox(restored),{x:51,y:434,width:190,height:190});
  assert.equal(badgeInk({...restored,customEntities:[{...p.customEntities[0],accent:'#FFFFFF'}]}),'#000000');
  assert.equal(badgeInk({...restored,customEntities:[{...p.customEntities[0],accent:'#000000'}]}),'#FFFFFF');
  const legacy={...initialProject(),version:1};delete legacy.customEntities;
  assert.equal(parseProject(legacy).version,2);assert.deepEqual(parseProject(legacy).customEntities,[]);
  for(const change of [{id:'expert'},{base:'__proto__'},{accent:'red'},{name:''},{name:'Эксперт ВЭШ'}])assert.throws(()=>validateCustomEntities([{...item,...change}]));
  assert.throws(()=>validateCustomEntities([item,item]));
});

test('entity storage persists only validated definitions and tolerates blocked or corrupt browser storage',async()=>{
  const {readEntityCatalog,writeEntityCatalog}=await import('../design-space/entity-store.mjs');
  const {entities}=await load(),memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  const item={...entities.expert,id:'custom-12345678',base:'expert',name:'Новая серия',photo:'private-photo',title:'private-title'};
  assert.equal(writeEntityCatalog(storage,[item]),true);
  const saved=[...memory.values()][0];assert.doesNotMatch(saved,/private-photo|private-title|photo|title/);
  assert.equal(readEntityCatalog(storage)[0].name,'Новая серия');
  assert.equal(writeEntityCatalog(null,[item]),false);assert.deepEqual(readEntityCatalog(null),[]);
  memory.set([...memory.keys()][0],'{broken');assert.deepEqual(readEntityCatalog(storage),[]);
});
test('ZIP headers preserve UTF-8 names, exact bytes and a known CRC32',async()=>{
  const {zipFiles}=await load(),bytes=new TextEncoder().encode('hello'),zip=zipFiles([{name:'анонс.png',bytes},{name:'recording.png',bytes}]);
  const view=new DataView(zip.buffer);assert.equal(view.getUint32(0,true),0x04034b50);
  assert.equal(view.getUint32(14,true),0x3610a686);assert.equal(view.getUint16(6,true),0x800);
  const nameLength=view.getUint16(26,true);assert.equal(new TextDecoder().decode(zip.slice(30,30+nameLength)),'анонс.png');
  assert.deepEqual(zip.slice(30+nameLength,35+nameLength),bytes);
  assert.equal(view.getUint32(zip.length-22,true),0x06054b50);assert.equal(view.getUint16(zip.length-12,true),2);
});
