const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../design-space');

test('copied icons carry explicit selected color and remain self-contained SVG',async()=>{
  const {icons,palette}=await import('../design-space/data.mjs');
  const {iconSvg}=await import('../design-space/model.mjs');
  for(const icon of icons.filter(i=>i.body))for(const color of palette){
    const svg=iconSvg(icon,color.hex,512);
    assert.match(svg,/xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    assert.ok(svg.includes(`stroke="${color.hex}"`));
    assert.match(svg,/fill="none"/);
    assert.doesNotMatch(svg,/<script|foreignObject|href=|currentColor|url\(/i);
  }
});
test('unsafe colors cannot enter an exported SVG',async()=>{
  const {icons}=await import('../design-space/data.mjs');
  const {iconSvg}=await import('../design-space/model.mjs');
  for(const color of ['red','url(https://example.test/x)','#fff','" onload="x',''])assert.throws(()=>iconSvg(icons[0],color));
});
test('search finds Russian task synonyms and normalizes ё',async()=>{
  const {icons}=await import('../design-space/data.mjs');
  const {matches}=await import('../design-space/model.mjs');
  assert.equal(matches(icons.find(i=>i.id==='book'),'УЧЕБА'),true);
  assert.equal(matches(icons.find(i=>i.id==='calendar'),'встреча дата'),true);
  assert.equal(icons.some(i=>matches(i,'несуществующий материал')),false);
});
test('reference pages support stable deep links without breaking library search',async()=>{
  const {routeFromHash}=await import('../design-space/model.mjs');
  assert.equal(routeFromHash('#about').page,'about');
  assert.equal(routeFromHash('#about/roadmap').topic,'roadmap');
  assert.equal(routeFromHash('#technical/catalog').topic,'catalog');
  assert.equal(routeFromHash('#technical/not-a-section').topic,'');
  assert.equal(routeFromHash('#unknown/catalog').page,'home');
  const library=routeFromHash('#library/icons?q=%D1%83%D1%87%D1%91%D0%B1%D0%B0');
  assert.equal(library.type,'icons');
  assert.equal(library.query,'учёба');
  assert.equal(routeFromHash('#workshop').tool,'');
  assert.equal(routeFromHash('#workshop/masterclass').tool,'masterclass');
  assert.equal(routeFromHash('#workshop/unknown').tool,'');
});
test('unbounded card titles are rejected rather than clipped in export',async()=>{
  const {wrapLines}=await import('../design-space/model.mjs');
  const measure=text=>text.length;
  assert.equal(wrapLines('',measure,20),null);
  assert.equal(wrapLines('СлишкомДлинноеНеразрывноеСлово',measure,10),null);
  assert.equal(wrapLines('один два три четыре пять шесть',measure,5,2),null);
  const lines=wrapLines('От идеи к результату',measure,12,4);
  assert.ok(lines.every(l=>l.length<=12));
  assert.equal(lines.join(' '),'От идеи к результату');
});
test('public draft does not embed live integrations or personal sample fields',()=>{
  for(const name of fs.readdirSync(root).filter(n=>/\.(?:html|mjs|css)$/.test(n))){
    const text=fs.readFileSync(path.join(root,name),'utf8');
    assert.doesNotMatch(text,/buildin\.ai|disk\.yandex\.|app\.asana\.|margarita@|angelina\.veshk@|token\.dpapi|token\.for-codex/i);
    assert.doesNotMatch(text,/api\.buildin|Authorization\s*:/);
    if(name!=='workshop.mjs')assert.doesNotMatch(text,/localStorage/);
    else assert.doesNotMatch(text,/localStorage\.setItem/);
  }
});
