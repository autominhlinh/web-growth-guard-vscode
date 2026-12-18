'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {scan,pair,MAX}=require('../src/core');
const fs=require('node:fs');
const samples=require('./fixtures.json');
const head='<html lang="en"><head><title>Tea</title><meta name="description" content="Tea shop"><link rel="canonical" href="https://example.invalid/tea/">';
const body='</head><body><h1>A cup</h1></body></html>';
const page=head+body;
const codes=s=>scan(s).issues.map(x=>x.code);
const expect=(name,s,c)=>test(name,()=>assert.deepEqual(codes(s),c));
expect('clean',page,[]);
expect('mixed case and encoded directive',head+'<META NAME=GoOgLeBot content="follow,NO&#105;NDEX">'+body,['NOINDEX']);
expect('none',head+'<meta name=robots content="none">'+body,['NOINDEX']);
expect('no false positives in comments, scripts, templates',head+'<!-- <title>X</title> --><script>let x="<img>"</script><template><img></template>'+body,[]);
expect('escaped title',page.replace('Tea</title>','&amp; Tea</title>'),[]);
expect('blank title',page.replace('Tea</title>',' </title>'),['TITLE']);
expect('duplicate title',head+'<title>B</title>'+body,['TITLE']);
expect('no description',page.replace('description','other'),['DESCRIPTION_MISSING_OR_AMBIGUOUS']);
expect('two descriptions',head+'<meta name=description content=x>'+body,['DESCRIPTION_MISSING_OR_AMBIGUOUS']);
expect('relative canonical',page.replace('https://example.invalid',''),['CANONICAL_URL']);
expect('credentialed URL',page.replace('https://','https://secret@'),['CANONICAL_URL']);
expect('canonical missing',page.replace('canonical','other'),['CANONICAL_COUNT']);
expect('two canonicals',head+'<link rel=CANONICAL href="https://example.invalid/">'+body,['CANONICAL_COUNT']);
expect('missing lang',page.replace('lang=','foo='),['LANG']);
expect('empty heading',page.replace('A cup',''),['H1']);
expect('headings',page.replace('A cup','</h1><h1>Tea'),['H1','H1']);
expect('missing alt','<img src=x>',['ALT']);
expect('decorative alt','<img alt="">',[]);
expect('JSON-LD parse error','<script type="application/ld+json">{</script>',['JSONLD']);
expect('JSON-LD parses locally','<script type="application/ld+json">{"@context":"https://example.invalid"}</script>',[]);
expect('budget','<script type="application/ld+json">[1]</script>'.repeat(51),['JSONLD_LIMIT']);
expect('Open Graph',head+'<meta property="og:title" content="Tea">'+body,['OG']);
expect('bad alternate',head+'<link rel="alternate" hreflang="vi" href="/vi/">'+body,['HREFLANG_URL']);
expect('repeated language',head+'<link rel="alternate" hreflang="vi" href="https://example.invalid/vi/">'.repeat(2)+body,['HREFLANG_DUPLICATE']);
expect('fragment stays quiet','<p>Hello</p>',[]);
test('language pair',()=>assert.deepEqual(pair(scan(samples.en),scan(samples.vi)).sides,[[],[]]));
test('remove return',()=>assert.deepEqual(pair(scan(samples.en),scan(samples.viBroken)).sides[1].map(x=>x.code),['HREFLANG_RECIPROCITY']));
test('no x-default shortcut',()=>assert.equal(pair(scan(samples.en),scan(samples.vi.replace('hreflang="en"','hreflang="x-default"'))).sides[1][0].code,'HREFLANG_RECIPROCITY'));
test('same canonical',()=>assert.equal(pair(scan(page),scan(page)).error,'PAIR_INPUT'));
test('without baseline do not guess canonical mismatch',()=>assert.ok(!codes(samples.next).some(x=>x.startsWith('CANONICAL'))));
test('noindex example',()=>assert.ok(codes(samples.wp).includes('NOINDEX')));
test('sample',()=>assert.deepEqual(codes(require('../src/sample.json')),['NOINDEX','ALT']));
test('unicode range',()=>{const x='😀\r\n<img src="test">';const m=scan(x).issues[0];assert.equal(x.slice(m.start,m.end),'<img src="test">');});
test('limit',()=>assert.ok(scan('a'.repeat(MAX+1)).limited));
test('nodes',()=>assert.ok(scan('<img>'.repeat(24002)).limited));
test('truncate',()=>{const x=scan('<img>'.repeat(126));assert.equal(x.issues.length,100);assert.equal(x.omitted,26);});
test('no page content in issues',()=>assert.ok(!JSON.stringify(scan('<img src="SENSITIVE">').issues).includes('SENSITIVE')));
test('messages',()=>{const m=require('../src/messages.json');assert.ok(Object.values(m).every(x=>x.length===2&&x.every(Boolean)));});

const guides=require('../src/guides.json');
for(const code of ['TITLE','DESCRIPTION_MISSING_OR_AMBIGUOUS','CANONICAL_COUNT','CANONICAL_URL',
 'LANG','NOINDEX','H1','ALT','OG','JSONLD','JSONLD_LIMIT','HREFLANG_URL','HREFLANG_DUPLICATE',
 'HREFLANG_SELF','HREFLANG_RECIPROCITY','CANONICAL_MISMATCH','MORE']){
 test('bilingual guidance '+code,()=>{
   assert.equal(guides[code].length,4);
   const [en,vi,detail,translated]=guides[code];
   assert.ok(en && vi && en!==vi && detail!==translated && detail.length>40 && translated.length>40);
   assert.ok(!guides[code].join('').includes('command:'));
 });
}
