'use strict';
// Run in a disposable checkout. Use one isolated profile for both install and tests.
const {runTests,runVSCodeCommand}=require('@vscode/test-electron');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function main(){
  const {name,version}=require('../package.json');
  const dir=fs.mkdtempSync(path.join(process.cwd(),'.vscode-test-host-'));
  const harness=path.join(dir,'harness');
  fs.mkdirSync(harness);
  fs.writeFileSync(path.join(harness,'package.json'),JSON.stringify({
    name:'wgg-host-tests',publisher:'local-tests',version:'0.0.1',engines:{vscode:'^1.85.0'},main:'./index.js'
  }));
  fs.writeFileSync(path.join(harness,'index.js'),'exports.activate = () => {};');
  for(const f of ['fixtures.json','host-test.js'])fs.copyFileSync(path.join(__dirname,f),path.join(harness,f));
  const opts={version:'1.148.0',enableWorkspaceTrust:true};
  const flags=['--disable-telemetry','--disable-updates'];
  // The test library supplies its own isolated profile to both commands.
  await runVSCodeCommand([...flags,'--install-extension',name+'-'+version+'.vsix','--force'],opts);
  await runTests({...opts,extensionDevelopmentPath:harness,extensionTestsPath:path.join(harness,'host-test.js'),
    launchArgs:[...flags,'--disable-gpu','--new-window']});
  const result=JSON.parse(fs.readFileSync(path.join(harness,'host-result.json'),'utf8'));
  assert.equal(result.status,'pass');
  assert.equal(result.vscode,opts.version);
  assert.ok(result.ok.length>=34);
  console.log('Installed VSIX verified on VS Code',result.vscode,'checks:',result.ok.length);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
