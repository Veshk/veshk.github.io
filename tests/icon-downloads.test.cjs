const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const load=()=>import('../design-space/icon-downloads.mjs');

test('selection survives topic/search filtering and downloads each stable ID once',async()=>{
 const {downloadItems}=await load();
 const catalog=[{id:'one',pack:'A',topics:['HR','Finance']},{id:'two',pack:'A',topics:['HR']},{id:'three',pack:'B'},{id:'internal',pack:'A',workshopOnly:true}];
 const ids=new Set(['one','three','internal','removed']);
 assert.deepEqual(downloadItems(catalog,{selection:ids}).map(i=>i.id),['one','three']);
 assert.deepEqual(downloadItems([...catalog,catalog[0]],{selection:['one','one']}).map(i=>i.id),['one']);
 assert.deepEqual(downloadItems(catalog,{pack:'A',selection:['three']}).map(i=>i.id),['one','two']);
 assert.deepEqual(downloadItems(catalog,{pack:'Missing'}),[]);
});

function entries(zip){
 const view=new DataView(zip.buffer,zip.byteOffset,zip.byteLength),result=[];let offset=0;
 while(view.getUint32(offset,true)===0x04034b50){
  assert.equal(view.getUint16(offset+6,true)&0x800,0x800);
  const size=view.getUint32(offset+18,true),len=view.getUint16(offset+26,true),extra=view.getUint16(offset+28,true),begin=offset+30+len+extra;
  result.push({name:new TextDecoder().decode(zip.subarray(offset+30,offset+30+len)),body:new TextDecoder().decode(zip.subarray(begin,begin+size))});
  offset=begin+size;
 }
 assert.equal(view.getUint32(offset,true),0x02014b50);
 assert.equal(view.getUint32(zip.length-22,true),0x06054b50);
 assert.equal(view.getUint16(zip.length-12,true),result.length);
 assert.equal(view.getUint32(zip.length-6,true),offset);
 return result;
}
test('ZIP retains Cyrillic names, correct SVG bytes and the chosen color',async()=>{
 const {buildIconArchive,safeFilePart}=await load(),calls=[],progress=[];
 const items=[{id:'one',name:'Иконка 01'},{id:'two',name:'Иконка 02',recolor:false}];
 const zip=await buildIconArchive(items,{color:'#226D8D',resolve:async(icon,color,size)=>{calls.push([icon.id,color,size,icon.recolor]);return '<svg>'+icon.id+'</svg>';},progress:(done,total)=>progress.push([done,total])});
 assert.deepEqual(entries(zip),[{name:'Иконка 01 — one.svg',body:'<svg>one</svg>'},{name:'Иконка 02 — two.svg',body:'<svg>two</svg>'}]);
 assert.deepEqual(calls,[['one','#226D8D',512,undefined],['two','#226D8D',512,false]]);
 assert.deepEqual(progress,[[1,2],[2,2]]);
 assert.equal(safeFilePart('../../bad:name|?*'), 'bad name');
 assert.equal(safeFilePart('  '),'Иконки');
});
test('a failed asset prevents a partial ZIP; invalid inputs never start the export',async()=>{
 const {buildIconArchive}=await load();let count=0;
 await assert.rejects(buildIconArchive([{id:'a',name:'A'},{id:'b',name:'B'}],{color:'#226D8D',resolve:async()=>{if(++count===2)throw new Error('Unavailable');return '<svg/>';}}),/Unavailable/);
 await assert.rejects(buildIconArchive([],{color:'#226D8D',resolve:()=>assert.fail()}));
 await assert.rejects(buildIconArchive([{id:'a'}],{color:'invalid',resolve:()=>assert.fail()}));
});
test('published thematic colors remain excluded from icon recoloring; material dates change independently',async()=>{
 const {palette,icons}=await import('../design-space/data.mjs');
 const {catalogUpdated}=await import('../design-space/catalog-meta.mjs');
 const thematic=palette.filter(c=>c.group==='Цветовое кодирование');
 assert.equal(thematic.length,10);assert.ok(thematic.every(c=>c.recolor===false));
 assert.equal(palette.length,16);
 assert.equal(catalogUpdated.colors,'2026-12-09');assert.equal(catalogUpdated.icons,'2026-12-09');
 assert.equal(catalogUpdated.logos,'2026-12-07');assert.equal(catalogUpdated.fonts,'2026-12-07');
 assert.ok(icons.filter(i=>i.native&&!i.workshopOnly).every(i=>i.pack==='Фирменные ВЭШ'&&i.topics.includes('фирменная графика')));
});
test('portal text has no decorative dot separators',()=>{
 const root=path.resolve(__dirname,'../design-space');
 for(const name of ['app.mjs','data.mjs','guide.mjs','workshop.mjs','library-model.mjs','index.html']){
  assert.doesNotMatch(fs.readFileSync(path.join(root,name),'utf8'),/[·•∙⋅]/,name);
 }
});
