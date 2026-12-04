import { createVerifiedRest } from './technical-verified-rest.mjs';
import { projectRef, publishableKey } from './technical-config.mjs';

const MARKS='burmese_app_writing_marks', WORDS='burmese_app_words';
const PREFIX='ol3c-burmese:v1:';
const clone=value=>JSON.parse(JSON.stringify(value));
const fail=code=>{throw Object.assign(new Error(code),{code});};
const ordered=value=>Array.isArray(value)?value.map(ordered):value&&typeof value==='object'
  ?Object.fromEntries(Object.keys(value).sort().map(key=>[key,ordered(value[key])])):value;
const same=(a,b)=>JSON.stringify(ordered(a))===JSON.stringify(ordered(b));
const cell=(character,attempt)=>`${character}_${attempt}`;
const scalar=id=>typeof id==='number'&&Number.isSafeInteger(id)||typeof id==='string'&&/^[A-Za-z0-9_-]+$/.test(id);
export function accessMessage(error){
  if(error?.code==='BURMESE_CONFLICT')return 'This record changed elsewhere. Your requested change is retained for review.';
  if(error?.code==='BURMESE_STORAGE_UNAVAILABLE')return 'This browser could not retain your change. Keep the page open and export your writing before leaving.';
  if(error?.code==='BURMESE_RECONCILIATION_REQUIRED'||error?.uncertain)
    return 'A save is unconfirmed. Check pending changes or export your writing; it will not be sent again automatically.';
  return 'Burmese access could not be verified. Sign in and reload. Retained writing and pending changes stay with their original account.';
}

