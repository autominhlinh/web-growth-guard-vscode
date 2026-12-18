'use strict';
// Adapted from Web Growth Guard Page Check. parse5 never fetches or runs the page.
const { parse } = require('parse5');
const MAX = 512 * 1024;
const attr = (n,k) => n.attrs.find(a=>a.name===k)?.value;
const clean = (n,k) => (attr(n,k) || '').trim();
const rel = (n,k) => clean(n,'rel').toLowerCase().split(/\s+/).includes(k);
function address(value) {
  if (!/^https?:\/\/[^/]/i.test(value) || /[\s\\]/.test(value)) return '';
  try {
    const u = new URL(value);
    return u.hostname && !u.username && !u.password ? u.href : '';
  } catch { return ''; }
}
function span(node,key) {
  const l=node?.sourceCodeLocation;
  const at=l?.attrs?.[key] || l?.startTag || l;
  return {start:at?.startOffset || 0,end:at?.endOffset || 0};
}
function scan(text) {
  if (text.length>MAX) return {limited:true,issues:[]};
  const dom=parse(text,{sourceCodeLocationInfo:true});
  const stack=[[dom,false]], tags=[], heads=[], seen=new Set(), issues=[];
  let count=0;
  while (stack.length) {
    const [node,inHead]=stack.pop();
    if (++count>24000) return {limited:true,issues:[]};
    if (node.tagName) {
      if (seen.has(node.sourceCodeLocation) && node.sourceCodeLocation) continue;
      seen.add(node.sourceCodeLocation);
      tags.push(node);
      if (inHead) heads.push(node);
    }
    if (['template','noscript','svg','math'].includes(node.tagName)) continue;
    const children=node.childNodes || [];
    for (let i=children.length-1;i>=0;i--) stack.push([children[i],inHead||node.tagName==='head']);
  }
  const root=tags.find(n=>n.tagName==='html');
  // Fragments do not have enough context for page-level checks.
  const full=!!root?.sourceCodeLocation || tags.some(n=>n.tagName==='head' && n.sourceCodeLocation);
  const head=tags.find(n=>n.tagName==='head' && n.sourceCodeLocation) || root;
  const add=(code,n,key,level='warning')=>issues.push({code,...span(n,key),level});
  const meta=heads.filter(n=>n.tagName==='meta');
  const links=heads.filter(n=>n.tagName==='link');
  const titles=heads.filter(n=>n.tagName==='title');
  const descriptions=meta.filter(n=>clean(n,'name').toLowerCase()==='description');
  const cans=links.filter(n=>rel(n,'canonical'));
  function single(nodes,code,empty) {
    if (!nodes.length && full) add(code,head);
    nodes.forEach((n,i)=>{if(i || empty(n)) add(code,n);});
  }
  single(titles,'TITLE',n=>!n.childNodes.some(c=>c.value?.trim()));
  single(descriptions,'DESCRIPTION_MISSING_OR_AMBIGUOUS',n=>!clean(n,'content'));
  single(cans,'CANONICAL_COUNT',()=>false);
  for(const n of cans) if(!address(clean(n,'href'))) add('CANONICAL_URL',n,'href');
  if (full && !clean(root,'lang')) add('LANG',root,'lang','info');
  for(const n of meta) {
    if (['robots','googlebot'].includes(clean(n,'name').toLowerCase()) &&
        /(?:^|[\s,])(noindex|none)(?:$|[\s,])/i.test(clean(n,'content'))) add('NOINDEX',n,'content');
  }
  const h1=tags.filter(n=>n.tagName==='h1');
  if(full && !h1.length) add('H1',head,undefined,'info');
  for (const n of h1) {
    const todo=[n];let meaningful=false;
    while(todo.length) {
      const c=todo.pop();
      if (c.nodeName==='#text' && c.value.trim() || c.tagName==='img' && clean(c,'alt')) {meaningful=true;break;}
      if(!['script','style','template'].includes(c.tagName)) for(const v of c.childNodes||[])todo.push(v);
    }
    if (!meaningful || n!==h1[0]) add('H1',n,undefined,'info');
  }
  for (const n of tags) if(n.tagName==='img' && attr(n,'alt')===undefined) add('ALT',n,undefined,'info');
  const og=meta.filter(n=>clean(n,'property').toLowerCase().startsWith('og:'));
  if (og.length && ['title','type','image','url'].some(k=>!og.some(n=>
      clean(n,'property').toLowerCase()==='og:'+k && (['image','url'].includes(k)?address(clean(n,'content')):clean(n,'content')))))
      add('OG',og[0],undefined,'info');
  let budget=250000, checked=0;
  for(const n of tags.filter(n=>n.tagName==='script' && clean(n,'type').toLowerCase()==='application/ld+json')) {
    const raw=n.childNodes.map(c=>c.value).join('');
    if(++checked>50 || (budget-=raw.length)<0){add('JSONLD_LIMIT',n,undefined,'info');break;}
    try {
      const v=JSON.parse(raw);
      if(!v || typeof v!=='object' || !Object.keys(v).length) add('JSONLD',n);
    } catch { add('JSONLD',n); }
  }
  const alternates=[];
  const languages=new Set();
  for(const n of links.filter(n=>rel(n,'alternate') && attr(n,'hreflang')!==undefined)) {
    const lang=clean(n,'hreflang').toLowerCase(),href=address(clean(n,'href'));
    if(!lang || !href) add('HREFLANG_URL',n);
    else {
      if(languages.has(lang)) add('HREFLANG_DUPLICATE',n,'hreflang');
      languages.add(lang);
      alternates.push({lang,href,...span(n)});
    }
  }
  const canonical=cans.length===1?address(clean(cans[0],'href')):'';
  return {issues:issues.slice(0,100),omitted:Math.max(0,issues.length-100),full,canonical,
    anchor:span(cans[0]||head),alternates,limited:false};
}
// Explicit comparison only. Use each canonical as a proxy for its page URL.
function pair(a,b) {
  if(a.limited||b.limited) return {error:'LIMIT'};
  if(!a.full||!b.full||!a.canonical||!b.canonical||a.canonical===b.canonical) return {error:'PAIR_INPUT'};
  const sides=[a,b].map((x,i)=>{
    const dest=i?a:b;
    const problems=[];
    for(const [href,code] of [[dest.canonical,'HREFLANG_RECIPROCITY'],[x.canonical,'HREFLANG_SELF']]) {
      if(!x.alternates.some(t=>t.href===href && t.lang!=='x-default'))
        problems.push({...x.anchor,code,level:'warning'});
    }
    return problems;
  });
  return {sides};
}
module.exports={scan,pair,MAX};
