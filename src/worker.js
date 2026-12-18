'use strict';
const {parentPort}=require('node:worker_threads');
const {scan,pair}=require('./core');
parentPort.once('message',({texts,mode})=>{
  try {
    const results=texts.map(scan);
    let comparison;
    if(mode==='pair')comparison=pair(...results);
    if(mode==='baseline') {
      const [candidate,baseline]=results;
      if(candidate.limited||baseline.limited)comparison={error:'LIMIT'};
      else if(!candidate.full||!baseline.full||!candidate.canonical||!baseline.canonical)
        comparison={error:'BASE_INPUT'};
      else comparison={sides:[candidate.canonical===baseline.canonical?[]:[
        {code:'CANONICAL_MISMATCH',level:'warning',...candidate.anchor}],[]]};
    }
    // Never return raw document strings, URLs or file paths to the UI.
    parentPort.postMessage({reports:results.map(({issues,limited,full,omitted})=>({issues,limited,full,omitted})),comparison});
  } catch {parentPort.postMessage({error:'FAILED'});}
});
