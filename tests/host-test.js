'use strict';
const v=require('vscode'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ok=[],result=path.join(__dirname,'host-result.json');
const fixture=require('./fixtures.json');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function record(name,test){assert.ok(test,name);ok.push(name);}
const items=d=>v.languages.getDiagnostics(d.uri).filter(x=>x.source==='Web Growth Guard');
const has=(d,k)=>items(d).some(x=>x.code===k);
const cmd=name=>v.commands.executeCommand('webGrowthGuard.'+name);
async function until(test,id){for(let n=0;n<80;n++){if(test()){ok.push(id);return;}await delay(80);}throw Error(id);}
async function open(content,col=1,language='html'){
 const d=await v.workspace.openTextDocument({content,language});
 return v.window.showTextDocument(d,{preview:false,viewColumn:col});
}
async function change(editor,content){
 const d=editor.document;
 assert.ok(await editor.edit(b=>b.replace(new v.Range(d.positionAt(0),d.positionAt(d.getText().length)),content)));
}
async function run(){
 let phase='activation';
 try{
 const ext=v.extensions.getExtension('autominhlinh.web-growth-guard');
 record('installed VSIX found',ext && ext.packageJSON.version==='0.2.0' && path.basename(ext.extensionPath).toLowerCase()==='autominhlinh.web-growth-guard-0.2.0');
 const wp=await open(fixture.wp);
 await until(()=>ext.isActive,'HTML activates installed extension');
 await until(()=>has(wp.document,'NOINDEX'),'live detects noindex');
 record('right position',wp.document.getText(items(wp.document).find(x=>x.code==='NOINDEX').range).includes('noindex'));
 phase='edit';
 await change(wp,fixture.wp.replace('noindex','index'));
 await until(()=>!has(wp.document,'NOINDEX') && has(wp.document,'OG'),'live clears repaired finding');
 await cmd('clear');record('clear',items(wp.document).length===0);
 const cfg=v.workspace.getConfiguration('webGrowthGuard');
 await cfg.update('live',false,v.ConfigurationTarget.Global);
 await cfg.update('language','vi',v.ConfigurationTarget.Global);await delay(330);
 await change(wp,fixture.wp);await delay(850);
 record('manual mode',items(wp.document).length===0);
 await cmd('check');await until(()=>has(wp.document,'NOINDEX'),'manual check');
 record('Vietnamese',items(wp.document).some(x=>x.message.includes('lập chỉ mục')));
 phase='pair';
 const en=await open(fixture.en),vi=await open(fixture.viBroken,2);
 await delay(220);
 await cmd('pair');
 await until(()=>has(vi.document,'HREFLANG_RECIPROCITY'),'broken return link');
 record('pair target',!has(en.document,'HREFLANG_RECIPROCITY'));
 await change(vi,fixture.vi);
 await until(()=>items(en.document).length===0&&items(vi.document).length===0,'both findings invalidated on edit');
 await cmd('pair');
 await until(()=>has(en.document,'OG')&&has(vi.document,'OG'),'both documents checked');
 record('repaired pair',!has(vi.document,'HREFLANG_RECIPROCITY'));
 phase='baseline';
 const before=await open(fixture.nextClean,1);
 const after=await open(fixture.next,2);
 await delay(200);
 await cmd('baseline');
 await until(()=>has(after.document,'CANONICAL_MISMATCH'),'homepage fallback');
 record('baseline untouched',items(before.document).length===0 && before.document.getText()===fixture.nextClean);
 await change(after,fixture.nextClean);
 await cmd('baseline');
 await until(()=>has(after.document,'OG'),'repaired canonical checked');
 record('matching canonical',!has(after.document,'CANONICAL_MISMATCH'));
 phase='sample';
 await cmd('example');const sample=v.window.activeTextEditor.document;
 await until(()=>has(sample,'ALT')&&has(sample,'NOINDEX'),'demo findings');
 record('unsaved example',sample.isUntitled && items(sample).length===2);
 phase='guidance';
 const actions=async(d,id)=>{
   const range=items(d).find(x=>x.code===id).range;
   const list=await v.commands.executeCommand('vscode.executeCodeActionProvider',d.uri,range,'quickfix');
   return list.filter(a=>a.command?.command==='webGrowthGuard.explain');
 };
 const oldText=sample.getText();
 const alts=await actions(sample,'ALT');
 record('Vietnamese Quick Fix guidance',alts.some(a=>a.title.includes('mô tả ảnh')));
 const robots=await actions(sample,'NOINDEX');
 record('robots advice only',robots.length===1 && robots[0].command.arguments[0]==='NOINDEX' && !robots[0].edit);
 record('code action arguments contain only the code',JSON.stringify(alts[0].command.arguments)==='["ALT"]');
 const pos=items(sample).find(x=>x.code==='ALT').range.start.translate(0,2);
 const hover=async()=>{
   const h=await v.commands.executeCommand('vscode.executeHoverProvider',sample.uri,pos);
   return h.flatMap(x=>x.contents).map(c=>typeof c==='string'?c:c.value).join(' ').replaceAll('&nbsp;',' ');
 };
 record('localized hover', (await hover()).includes('Trà xanh'));
 await v.commands.executeCommand('webGrowthGuard.explain','__proto__');
 record('buffer untouched',sample.getText()===oldText && sample.isUntitled);
 await cmd('clear');
 record('guidance clears with findings',!(await hover()).includes('Trà xanh'));
 const plain=await open('<img src="test">',1,'plaintext');
 await cmd('check');record('skip plaintext',items(plain.document).length===0);
 await cfg.update('live',true,v.ConfigurationTarget.Global);
 await cfg.update('language','en',v.ConfigurationTarget.Global);
 phase='limits';
 // Check the transition out of a skipped document without logging buffer contents.
 const active=d=>v.window.activeTextEditor?.document===d;
 const trace=(stage,d)=>console.log('WGG transition',stage,JSON.stringify({
   active:active(d),html:d.languageId==='html',untitled:d.isUntitled,closed:d.isClosed,
   live:v.workspace.getConfiguration('webGrowthGuard').get('live'),
   findings:items(d).length,alt:has(d,'ALT')
 }));
 // A named HTML fixture gives the editor a stable language even on a long line.
 // Keep all edits in memory. The two files in the isolated harness start empty.
 async function htmlEditor(name,text) {
   const uri=v.Uri.file(path.join(__dirname,name+'.html'));
   fs.writeFileSync(uri.fsPath,'',{flag:'wx'});
   const doc=await v.workspace.openTextDocument(uri);
   const editor=await v.window.showTextDocument(doc,{preview:false,viewColumn:v.ViewColumn.Active});
   trace('before-'+name,doc);
   assert.equal(doc.languageId,'html','language for '+name);
   assert.ok(active(doc),'focus for '+name);
   await change(editor,text);
   assert.ok(doc.isDirty && doc.getText()===text,'unsaved fixture '+name);
   return editor;
 }
 const huge=await htmlEditor('oversized','<img>'+'x'.repeat(524288));
 trace('oversized',huge.document);
 await until(()=>active(huge.document) && huge.document.languageId==='html','oversized HTML active');
 await cmd('check');record('large buffer skipped',items(huge.document).length===0);
 const privateDoc=await htmlEditor('small','<img src="FICTIONAL_PRIVATE_MARKER">');
 const target=privateDoc.document;
 trace('opened',target);
 await until(()=>active(target) && target.languageId==='html','new HTML editor active');
 try {
   await until(()=>has(target,'ALT'),'live check after oversized document');
   trace('live',target);
   await cmd('clear');
   record('clear before explicit check',items(target).length===0);
   await cmd('check');
   await until(()=>has(target,'ALT'),'explicit check on new editor');
   trace('manual',target);
 } finally {trace('finished',target);}
 assert.equal(fs.readFileSync(target.uri.fsPath,'utf8'),'','sample text stayed in memory');
 record('no text in findings',!JSON.stringify(items(privateDoc.document)).includes('FICTIONAL_PRIVATE_MARKER'));
 record('English',items(privateDoc.document)[0].message.includes('Describe the image'));
 record('no edits on check',privateDoc.document.getText()==='<img src="FICTIONAL_PRIVATE_MARKER">');
 record('English guide',(await actions(privateDoc.document,'ALT'))[0].title.includes('Explain image text'));
 const pending=cmd('check');
 await cmd('clear');await pending;await delay(750);
 record('no stale timer',v.languages.getDiagnostics().every(([,ds])=>!ds.some(d=>d.source==='Web Growth Guard')));
 fs.writeFileSync(result,JSON.stringify({status:'pass',vscode:v.version,ok},null,2));
 }catch(e){
 fs.writeFileSync(result,JSON.stringify({status:'fail',phase,ok,error:String(e.message).split('\n')[0].slice(0,85)},null,2));throw e;
 }
}
module.exports={run};
