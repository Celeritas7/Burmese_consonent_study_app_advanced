import { origin,publishableKey,storageKey } from './technical-config.mjs';

export function createBurmeseConnection(createClient){
  const client=createClient(origin,publishableKey,{auth:{storageKey,persistSession:true,
    autoRefreshToken:true,detectSessionInUrl:false,flowType:'pkce'}});
  return Object.freeze({
    async finish(code){
      if(code){const result=await client.auth.exchangeCodeForSession(code);if(result.error)throw Error('Sign-in failed');}
      const result=await client.auth.getUser();
      if(result.error||!result.data?.user?.id||result.data.user.is_anonymous||!result.data.user.email_confirmed_at)
        throw Error('Sign-in required');
    },
    async signIn(callback){
      const address=new URL(callback);
      if(address.protocol!=='https:'&&!(address.protocol==='http:'&&['localhost','127.0.0.1'].includes(address.hostname)))
        throw Error('Unsupported callback');
      address.search='';address.hash='';
      const result=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:address.href}});
      if(result.error)throw Error('Sign-in failed');
    },
    async signOut(){
      const result=await client.auth.signOut({scope:'local'});
      if(result.error)throw Error('Sign-out unconfirmed');
      const check=await client.auth.getSession();
      if(check.error||check.data?.session)throw Error('Sign-out unconfirmed');
    }
  });
}

if(typeof document!=='undefined'){
  const status=document.getElementById('status'),signin=document.getElementById('signin'),signout=document.getElementById('signout');
  const address=new URL(location.href),code=address.searchParams.get('code'),error=address.searchParams.has('error')||address.hash.includes('error=');
  history.replaceState(null,'',address.pathname);
  if(!window.supabase){status.textContent='Burmese sign-in is unavailable. Reload when online. Your retained writing has not been deleted.';}
  else{
    const connection=createBurmeseConnection((...args)=>window.supabase.createClient(...args));
    connection.finish(error?null:code).then(()=>{
      status.textContent='Signed in. Return to Burmese study to check access.';signout.hidden=false;
    },()=>{status.textContent='Sign in with your approved Burmese account to continue.';}).finally(()=>{signin.disabled=false;});
    signin.onclick=async()=>{
      signin.disabled=true;
      try{await connection.signIn(new URL('./technical-connect.html',location.href).href);}
      catch{status.textContent='Sign-in could not start. Check your connection and retry.';signin.disabled=false;}
    };
    signout.onclick=async()=>{
      signout.disabled=true;
      try{await connection.signOut();status.textContent='Signed out of Burmese study. Retained writing stays on this device.';signout.hidden=true;}
      catch{status.textContent='Sign-out is not confirmed. Please retry.';}
      finally{signout.disabled=false;}
    };
  }
}
