// Actual Vite production output and provenance-verified original static data.
// All Auth, REST and external assets remain isolated fictional fixtures.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const root=path.resolve(__dirname,'..');
const dist=path.join(root,'dist'),base='/Burmese_study_app_advanced/';
const A='10000000-0000-0000-0000-000000000001',B='10000000-0000-0000-0000-000000000002';
const sdk=`(()=>{let current={user:{id:'${A}',is_anonymous:false,email_confirmed_at:'2026-01-01'},access_token:'fixture-token-${A}'};const callbacks=[];
window.fixtureSwitch=id=>{current=id?{user:{id,is_anonymous:false,email_confirmed_at:'2026-01-01'},access_token:'fixture-token-'+id}:null;callbacks.forEach(cb=>cb(id?'SIGNED_IN':'SIGNED_OUT',current));};
window.supabase={createClient:(origin,key,options)=>{if(origin!=='https://ulgrfumbwjovbjzjiems.supabase.co'||options.auth.storageKey!=='sb-ulgrfumbwjovbjzjiems-auth-token')throw Error('Wrong project');return {auth:{getSession:async()=>({data:{session:current}}),getUser:async()=>({data:{user:current?.user}}),onAuthStateChange:cb=>{callbacks.push(cb);return {data:{subscription:{unsubscribe(){}}}};}}};}};})();`;

