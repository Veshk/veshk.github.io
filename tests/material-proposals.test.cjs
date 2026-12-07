const {test}=require('node:test');const assert=require('node:assert/strict');
test('catalog refresh dates are explicit content metadata for each material section',async()=>{
 const {catalogUpdated,catalogDate}=await import('../design-space/catalog-meta.mjs');
 for(const type of ['colors','icons','logos','fonts']){assert.match(catalogUpdated[type],/^\d{4}-\d{2}-\d{2}$/);const d=catalogDate(type);assert.equal(d.iso,catalogUpdated[type]);assert.equal(d.label,d.iso.split('-').reverse().join('.'));}
 assert.equal(catalogDate('unknown'),null);assert.equal(catalogDate('__proto__'),null);assert.ok(Object.isFrozen(catalogUpdated));
});
test('color proposal validates full HEX and normalizes its case without requiring a file',async()=>{
 const {prepareProposal}=await import('../design-space/material-proposals.mjs');
 const values={name:'Новый цвет',hex:'#abcdef',group:'Дополнительный',recolor:'on'};const r=prepareProposal('colors',values);assert.ok(r.ok);assert.match(r.text,/HEX: #ABCDEF/);assert.match(r.text,/иконок: Да/);
 for(const hex of ['red','#fff','123456','#12345G'])assert.equal(prepareProposal('colors',{...values,hex}).ok,false);
});
test('file-based proposals require a source and preserve paths and multiline explanations',async()=>{
 const {prepareProposal}=await import('../design-space/material-proposals.mjs');
 const r=prepareProposal('icons',{name:'Деловой набор',source:'server/share/icons',pack:'Новый пак',topics:'Управление, финансы',usage:'Для презентаций\nВнутренний набор'});
 assert.ok(r.ok);assert.match(r.text,/server\/share\/icons/);assert.match(r.text,/Для презентаций\nВнутренний набор/);assert.match(r.text,/Можно перекрашивать: Нет/);
 assert.equal(prepareProposal('icons',{name:'Набор'}).ok,false);
});
test('logo and font proposals enforce their own choices and reject unknown fields',async()=>{
 const {prepareProposal}=await import('../design-space/material-proposals.mjs');
 const logo=prepareProposal('logos',{name:'Новый знак',source:'asset.svg',layout:'Компактный',color:'Белый',signature:true,unknown:'secret'});assert.ok(logo.ok);assert.match(logo.text,/Есть подпись: Да/);assert.doesNotMatch(logo.text,/secret/);
 assert.ok(prepareProposal('fonts',{name:'Шрифт',source:'official page',role:'Акцент'}).ok);
 assert.equal(prepareProposal('fonts',{name:'Шрифт',source:'official page',role:'Несуществующая роль'}).ok,false);
 assert.throws(()=>prepareProposal('__proto__',{}));
});
test('incomplete and overlong proposals produce errors instead of copyable text',async()=>{
 const {prepareProposal}=await import('../design-space/material-proposals.mjs');
 for(const values of [{},{name:' '.repeat(3)},{name:'x'.repeat(121),source:'file'}]){const r=prepareProposal('icons',values);assert.equal(r.ok,false);assert.equal(r.text,'');assert.ok(r.errors.length);}
});
