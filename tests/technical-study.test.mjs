import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createBurmeseStudy} from '../src/services/technical-study.mjs';
import {createBurmeseConnection} from '../src/services/technical-connect.mjs';
import {origin,storageKey,publishableKey} from '../src/services/technical-config.mjs';
const A='10000000-0000-0000-0000-000000000001',B='10000000-0000-0000-0000-000000000002';
const user=id=>({id,is_anonymous:false,email_confirmed_at:'2026-01-01'});
const session=id=>({user:user(id),access_token:'fixture-token-'+id});
const response=data=>new Response(JSON.stringify(data),{status:200});
const code=expected=>error=>error.code===expected;
function memory(){
  const values=new Map([['existing-offline-data','retained']]);
  return {values,get length(){return values.size;},key:i=>[...values.keys()][i],getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
}
let serial=0;
function fixture(storage=memory()){
  const instance=++serial;let sequence=0,current=session(A),callback,verificationError=false,custom=null,verifiedCalls=0;
  let marks=[{id:20,character:'က',attempt:1,passed:false,legacy_owner:'original-owner'}];
  let words=[{id:10,burmese_word:'fixture',english_meaning:'fictional',is_filler:false,legacy_owner:'original-owner'}];
  const calls=[],configs=[],events=[];
  function select(rows,params){return rows.filter(row=>['id','character','attempt'].every(field=>!params.has(field)||String(row[field])===params.get(field).slice(3)));}
  async function reply(url,init){
    const address=new URL(url),table=address.pathname.split('/').pop(),params=address.searchParams;
    if(table==='burmese_app_v_consonant_summary')return response([{id:1,display_order:1,burmese_char:'က'}]);
    const rows=table==='burmese_app_words'?words:marks,matched=select(rows,params);
    if(init.method==='GET')return response(matched);
    const body=init.body?JSON.parse(init.body):null;
    if(init.method==='POST'){
      const row={id:99,...body};marks.push(row);return response([row]);
    }
    if(init.method==='PATCH'){
      for(const row of matched)Object.assign(row,body);
      return response(matched);
    }
    if(init.method==='DELETE'){marks=marks.filter(row=>!matched.includes(row));return response(matched);}
    throw Error('Unexpected fixture request');
  }
  const controller=createBurmeseStudy({storage,randomUUID:()=>`fixture-${instance}-${++sequence}`,
    createClient:(...args)=>{
      configs.push(args);return {auth:{
        getSession:async()=>({data:{session:current}}),
        getUser:async token=>{verifiedCalls++;assert.equal(token,current?.access_token);return verificationError?{error:Error('denied')}:{data:{user:current?.user}};},
        onAuthStateChange:cb=>{callback=cb;return {data:{subscription:{unsubscribe(){}}}};}
      }};
    },
    fetchImpl:async(url,init)=>{calls.push({url,init});return(custom||reply)(url,init);}
  });
  controller.subscribe(snapshot=>events.push(snapshot));
  return {controller,storage,calls,configs,events,reply,
    get marks(){return marks;},get words(){return words;},get verifiedCalls(){return verifiedCalls;},
    set marks(value){marks=value;},set words(value){words=value;},set respond(value){custom=value;},
    set current(value){current=value;},failVerification(){verificationError=true;},
    event(id){current=id?session(id):null;callback(id?'SIGNED_IN':'SIGNED_OUT',current);}
  };
}

test('actual catalogue controller uses one verified Technical lease and unchanged table/view names',async()=>{
  const f=fixture(),snapshot=await f.controller.loadCatalogue();
  assert.equal(snapshot.owner,A);assert.equal(snapshot.catalogue.words[0].id,10);assert.equal(f.verifiedCalls,1);
  assert.equal(f.configs[0][0],origin);assert.equal(f.configs[0][2].auth.storageKey,storageKey);
  assert.deepEqual(f.calls.map(call=>new URL(call.url).pathname.split('/').pop()),['burmese_app_v_consonant_summary','burmese_app_words']);
  for(const call of f.calls){assert.equal(call.init.headers.Authorization,'Bearer fixture-token-'+A);assert.notEqual(call.init.headers.Authorization,'Bearer '+publishableKey);}
});

test('signed-out and failed independent verification dispatch no Data API request',async()=>{
  for(const denied of ['out','verification']){
    const f=fixture();if(denied==='out')f.current=null;else f.failVerification();
    await assert.rejects(f.controller.loadCatalogue());assert.equal(f.calls.length,0);assert.equal(f.controller.state().owner,null);
  }
});

test('server verification failure without Auth event clears published private state but retains ink',async()=>{
  const f=fixture();await f.controller.loadMarks();f.controller.writeInk(A,'က_1',[[{x:1,y:2}]]);
  f.failVerification();await assert.rejects(f.controller.loadMarks());
  assert.equal(f.controller.state().owner,null);assert.deepEqual(f.events.at(-1).marks,{});
  assert.ok([...f.storage.values.values()].some(value=>value.includes('"x":1')));
});

test('403 without Auth event invalidates private catalogue and marks',async()=>{
  const f=fixture();await f.controller.loadCatalogue();await f.controller.loadMarks();
  f.respond=async()=>new Response(null,{status:403});
  await assert.rejects(f.controller.loadMarks(),code('TECHNICAL_REQUEST_REJECTED'));
  assert.equal(f.controller.state().owner,null);assert.equal(f.controller.state().catalogue,null);assert.deepEqual(f.controller.state().marks,{});
});

test('delayed body after account switch cannot publish old private data',async()=>{
  const f=fixture();f.respond=async()=>({ok:true,status:200,headers:new Headers(),text:async()=>{
    f.event(B);return '[{"id":20,"character":"က","attempt":1,"passed":true}]';
  }});
  await assert.rejects(f.controller.loadMarks());assert.equal(f.controller.state().owner,null);assert.deepEqual(f.controller.state().marks,{});
});

test('real mark PATCH and DELETE preserve original row identifiers under one lease per operation',async()=>{
  const f=fixture();await f.controller.loadMarks();
  const count=f.verifiedCalls;
  await f.controller.toggleMark('က',1);
  assert.equal(f.verifiedCalls,count+1);assert.equal(f.controller.state().marks['က_1'].id,20);
  assert.equal(f.marks[0].legacy_owner,'original-owner');
  const patch=f.calls.find(call=>call.init.method==='PATCH');assert.deepEqual(JSON.parse(patch.init.body),{passed:true});
  await f.controller.toggleMark('က',1);
  assert.equal(f.controller.state().marks['က_1'],undefined);assert.equal(f.marks.length,0);
  const deletion=f.calls.find(call=>call.init.method==='DELETE');assert.ok(deletion.url.includes('id=eq.20'));assert.equal(deletion.init.body,undefined);
  assert.equal(f.controller.state().pending.length,0);
});

test('new mark POST retains the original character and attempt without assigning an owner ID',async()=>{
  const f=fixture();await f.controller.loadMarks();await f.controller.toggleMark('ခ',4);
  const post=f.calls.find(call=>call.init.method==='POST');assert.deepEqual(JSON.parse(post.init.body),{character:'ခ',attempt:4,passed:true});
  assert.equal(f.controller.state().marks['ခ_4'].id,99);
  assert.equal(f.storage.values.get('existing-offline-data'),'retained');
});

test('filler change uses verified read-before-PATCH and leaves owner metadata untouched',async()=>{
  const f=fixture();await f.controller.loadCatalogue();await f.controller.markFiller(10);
  const patch=f.calls.find(call=>call.init.method==='PATCH');assert.deepEqual(JSON.parse(patch.init.body),{is_filler:true});
  assert.equal(f.words[0].legacy_owner,'original-owner');assert.equal(f.words[0].is_filler,true);
  assert.equal(f.controller.state().catalogue.words.length,0);
});

test('remote owner/row drift holds the original requested change instead of overwriting',async()=>{
  const f=fixture();await f.controller.loadMarks();f.marks[0].legacy_owner='changed-remotely';
  await assert.rejects(f.controller.toggleMark('က',1),code('BURMESE_CONFLICT'));
  assert.equal(f.calls.filter(call=>call.init.method!=='GET').length,0);
  const pending=f.controller.state().pending[0];assert.equal(pending.base.legacy_owner,'original-owner');assert.equal(pending.status,'conflict');
});

test('lost mutation acknowledgement is retained without blind retry and readback dispatches no write',async()=>{
  const f=fixture();await f.controller.loadMarks();
  f.respond=async(url,init)=>{const result=await f.reply(url,init);if(init.method==='PATCH')throw Error('lost after commit');return result;};
  await assert.rejects(f.controller.toggleMark('က',1),code('TECHNICAL_WRITE_UNCONFIRMED'));
  f.respond=null;await f.controller.loadMarks();
  const original=f.controller.state().pending[0],writes=f.calls.filter(call=>call.init.method!=='GET').length;
  assert.equal(original.status,'uncertain');assert.equal(original.owner,A);assert.deepEqual(original.body,{passed:true});
  await assert.rejects(f.controller.retry(original.id),code('BURMESE_RECONCILIATION_REQUIRED'));
  await assert.rejects(f.controller.toggleMark('က',1),code('BURMESE_RECONCILIATION_REQUIRED'));
  await f.controller.checkPending();
  assert.equal(f.controller.state().pending.length,0);assert.equal(f.calls.filter(call=>call.init.method!=='GET').length,writes);
  const receipt=f.controller.exportRecovery().operations.find(op=>op.id===original.id);
  assert.equal(receipt.createdAt,original.createdAt);assert.equal(receipt.confirmation,'observed-readback');
});

test('unchanged readback after an uncertain dispatch never authorizes a resend',async()=>{
  const f=fixture();await f.controller.loadMarks();
  f.respond=(url,init)=>init.method==='PATCH'?Promise.reject(Error('unknown delivery')):f.reply(url,init);
  await assert.rejects(f.controller.toggleMark('က',1));f.respond=null;await f.controller.loadMarks();
  const id=f.controller.state().pending[0].id;
  await f.controller.checkPending();assert.equal(f.controller.state().pending[0].status,'uncertain');
  await assert.rejects(f.controller.retry(id),code('BURMESE_RECONCILIATION_REQUIRED'));
  assert.equal(f.calls.filter(call=>call.init.method==='PATCH').length,1);
});

test('account change during read prevents mutation and keeps the original intent under the old owner',async()=>{
  const f=fixture();await f.controller.loadMarks();
  f.respond=async(url,init)=>{const result=await f.reply(url,init);f.event(B);return result;};
  await assert.rejects(f.controller.toggleMark('က',1));assert.equal(f.calls.filter(call=>call.init.method!=='GET').length,0);
  f.respond=null;await f.controller.loadMarks();assert.equal(f.controller.state().owner,B);assert.equal(f.controller.state().pending.length,0);
  f.event(A);await f.controller.loadMarks();const intent=f.controller.state().pending[0];
  assert.equal(intent.owner,A);assert.equal(intent.base.id,20);assert.equal(intent.status,'blocked');
});

test('account change after dispatch retains uncertainty and cannot settle against a later account',async()=>{
  const f=fixture();await f.controller.loadMarks();
  f.respond=async(url,init)=>{const result=await f.reply(url,init);if(init.method==='PATCH')f.event(B);return result;};
  await assert.rejects(f.controller.toggleMark('က',1));f.respond=null;await f.controller.loadMarks();
  assert.equal(f.controller.state().owner,B);assert.equal(f.controller.state().pending.length,0);
  f.event(A);await f.controller.loadMarks();assert.equal(f.controller.state().pending[0].status,'uncertain');
  assert.equal(f.calls.filter(call=>call.init.method==='PATCH').length,1);
});

test('durable operation journals preserve different pending requests from two tabs',async()=>{
  const shared=memory(),a=fixture(shared),b=fixture(shared);await a.controller.loadMarks();await b.controller.loadMarks();
  for(const f of [a,b])f.respond=(url,init)=>init.method==='POST'?Promise.reject(Error('uncertain')):f.reply(url,init);
  await assert.rejects(a.controller.toggleMark('ခ',2));await assert.rejects(b.controller.toggleMark('ဂ',3));
  a.respond=null;await a.controller.loadMarks();
  const pending=a.controller.state().pending;assert.equal(pending.length,2);assert.equal(new Set(pending.map(op=>op.id)).size,2);
  assert.deepEqual(new Set(pending.map(op=>op.body.attempt)),new Set([2,3]));
});

test('same-cell ink from two tabs remains in independent records and never crosses accounts',async()=>{
  const shared=memory(),a=fixture(shared),b=fixture(shared);await a.controller.loadMarks();await b.controller.loadMarks();
  a.controller.writeInk(A,'က_1',[[{x:1,y:1}]]);b.controller.writeInk(A,'က_1',[[{x:2,y:2}]]);
  const recovery=a.controller.exportRecovery();assert.equal(recovery.ink.length,2);
  assert.deepEqual(new Set(recovery.ink.map(item=>item.strokes[0][0].x)),new Set([1,2]));
  a.event(B);await a.controller.loadMarks();assert.throws(()=>a.controller.readInk(A,'က_1'),code('TECHNICAL_SESSION_CHANGED'));
  assert.equal(a.controller.exportRecovery().ink.length,0);
  a.event(A);await a.controller.loadMarks();assert.equal(a.controller.exportRecovery().ink.length,2);
  assert.doesNotMatch(JSON.stringify(recovery),/fixture-token|access_token|refresh_token/);
});

test('storage failure prevents mutation dispatch and keeps in-memory ink recoverable',async()=>{
  const f=fixture();await f.controller.loadMarks();
  const original=f.storage.setItem;f.storage.setItem=()=>{throw Error('full');};
  assert.throws(()=>f.controller.writeInk(A,'က_1',[[{x:8,y:9}]]),code('BURMESE_STORAGE_UNAVAILABLE'));
  await assert.rejects(f.controller.toggleMark('က',1),code('BURMESE_STORAGE_UNAVAILABLE'));
  assert.equal(f.calls.filter(call=>call.init.method!=='GET').length,0);
  f.storage.setItem=original;assert.equal(f.controller.exportRecovery().ink[0].strokes[0][0].x,8);
});

test('a later storage failure cannot prevent denied mutation access from clearing private display state',async()=>{
  const f=fixture();await f.controller.loadMarks();const set=f.storage.setItem;
  f.respond=(url,init)=>{
    if(init.method==='PATCH'){f.storage.setItem=()=>{throw Error('full after dispatch');};return new Response(null,{status:403});}
    return f.reply(url,init);
  };
  await assert.rejects(f.controller.toggleMark('က',1),code('BURMESE_STORAGE_UNAVAILABLE'));
  assert.equal(f.controller.state().owner,null);assert.deepEqual(f.controller.state().marks,{});
  f.storage.setItem=set;f.respond=null;await f.controller.loadMarks();
  const pending=f.controller.state().pending[0];assert.equal(pending.status,'dispatched');
  await assert.rejects(f.controller.retry(pending.id),code('BURMESE_RECONCILIATION_REQUIRED'));
  assert.equal(f.calls.filter(call=>call.init.method==='PATCH').length,1);
});

test('private recovery export can retain memory ink when storage reads fail and labels the missing portions',async()=>{
  const f=fixture();await f.controller.loadMarks();f.controller.writeInk(A,'က_1',[[{x:6,y:7}]]);
  await f.controller.toggleMark('က',1);
  const original=new Map(f.storage.values);f.storage.getItem=()=>{throw Error('storage unreadable');};
  const backup=f.controller.exportRecovery();
  assert.equal(backup.owner,A);assert.equal(backup.ink[0].strokes[0][0].x,6);
  assert.deepEqual(backup.storageReadErrors,['operations-unreadable','stored-ink-unreadable']);
  assert.deepEqual(f.storage.values,original);
});

test('dedicated sign-in uses only the Technical PKCE storage and verifies sign-out',async()=>{
  const calls=[],configs=[];
  const connection=createBurmeseConnection((...args)=>{configs.push(args);return {auth:{
    exchangeCodeForSession:async code=>{calls.push(['exchange',code]);return {};},getUser:async()=>({data:{user:user(A)}}),
    signInWithOAuth:async value=>{calls.push(['oauth',value]);return {};},signOut:async value=>{calls.push(['signout',value]);return {};},
    getSession:async()=>({data:{session:null}})
  }};});
  await connection.finish('fictional-code');await connection.signIn('https://fixture.invalid/technical-connect.html');await connection.signOut();
  assert.equal(configs[0][0],origin);assert.equal(configs[0][2].auth.storageKey,storageKey);assert.equal(configs[0][2].auth.flowType,'pkce');
  assert.deepEqual(calls[2],['signout',{scope:'local'}]);await assert.rejects(connection.signIn('http://example.invalid/callback'));
});

test('active JSX callers route through the tested controller; historical source remains a separate dependency',()=>{
  const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');
  const writing=readFileSync(new URL('../src/components/WritingSection.jsx',import.meta.url),'utf8');
  assert.match(app,/client\.loadCatalogue\(/);assert.match(app,/client\.markFiller\(/);
  assert.match(writing,/client\.loadMarks\(/);assert.match(writing,/client\.toggleMark\(/);
  assert.match(writing,/client\.writeInk\(owner,cellId/);assert.match(writing,/client\.subscribe\(setSnapshot\)/);
  assert.doesNotMatch(app+writing,/fetch\(|Authorization|SB_KEY|SUPABASE_KEY/);
});
