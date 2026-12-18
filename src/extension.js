'use strict';
const vscode=require('vscode');
const { Worker }=require('node:worker_threads');
const path=require('node:path');
const MAX=512*1024;
const messages=require('./messages.json');
function activate(context) {
  const {workspace:ws,window:win,commands,languages}=vscode;
  const sub=(x)=>context.subscriptions.push(x);
  const config=()=>ws.getConfiguration('webGrowthGuard');
  const language=()=>{
    const choice=config().get('language','auto');
    return (choice==='auto'?vscode.env.language:choice).toLowerCase().startsWith('vi')?1:0;
  };
  const tr=code=>messages[code][language()];
  const own=subj=>subj?.languageId==='html' && ['file','untitled','vscode-remote'].includes(subj.uri.scheme);
  const collection=languages.createDiagnosticCollection('webGrowthGuard');
  const bar=win.createStatusBarItem(vscode.StatusBarAlignment.Right,25);
  bar.command='workbench.actions.view.problems';
  bar.name='Web Growth Guard';
  sub(collection);sub(bar);
  let timer,paired=[],cancel,epoch=0;
  const stop=()=>{epoch++;clearTimeout(timer);timer=undefined;if(cancel)cancel();};
  sub({dispose:stop});
  function reset() {stop();paired=[];collection.clear();bar.hide();}
  function show(text,tip) {
    bar.text='$(shield) '+text;
    bar.tooltip='Web Growth Guard\n'+tip;
    bar.show();
  }
  function analyze(docs,mode) {
    if (docs.some(doc=>doc.offsetAt(doc.lineAt(doc.lineCount-1).range.end)>MAX))
      return Promise.resolve({error:'LIMIT'});
    return new Promise(resolve=>{
      const worker=new Worker(path.join(__dirname,'worker.js'),{
        resourceLimits:{maxOldGenerationSizeMb:96,maxYoungGenerationSizeMb:16},
        execArgv:[],env:{}
      });
      let finished=false;
      const finish=value=>{
        if(finished)return;
        finished=true;
        clearTimeout(deadline);
        cancel=undefined;
        worker.terminate().catch(()=>{});
        resolve(value);
      };
      const deadline=setTimeout(()=>finish({error:'SLOW'}),2000);
      cancel=()=>finish(null);
      worker.once('error',()=>finish({error:'FAILED'}));
      worker.once('exit',()=>finish({error:'FAILED'}));
      worker.once('message',finish);
      worker.postMessage({texts:docs.map(doc=>doc.getText()),mode});
    });
  }
  function publish(doc,report,extra=[]) {
    const items=[...extra,...report.issues];
    if(report.omitted) items.push({code:'MORE',start:0,end:0,level:'info'});
    const ds=items.map(x=>{
      const range=new vscode.Range(doc.positionAt(x.start),doc.positionAt(x.end));
      const d=new vscode.Diagnostic(range,tr(x.code),x.level==='info'?vscode.DiagnosticSeverity.Information:vscode.DiagnosticSeverity.Warning);
      d.source='Web Growth Guard';d.code=x.code;
      return d;
    });
    collection.set(doc.uri,ds);
    return ds.length;
  }
  async function single(doc,explicit=false) {
    reset();
    if(!own(doc)){if(explicit)win.showInformationMessage(tr('HTML'));return;}
    try {
      const token=epoch;
      const res=await analyze([doc],'single');
      if(!res || token!==epoch || doc.isClosed)return;
      if(res.error){show('WGG · —',tr(res.error));if(explicit)win.showWarningMessage(tr(res.error));return;}
      const report=res.reports[0];
      if(report.limited){show('WGG · —',tr('LIMIT'));if(explicit)win.showWarningMessage(tr('LIMIT'));return;}
      const count=publish(doc,report);
      const note=report.full?tr('REPORT'):tr('FRAGMENT');
      const text=tr('COUNT')+' · '+count+(report.omitted?'+':'');
      show(text,note);
      if(explicit)win.showInformationMessage(text+'. '+note);
    } catch { reset();show('WGG · —',tr('FAILED'));if(explicit)win.showWarningMessage(tr('FAILED')); }
  }
  async function compare(mode) {
    reset();
    const current=win.activeTextEditor?.document;
    const docs=[...new Set([current,...win.visibleTextEditors.map(e=>e.document)].filter(own))];
    if(docs.length!==2 || !docs.includes(win.activeTextEditor?.document)) {win.showInformationMessage(tr('PAIR_OPEN'));return;}
    try {
      const token=epoch;
      paired=docs;
      const res=await analyze(docs,mode);
      if(!res || token!==epoch || docs.some(d=>d.isClosed))return;
      if(res.error){reset();win.showWarningMessage(tr(res.error));return;}
      const {reports,comparison:result}=res;
      if(result.error){reset();win.showWarningMessage(tr(result.error));return;}
      paired=docs;
      const n=reports.slice(0,mode==='baseline'?1:2).map((r,i)=>publish(docs[i],r,result.sides[i])).reduce((x,y)=>x+y,0);
      const note=mode==='baseline'?tr(result.sides[0].length?'BASE_BAD':'BASE_OK'):tr(result.sides.some(a=>a.length)?'PAIR_BAD':'PAIR_OK');
      show(tr('COUNT')+' · '+n,note);
      win.showInformationMessage(note);
    } catch { reset();win.showWarningMessage(tr('FAILED')); }
  }
  function auto(doc) {
    reset();
    if(!own(doc) || !config().get('live',true))return;
    timer=setTimeout(()=>{
      if(!doc.isClosed && win.activeTextEditor?.document===doc)single(doc);
    },450);
  }
  function visiblePair() {return paired.length===2 && paired.every(d=>win.visibleTextEditors.some(e=>e.document===d));}
  sub(win.onDidChangeActiveTextEditor(e=>{
    if(visiblePair() && paired.includes(e?.document))return;
    auto(e?.document);
  }));
  sub(win.onDidChangeVisibleTextEditors(()=>{if(paired.length && !visiblePair())auto(win.activeTextEditor?.document);}));
  sub(ws.onDidChangeTextDocument(e=>{
    if(!e.contentChanges.length)return;
    if(paired.includes(e.document) || e.document===win.activeTextEditor?.document)auto(win.activeTextEditor?.document);
  }));
  sub(ws.onDidCloseTextDocument(d=>{
    if(paired.includes(d) || collection.has(d.uri))reset();
  }));
  sub(ws.onDidChangeConfiguration(e=>{if(e.affectsConfiguration('webGrowthGuard'))auto(win.activeTextEditor?.document);}));
  const command=(id,fn)=>sub(commands.registerCommand('webGrowthGuard.'+id,fn));
  const guides=require('./guides.json');
  const hint=code=>Object.hasOwn(guides,code)?guides[code]:null;
  const findings=doc=>own(doc)?(collection.get(doc.uri)||[]):[];
  sub(languages.registerHoverProvider('html',{
    provideHover(doc,pos) {
      const contents=[];
      for(const d of findings(doc)){
        const guide=hint(d.code);
        if(!guide || !d.range.contains(pos))continue;
        const md=new vscode.MarkdownString();
        md.appendMarkdown('**Web Growth Guard** · ').appendText(guide[language()]+'\n\n'+guide[2+language()]);
        // Keep the text escaped but allow long tips to wrap in a narrow editor.
        md.value=md.value.replaceAll('&nbsp;',' ');
        contents.push(md);
      }
      if(contents.length)return new vscode.Hover(contents);
    }
  }));
  sub(languages.registerCodeActionsProvider('html',{
    provideCodeActions(doc,range){
      return findings(doc).filter(d=>hint(d.code) && d.range.intersection(range)).map(d=>{
        const title='Web Growth Guard · '+hint(d.code)[language()];
        const a=new vscode.CodeAction(title,vscode.CodeActionKind.QuickFix);
        a.diagnostics=[d];
        a.command={command:'webGrowthGuard.explain',title,arguments:[d.code]};
        return a;
      });
    }
  },{providedCodeActionKinds:[vscode.CodeActionKind.QuickFix]}));
  command('explain',code=>{
    if(typeof code!=='string' || !hint(code))return;
    const guide=hint(code);
    return win.showInformationMessage(guide[language()],{modal:true,detail:guide[2+language()]});
  });
  command('check',()=>single(win.activeTextEditor?.document,true));
  command('clear',reset);
  command('pair',()=>compare('pair'));
  command('baseline',()=>compare('baseline'));
  command('example',async()=>{
    const doc=await ws.openTextDocument({language:'html',content:require('./sample.json')});
    await win.showTextDocument(doc);
    return single(doc);
  });
  auto(win.activeTextEditor?.document);
}
module.exports={activate};