(async()=>{
  for(const entry of ['index.html','technical-connect.html']){
    const html=fs.readFileSync(path.join(dist,entry),'utf8');
    assert.doesNotMatch(html,/\/src\//,'Run npm run build; source imports must not remain.');
    const assets=[...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map(match=>match[1]).filter(url=>url.startsWith(base+'assets/'));
    assert.ok(assets.length>0,'Both production entrypoints must contain assets under the unchanged base.');
    for(const asset of assets)assert.ok(fs.statSync(path.join(dist,asset.slice(base.length))).isFile(),asset);
  }
  if(process.env.OL3C_BUILD_ONLY==='1'){
    console.log('OL3C_BURMESE_BUILD_ARTIFACTS_PASS');return;
  }
  const {chromium}=require('playwright');
  const server=http.createServer((req,res)=>{
    try{
      const pathname=decodeURIComponent(new URL(req.url,'http://fixture.invalid').pathname);
      if(!pathname.startsWith(base)){res.writeHead(404).end();return;}
      const relative=pathname.slice(base.length)||'index.html',file=path.resolve(dist,relative);
      if(!file.startsWith(dist+path.sep)){res.writeHead(404).end();return;}
      const content=fs.readFileSync(file),types={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
      res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(content);
    }catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin=`http://127.0.0.1:${server.address().port}`;
  const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined})
    .catch(error=>{server.close();throw error;});
  const context=await browser.newContext();
  let remote={id:20,character:'က',attempt:1,passed:false,legacy_owner:'original-owner'},mode='lost',writes=0,denyReads=false;
  const unexpected=[],errors=[];
  const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,OPTIONS'};
  await context.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin===origin&&url.pathname.startsWith(base))return route.continue();
    if(url.hostname==='cdn.jsdelivr.net'&&url.pathname.includes('@supabase/supabase-js@2.118.0/'))return route.fulfill({contentType:'text/javascript',headers:cors,body:sdk});
    if(url.hostname==='fonts.googleapis.com')return route.fulfill({contentType:'text/css',headers:cors,body:''});
    if(url.origin==='https://ulgrfumbwjovbjzjiems.supabase.co'&&url.pathname.startsWith('/rest/v1/')){
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors,body:''});
      assert.match(req.headers().authorization,/^Bearer fixture-token-/);
      const uid=req.headers().authorization.slice('Bearer fixture-token-'.length),table=url.pathname.split('/').pop();
      if(req.method()==='GET'){
        if(denyReads)return route.fulfill({status:403,headers:cors,body:''});
        const data=table==='burmese_app_writing_marks'?(uid===A&&remote?[remote]:[]):[];
        return route.fulfill({contentType:'application/json',headers:cors,body:JSON.stringify(data)});
      }
      writes++;
      assert.equal(uid,A);assert.equal(req.method(),'PATCH');
      assert.deepEqual(req.postDataJSON(),{passed:true});remote={...remote,...req.postDataJSON()};
      if(mode==='lost')return route.abort('failed');
      return route.fulfill({contentType:'application/json',headers:cors,body:JSON.stringify([remote])});
    }
    unexpected.push(url.origin+url.pathname);return route.abort();
  });
  try{
    const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
    await page.goto(origin+base);
    await page.getByText('Signed in to Burmese study.',{exact:true}).waitFor();
    await page.getByRole('button',{name:/Consonants/}).click();
    for(const name of ['Consonants (36)','Conjuncts (7)','Vowels (11)','Finals (11)','Markers (4)'])
      await page.getByRole('button',{name,exact:true}).waitFor();
    await page.getByText('အ',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Conjuncts (7)',exact:true}).click();
    await page.getByText('ငြ',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Vowels (11)',exact:true}).click();
    assert.equal(await page.getByText('vowel sign',{exact:true}).count(),11);
    await page.getByRole('button',{name:'Finals (11)',exact:true}).click();
    await page.getByText('သ်',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Markers (4)',exact:true}).click();
    await page.getByText('virama',{exact:true}).waitFor();
    await page.getByRole('button',{name:'← Home',exact:true}).click();
    await page.getByRole('button',{name:/Writing/}).click();
    const canvas=page.getByLabel('Writing area for က');await canvas.waitFor();
    assert.equal(await page.locator('canvas').count(),36);
    assert.equal(await page.getByLabel('Writing area for အ',{exact:true}).count(),1);
    const box=await canvas.boundingBox();
    // Draw inside the canvas, below its overlaid clear/mark controls.
    await page.mouse.move(box.x+30,box.y+45);await page.mouse.down();await page.mouse.move(box.x+65,box.y+80,{steps:4});await page.mouse.up();
    const originalInk=await page.evaluate(uid=>Object.keys(localStorage).filter(key=>key.startsWith('ol3c-burmese:v1:ink:'+uid+':')).map(key=>JSON.parse(localStorage.getItem(key))),A);
    assert.equal(originalInk.length,1);assert.ok(originalInk[0].strokes[0].length>=2);
    await page.getByRole('button',{name:'Toggle writing mark for က'}).click();
    await page.waitForFunction(()=>!document.querySelector('canvas'));
    const intents=await page.evaluate(uid=>Object.keys(localStorage).filter(key=>key.startsWith('ol3c-burmese:v1:operation:'+uid+':')).map(key=>JSON.parse(localStorage.getItem(key))),A);
    assert.equal(intents.length,1);assert.equal(intents[0].status,'uncertain');assert.equal(writes,1);
    await page.evaluate(uid=>window.fixtureSwitch(uid),B);await page.getByRole('button',{name:'Reload writing'}).click();await canvas.waitFor();
    assert.equal(await canvas.evaluate(node=>node.getContext('2d').getImageData(0,0,120,120).data.some(value=>value!==0)),false);
    await page.evaluate(uid=>window.fixtureSwitch(uid),A);await page.getByRole('button',{name:'Reload writing'}).click();await canvas.waitFor();
    assert.equal(await canvas.evaluate(node=>node.getContext('2d').getImageData(0,0,120,120).data.some(value=>value!==0)),true);
    mode='ok';await page.getByRole('button',{name:'Check pending changes'}).click();
    await page.waitForFunction(()=>!document.body.textContent.includes('1 pending change(s)'));
    assert.equal(writes,1);assert.equal(remote.legacy_owner,'original-owner');
    denyReads=true;await page.getByRole('button',{name:'Reload access'}).click();await page.waitForFunction(()=>!document.querySelector('canvas'));
    const stillRetained=await page.evaluate(uid=>Object.keys(localStorage).filter(key=>key.startsWith('ol3c-burmese:v1:ink:'+uid+':')).map(key=>JSON.parse(localStorage.getItem(key))),A);
    assert.deepEqual(stillRetained,originalInk);assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
    console.log('OL3C_BURMESE_PRODUCTION_BUILD_ISOLATED_BROWSER_PASS');
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
