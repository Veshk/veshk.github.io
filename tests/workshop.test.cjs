const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const load=()=>import('../design-space/workshop-model.mjs');

test('masterclass package has nine exact formats and distinct downloadable names',async()=>{
  const {CARD_FORMATS,cardFileName}=await load();
  assert.deepEqual(Object.values(CARD_FORMATS).map(({width,height})=>[width,height]),[[1197,657],[1197,657],[2560,1440],[1920,859],[1920,818],[1080,1350],[1080,1080],[1080,1920],[400,160]]);
  const filenames=Object.keys(CARD_FORMATS).map(id=>cardFileName(id,'Тема МК'));
  assert.equal(new Set(filenames).size,9);
  assert.ok(filenames.every(name=>name.endsWith('Тема МК.png')));
  assert.notEqual(cardFileName('both','Тема МК'),cardFileName('all','Тема МК'));
});

test('social formats validate their own required fields and reject text that will not fit',async()=>{
  const {SOCIAL_FORMATS,initialProject}=await load();
  const {socialPlan,socialPhotoRect}=await import('../design-space/social-cards.mjs');
  const measure=(text,font)=>Array.from(text).length*Number(font.match(/([\d.]+)px/)[1])*.52;
  const p={...initialProject(),cutoutTransparent:true,speakerDescription:'Эксперт по развитию команд.'};
  for(const [id,card] of Object.entries(SOCIAL_FORMATS)){
    const result=socialPlan(p,id,measure);
    assert.deepEqual(result.errors,[],id);
    const photo=socialPhotoRect(500,700,card,result.spec.photo,1.4,100);
    assert.ok(Math.abs(photo.y+photo.height-card.height)<.001,id);
    assert.ok(Math.abs(photo.width/photo.height-500/700)<.001,id);
    assert.ok(socialPlan({...p,title:'Я'.repeat(240)},id,measure).errors.length,id);
  }
  const missing={...p,date:'',time:'',overline:'',eventFormat:'',speakerDescription:'Я'.repeat(300)};
  assert.deepEqual(socialPlan(missing,'youtube',measure).errors,[]);
  assert.ok(socialPlan(missing,'mail',measure).errors.length>=4);
  assert.ok(socialPlan({...p,cutoutTransparent:false},'square',measure).errors.some(error=>error.includes('прозрачным')));
});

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
test('announcement allows the 714 pixel critical-thinking heading to remain on one line',async()=>{
  const {initialProject,textLayout}=await load();
  const title='КРИТИЧЕСКОЕ МЫШЛЕНИЕ:';
  const measure=(text,font)=>{
    const size=Number(font.match(/([\d.]+)px/)[1]);
    return text===title?714.04*size/50:text.length*size*.53;
  };
  const plan=textLayout({...initialProject(),title,subtitle:'как его развивать, чтобы принимать обоснованные бизнес-решения'},'announcement',measure);
  assert.deepEqual(plan.lines,[title]);assert.equal(plan.size,50);
  assert.ok(plan.x+plan.width<775);
});

