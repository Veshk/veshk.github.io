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
  for(const change of [{portrait:'https://example.test/photo.jpg'},{cutoutZoom:Infinity},{portraitX:-1},{motif:'missing'},{entity:'other'},{speaker:'x'.repeat(81)}])assert.throws(()=>parseProject({...p,...change}));
  assert.equal(parseProject({...p,cutoutTransparent:true}).cutoutTransparent,false);
});
test('ZIP headers preserve UTF-8 names, exact bytes and a known CRC32',async()=>{
  const {zipFiles}=await load(),bytes=new TextEncoder().encode('hello'),zip=zipFiles([{name:'анонс.png',bytes},{name:'recording.png',bytes}]);
  const view=new DataView(zip.buffer);assert.equal(view.getUint32(0,true),0x04034b50);
  assert.equal(view.getUint32(14,true),0x3610a686);assert.equal(view.getUint16(6,true),0x800);
  const nameLength=view.getUint16(26,true);assert.equal(new TextDecoder().decode(zip.slice(30,30+nameLength)),'анонс.png');
  assert.deepEqual(zip.slice(30+nameLength,35+nameLength),bytes);
  assert.equal(view.getUint32(zip.length-22,true),0x06054b50);assert.equal(view.getUint16(zip.length-12,true),2);
});