// Shared by the real React entrypoints. Tests replace only Auth, HTTP and storage.
export function createBurmeseStudy({createClient,fetchImpl,storage,randomUUID=()=>crypto.randomUUID()}){
  let owner=null,epoch=0,catalogue=null,marks={},marksLoaded=false,error=null;
  const listeners=new Set(),inFlight=new Set(),memoryInk=new Map();
  const writer=randomUUID();
  const key=(kind,uid,id)=>PREFIX+kind+':'+uid+':'+id;
  function save(kind,uid,id,value){
    try{storage.setItem(key(kind,uid,id),JSON.stringify(value));}
    catch{fail('BURMESE_STORAGE_UNAVAILABLE');}
  }
  function entries(kind,uid){
    const out=[],prefix=key(kind,uid,'');
    try{
      for(let i=0;i<storage.length;i++){
        const name=storage.key(i);
        if(!name?.startsWith(prefix))continue;
        const value=JSON.parse(storage.getItem(name));
        if(!value||value.version!==1||value.owner!==uid)fail('BURMESE_RECOVERY_REQUIRED');
        out.push(value);
      }
    }catch(e){if(e.code)throw e;fail('BURMESE_RECOVERY_REQUIRED');}
    return out;
  }
  function pending(uid=owner){return uid?entries('operation',uid).filter(op=>op.status!=='confirmed'):[];}
  function state(){return clone({owner,version:epoch,catalogue,marks,marksLoaded,error,pending:pending()});}
  function emit(){for(const listener of listeners){try{listener(state());}catch{/* listeners cannot disable fencing */}}}
  function invalidate(message){epoch++;owner=null;catalogue=null;marks={};marksLoaded=false;error=message||'Sign-in changed. Reload to verify your account.';emit();}
  const access=createVerifiedRest({projectRef,publishableKey,createClient,fetchImpl,
    resources:{burmese_app_v_consonant_summary:['GET'],burmese_app_words:['GET','PATCH'],
      burmese_app_writing_marks:['GET','POST','PATCH','DELETE']},
    onInvalidate:()=>invalidate()});
  function failed(cause,generation){
    if(generation===epoch){
      if(cause.code==='BURMESE_CONFLICT'||cause.code==='BURMESE_RECONCILIATION_REQUIRED'||cause.code==='BURMESE_STORAGE_UNAVAILABLE'){
        error=accessMessage(cause);emit();
      }else invalidate(accessMessage(cause));
    }
    return cause;
  }
  async function begin(uid=owner){
    const generation=epoch;
    let lease;
    try{
      lease=await access.begin();
      if(generation!==epoch||(uid&&lease.uid!==uid))fail('TECHNICAL_SESSION_CHANGED');
      return {lease,generation,uid:lease.uid};
    }catch(e){if(lease)access.release(lease);throw failed(e,generation);}
  }
  async function fence(op){
    await access.assert(op.lease);
    if(op.generation!==epoch||(owner&&owner!==op.uid))fail('TECHNICAL_SESSION_CHANGED');
  }
  async function loadCatalogue(){
    const op=await begin();
    try{
      const [consonants,words]=await Promise.all([
        access.request(op.lease,'burmese_app_v_consonant_summary',{query:'select=*&order=display_order'}),
        access.request(op.lease,WORDS,{query:'select=*&or=(is_filler.is.null,is_filler.eq.false)'})]);
      await fence(op);
      if(!Array.isArray(consonants.data)||!Array.isArray(words.data))fail('BURMESE_RESPONSE_INVALID');
      owner=op.uid;catalogue={consonants:consonants.data,words:words.data};error=null;emit();
      return state();
    }catch(e){throw failed(e,op.generation);}finally{access.release(op.lease);}
  }
  async function loadMarks(){
    const op=await begin();
    try{
      const result=await access.request(op.lease,MARKS,{query:'select=*'});
      await fence(op);
      if(!Array.isArray(result.data))fail('BURMESE_RESPONSE_INVALID');
      const next={};
      for(const row of result.data){
        if(!row.character||!Number.isSafeInteger(row.attempt)||!scalar(row.id)||next[cell(row.character,row.attempt)])
          fail('BURMESE_RESPONSE_INVALID');
        next[cell(row.character,row.attempt)]=row;
      }
      owner=op.uid;marks=next;marksLoaded=true;error=null;emit();return state();
    }catch(e){throw failed(e,op.generation);}finally{access.release(op.lease);}
  }
  function prepare(kind,item,table,base,method,body,query){
    if(!owner)fail('TECHNICAL_SIGN_IN_REQUIRED');
    if(pending().some(op=>op.item===item))fail('BURMESE_RECONCILIATION_REQUIRED');
    const intent={version:1,id:randomUUID(),owner,kind,item,table,base:clone(base),method,
      body:body===undefined?null:clone(body),query,status:'prepared',createdAt:new Date().toISOString()};
    save('operation',owner,intent.id,intent);emit();return intent;
  }
  async function readCurrent(op,intent){
    const result=await access.request(op.lease,intent.table,{query:intent.query+'&select=*'});
    await fence(op);
    if(!Array.isArray(result.data)||result.data.length>1)fail('BURMESE_RESPONSE_INVALID');
    return result.data[0]||null;
  }
  function confirmedRow(intent,result){
    if(!Array.isArray(result)||result.length!==1)fail('BURMESE_WRITE_UNCONFIRMED');
    const row=result[0];
    if(intent.method==='DELETE'){
      if(!same(row,intent.base))fail('BURMESE_WRITE_UNCONFIRMED');return null;
    }
    if(!scalar(row.id)||(intent.base&&row.id!==intent.base.id))fail('BURMESE_WRITE_UNCONFIRMED');
    if(intent.kind==='mark'&&(row.character!==intent.body?.character&&row.character!==intent.base?.character||
       row.attempt!==(intent.body?.attempt??intent.base?.attempt)||row.passed!==true))fail('BURMESE_WRITE_UNCONFIRMED');
    if(intent.kind==='filler'&&row.is_filler!==true)fail('BURMESE_WRITE_UNCONFIRMED');
    for(const name of Object.keys(intent.base||{})){
      if(/owner|user.*id/i.test(name)&&!same(row[name],intent.base[name]))fail('BURMESE_WRITE_UNCONFIRMED');
    }
    // Ownership/other existing metadata must not be copied from the active session.
    return row;
  }
  function publishResult(intent,row){
    if(intent.kind==='mark'){
      if(row)marks[cell(row.character,row.attempt)]=row;
      else delete marks[cell(intent.base.character,intent.base.attempt)];
    }else if(catalogue){catalogue.words=catalogue.words.filter(word=>word.id!==intent.base.id);}
  }
  async function execute(intent){
    if(!owner||owner!==intent.owner)fail('TECHNICAL_SESSION_CHANGED');
    if(inFlight.has(intent.id))fail('BURMESE_SAVE_IN_PROGRESS');
    if(intent.status==='dispatched'||intent.status==='uncertain'||intent.status==='conflict')fail('BURMESE_RECONCILIATION_REQUIRED');
    inFlight.add(intent.id);
    let op,dispatched=false;
    try{
      op=await begin(intent.owner);
      const current=await readCurrent(op,intent);
      if(!same(current,intent.base)){
        intent.status='conflict';intent.remote=current;save('operation',intent.owner,intent.id,intent);fail('BURMESE_CONFLICT');
      }
      intent.status='dispatched';save('operation',intent.owner,intent.id,intent);
      await fence(op);
      dispatched=true;
      const result=await access.request(op.lease,intent.table,{method:intent.method,
        query:intent.method==='POST'?'':intent.query,
        body:intent.method==='DELETE'?undefined:intent.body,prefer:'return=representation'});
      await fence(op);
      const row=confirmedRow(intent,result.data);
      intent.status='confirmed';intent.confirmedAt=new Date().toISOString();intent.result=row;
      save('operation',intent.owner,intent.id,intent);
      publishResult(intent,row);error=null;emit();return state();
    }catch(e){
      if(dispatched)intent.status='uncertain';
      else if(intent.status!=='conflict')intent.status='blocked';
      // The pre-dispatch receipt is already durable. A later storage fault must
      // not prevent a denied/stale request from clearing private display state.
      try{save('operation',intent.owner,intent.id,intent);}
      finally{if(op)failed(e,op.generation);}
      throw e;
    }finally{if(op)access.release(op.lease);inFlight.delete(intent.id);}
  }
  async function toggleMark(character,attempt){
    if(typeof character!=='string'||!character||!Number.isSafeInteger(attempt)||attempt<1)fail('BURMESE_MARK_INVALID');
    const base=marks[cell(character,attempt)]||null;
    const query=base?'id=eq.'+encodeURIComponent(base.id):'character=eq.'+encodeURIComponent(character)+'&attempt=eq.'+attempt;
    const method=base?(base.passed?'DELETE':'PATCH'):'POST';
    const body=base?(base.passed?null:{passed:true}):{character,attempt,passed:true};
    return execute(prepare('mark','mark:'+cell(character,attempt),MARKS,base,method,body,query));
  }
  async function markFiller(id){
    const base=catalogue?.words.find(word=>word.id===id);
    if(!base||!scalar(id))fail('BURMESE_WORD_UNAVAILABLE');
    return execute(prepare('filler','word:'+id,WORDS,base,'PATCH',{is_filler:true},'id=eq.'+encodeURIComponent(id)));
  }
  async function retry(id){
    const intent=pending().find(op=>op.id===id);
    if(!intent||!['prepared','blocked'].includes(intent.status))fail('BURMESE_RECONCILIATION_REQUIRED');
    return execute(intent);
  }
  async function checkPending(){
    const list=pending(),op=await begin();
    try{
      for(const intent of list){
        if(intent.owner!==op.uid||inFlight.has(intent.id))fail('BURMESE_SAVE_IN_PROGRESS');
        const remote=await readCurrent(op,intent);
        let observed=false;
        if(intent.method==='DELETE')observed=remote===null;
        else if(remote){try{confirmedRow(intent,[remote]);observed=true;}catch{/* retain uncertainty */}}
        if(observed){
          intent.status='confirmed';intent.result=remote;intent.confirmation='observed-readback';
          save('operation',intent.owner,intent.id,intent);publishResult(intent,remote);
        }else if(!same(remote,intent.base)){
          intent.status='conflict';intent.remote=remote;save('operation',intent.owner,intent.id,intent);
        }
        // An unchanged read after uncertain dispatch is not permission to resend.
      }
      error=null;emit();return state();
    }catch(e){throw failed(e,op.generation);}finally{access.release(op.lease);}
  }
  function inkEntries(uid){
    const all=new Map(entries('ink',uid).map(entry=>[entry.id,entry]));
    for(const entry of memoryInk.values())if(entry.owner===uid)all.set(entry.id,entry);
    return [...all.values()];
  }
  function readInk(uid,which){
    if(!uid||uid!==owner)fail('TECHNICAL_SESSION_CHANGED');
    const versions=inkEntries(uid).filter(entry=>entry.cell===which).sort((a,b)=>b.updatedAt-a.updatedAt||b.revision-a.revision);
    return clone(versions[0]?.strokes||[]);
  }
  function writeInk(uid,which,strokes){
    if(!uid||uid!==owner)fail('TECHNICAL_SESSION_CHANGED');
    if(typeof which!=='string'||!Array.isArray(strokes))fail('BURMESE_INK_INVALID');
    const id=encodeURIComponent(which)+':'+writer;
    const prior=memoryInk.get(uid+':'+id);
    const value={version:1,id,owner:uid,cell:which,writer,revision:(prior?.revision||0)+1,updatedAt:Date.now(),strokes:clone(strokes)};
    // Each writer has an independent local record. Another tab cannot overwrite it.
    memoryInk.set(uid+':'+id,value);save('ink',uid,id,value);
  }
  function exportRecovery(){
    if(!owner)fail('TECHNICAL_SIGN_IN_REQUIRED');
    const storageReadErrors=[];
    let operations=[],ink=[];
    try{operations=entries('operation',owner);}catch{storageReadErrors.push('operations-unreadable');}
    try{ink=inkEntries(owner);}catch{
      storageReadErrors.push('stored-ink-unreadable');
      ink=[...memoryInk.values()].filter(entry=>entry.owner===owner);
    }
    // A partial export is labeled explicitly; unreadable stored bytes are never replaced.
    return clone({format:'burmese-private-recovery-v1',owner,operations,ink,storageReadErrors});
  }
  return Object.freeze({state,subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);},
    loadCatalogue,loadMarks,toggleMark,markFiller,retry,checkPending,readInk,writeInk,exportRecovery,
    close(){access.close();}});
}