test('banner date rows share the left grid and speaker text is centered in its glass panel',async()=>{
  const {initialProject}=await load();
  const {socialPlan,glassTextLayout}=await import('../design-space/social-cards.mjs');
  const p={...initialProject(),cutoutTransparent:true,speakerDescription:'Эксперт по развитию команд.'};
  const measure=(text,font)=>Array.from(text).length*Number(font.match(/([\d.]+)px/)[1])*.52;
  for(const format of ['mail','banner','small']){
    const {spec,speaker,description,errors}=socialPlan(p,format,measure);
    assert.deepEqual(errors,[]);
    if(format!=='small'){
      assert.equal(spec.date.x,spec.title.x);assert.equal(spec.badge.x,spec.title.x);assert.equal(spec.overline.x,spec.title.x);
    }
    const layout=glassTextLayout(spec.glass,speaker,description);
    const top=layout.nameY-layout.panelY,bottom=layout.panelY+layout.panelHeight-layout.descriptionY-description.lines.length*description.lineHeight;
    assert.ok(Math.abs(top-bottom)<.001);assert.ok(top>=spec.glass.paddingY-.001);
    const withoutDescription=glassTextLayout(spec.glass,speaker,null);
    assert.ok(withoutDescription.panelHeight<spec.glass.height);
    assert.ok(Math.abs(withoutDescription.nameY-withoutDescription.panelY-(withoutDescription.panelHeight-speaker.lineHeight)/2)<.001);
  }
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

test('custom entities keep independent palettes and layout',async()=>{
  const {initialProject,validateCustomEntities,entityTheme,textLayout,portraitBox,badgeInk}=await load();
  const item={id:'custom-12345678',base:'experience',name:'Встречи сообщества',background:'#f2f7fb',accent:'#8d1638',ink:'#18252a',avatar:'#f6f6f6'};
  const p={...initialProject(),entity:item.id,customEntities:validateCustomEntities([item])};
  const restored=p,theme=entityTheme(restored);
  assert.equal(theme.name,item.name);assert.equal(theme.base,'experience');assert.equal(theme.accent,'#8D1638');assert.equal(theme.font,'DesignInter');
  assert.ok(textLayout(restored,'announcement',(s,f)=>s.length*Number(f.match(/([\d.]+)px/)[1])*.5));
  assert.deepEqual(portraitBox(restored),{x:40,y:414,width:190,height:190});
  assert.equal(badgeInk({...restored,customEntities:[{...p.customEntities[0],accent:'#FFFFFF'}]}),'#000000');
  assert.equal(badgeInk({...restored,customEntities:[{...p.customEntities[0],accent:'#000000'}]}),'#FFFFFF');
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

test('visible cutout bounds ignore transparent padding and reject empty pictures',async()=>{
  const {alphaBounds}=await load(),w=8,h=10,rgba=new Uint8ClampedArray(w*h*4);
  for(let y=2;y<=7;y++)for(let x=1;x<=5;x++)rgba[(y*w+x)*4+3]=255;
  rgba[(9*w+7)*4+3]=3;
  assert.deepEqual(alphaBounds(rgba,w,h),{x:1,y:2,width:5,height:6});
  assert.equal(alphaBounds(new Uint8ClampedArray(4*4*4),4,4),null);
  assert.throws(()=>alphaBounds(rgba,1,1));
});

test('announcement zoom uses its optimal size at 100%, stays on the bottom and can crop to the right',async()=>{
  const {announcementPhotoRect,announcementPhotoLimit,CARD}=await load();
  for(const [w,h] of [[1,1000],[1000,1],[600,900],[900,600],[200,200]])for(const zoom of [.1,.8,.9,1,1.2,1.4,2])for(const shift of [-999,-100,0,100,999]){
    const r=announcementPhotoRect(w,h,zoom,shift);
    assert.ok(Math.abs(r.y+r.height-CARD.height)<1e-8);
    assert.ok(r.y>=40-1e-8);assert.ok(r.x>=775-1e-8);
    assert.ok(r.x<CARD.width);assert.ok(r.x+r.width>775);
    assert.ok(Math.abs(r.width/r.height-w/h)<1e-7);
  }
  const small=announcementPhotoRect(600,900,1),large=announcementPhotoRect(600,900,1.4);
  assert.ok(Math.abs(small.height-528)<1e-7);
  assert.ok(Math.abs(large.height/small.height-announcementPhotoLimit(600,900))<1e-7);
  assert.ok(announcementPhotoRect(600,900,1.4,100).x>large.x);
  assert.throws(()=>announcementPhotoRect(0,100));
});

test('changing entity palettes preserves all title and portrait geometry',async()=>{
  const {initialProject,entities,textLayout,portraitBox}=await load();
  const measure=(text,font)=>text.length*Number(font.match(/([\d.]+)px/)[1])*.53;
  for(const format of ['announcement','recording']){
    const layouts=Object.keys(entities).map(entity=>textLayout({...initialProject(),entity},format,measure));
    for(const layout of layouts)assert.deepEqual(layout,layouts[0]);
  }
  for(const entity of Object.keys(entities))assert.deepEqual(portraitBox({...initialProject(),entity}),{x:40,y:414,width:190,height:190});
});

test('new portrait takes the upper centered square and date divider has equal gaps',async()=>{
  const {initialProject,coverRect,dateTimeLayout,photoAdjustment}=await load(),p=initialProject(),box={x:0,y:0,width:190,height:190};
  const photo=photoAdjustment(p,'recording');assert.equal(photo.y,0);assert.equal(photo.x,50);assert.equal(photo.mirrored,false);
  const crop=coverRect(400,700,box,photo.zoom,photo.x,photo.y);
  assert.equal(crop.y,0);assert.equal(crop.width,190);assert.equal(crop.height,332.5);
  for(const width of [80,150,205,245]){const r=dateTimeLayout(width);assert.equal(r.separatorX-(r.dateX+width),r.timeX-r.separatorX);}
});

test('photo and background adjustments are independent for every masterclass format',async()=>{
  const {initialProject,photoAdjustment,motifAdjustment,updateAdjustment}=await load(),p=initialProject();
  p.photoAdjustments=updateAdjustment(p,'photo','portrait',{zoom:1.2,x:45,mirrored:true});
  p.motifAdjustments=updateAdjustment(p,'motif','announcement',{x:-35,y:20,zoom:1.2,intensity:1.5});
  assert.deepEqual(photoAdjustment(p,'portrait'),{zoom:1.2,x:45,y:0,mirrored:true});
  assert.deepEqual(photoAdjustment(p,'announcement'),{zoom:1,x:0,y:0,mirrored:false});
  assert.deepEqual(photoAdjustment(p,'recording'),{zoom:1,x:50,y:0,mirrored:false});
  assert.deepEqual(motifAdjustment(p,'portrait'),{zoom:1,x:0,y:0,intensity:1});
  assert.deepEqual(motifAdjustment(p,'announcement'),{zoom:1.2,x:-35,y:20,intensity:1.5});
});

test('download filenames retain the masterclass title and are safe on Windows',async()=>{
  const {cardFileName}=await load();
  assert.equal(cardFileName('announcement','Как работать в\u00a0команде'),'Анонс МК Как работать в команде.png');
  assert.equal(cardFileName('recording','План: A/B \u0022команда\u0022?'),'Запись МК План A B команда.png');
  assert.equal(cardFileName('both','Тема'),'Карточки МК Тема.zip');
  for(const title of ['<>:*?/\\|','тема.'.repeat(100),'CON','😀'.repeat(200)]){
    const name=cardFileName('recording',title);assert.doesNotMatch(name,/[<>:"/\\|?*\u0000-\u001f]/);assert.ok(name.length<=240);assert.ok(name.endsWith('.png'));
    assert.ok(cardFileName('both',title).length<=240);
  }
});
