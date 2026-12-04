import React,{useEffect,useState} from 'react';

export default function OwnerPasswordSetup({supabase}){
 const [session,setSession]=useState(null);
 const [loading,setLoading]=useState(true);
 const [password,setPassword]=useState('');
 const [confirm,setConfirm]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [saved,setSaved]=useState(false);
 const [emailSent,setEmailSent]=useState(false);
 useEffect(()=>{
  let alive=true;
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{
   if(alive){setSession(next);if(next)setError('');}
  });
  (async()=>{
   try{
    const url=new URL(window.location.href);
    const hash=new URLSearchParams(url.hash.replace(/^#/,''));
    const code=url.searchParams.get('code');
    const tokenHash=url.searchParams.get('token_hash')||url.searchParams.get('token')||hash.get('token_hash');
    const type=url.searchParams.get('type')||hash.get('type')||'recovery';
    let authError=null;
    if(code){
     const result=await supabase.auth.exchangeCodeForSession(code);
     authError=result.error;
    }else if(tokenHash && type==='recovery'){
     const result=await supabase.auth.verifyOtp({token_hash:tokenHash,type:'recovery'});
     authError=result.error;
    }else{
     const accessToken=hash.get('access_token');
     const refreshToken=hash.get('refresh_token');
     if(accessToken && refreshToken){
      const result=await supabase.auth.setSession({access_token:accessToken,refresh_token:refreshToken});
      authError=result.error;
     }
    }
    if(authError)throw authError;
    const {data,error:getError}=await supabase.auth.getSession();
    if(getError)throw getError;
    if(!alive)return;
    setSession(data?.session||null);
    if(!data?.session)setError('The recovery link did not provide a valid session. Please request a new password email and open its button directly.');
    // Remove one-time credentials from the address bar after they have been exchanged.
    if(code||tokenHash||hash.has('access_token')) window.history.replaceState({},'',url.pathname+'?owner-set-password=1');
   }catch(e){
    if(alive)setError(e?.message||'Could not verify the password setup link.');
   }finally{if(alive)setLoading(false);}
  })();
  return()=>{alive=false;subscription.unsubscribe();};
 },[supabase]);
 async function resend(){
  setBusy(true);setError('');setEmailSent(false);
  const {error:sendError}=await supabase.auth.resetPasswordForEmail('memonaaslam00@gmail.com',{redirectTo:'https://sunora-channel-partner.vercel.app/?owner-set-password=1'});
  setBusy(false);
  if(sendError){setError(sendError.message);return;}
  setEmailSent(true);
 }
 async function submit(e){
  e.preventDefault();setError('');
  if(password.length<10){setError('Please use at least 10 characters.');return;}
  if(password!==confirm){setError('The passwords do not match.');return;}
  if(!session){setError('Your secure password link is not active. Request a new Owner password setup email.');return;}
  setBusy(true);
  const {error:saveError}=await supabase.auth.updateUser({password});
  setBusy(false);
  if(saveError){setError(saveError.message);return;}
  setSaved(true);
  window.history.replaceState({},'',window.location.pathname);
 }
 return <main className="sunora-owner-page"><section className="owner-panel" style={{maxWidth:520,margin:'10vh auto',padding:28}}>
  <div className="owner-brand" style={{marginBottom:24}}><img src="/sunora-logo.png" alt="SUNORA™"/><span>OWNERS PRIVATE PORTAL</span></div>
  {loading?<><h1>Verifying your secure link…</h1><p>Please wait while SUNORA™ verifies your password setup link.</p></>:saved?<><h1>Password created successfully</h1><p>Your SUNORA™ Owner password is saved. You can now enter your private Owner dashboard.</p><button className="owner-out" onClick={()=>{window.location.replace('/');}}>Continue to Owner Portal</button></>:!session?<><h1>Secure link not active</h1><div className="owner-alert">{error||'This password setup link could not establish a secure session. It may have expired or already been used.'}</div><p>{emailSent?'A fresh password setup email has been requested. Open the newest message in Gmail and tap its button.':'Request a fresh password setup email. It will be sent to your registered Owner email address.'}</p>{error&&<div className="owner-alert">{error}</div>}<button className="owner-out" onClick={resend} disabled={busy}>{busy?'Sending…':emailSent?'Send another email':'Send fresh password setup email'}</button><a className="owner-out" href="/" style={{display:'inline-flex',textDecoration:'none',marginTop:12}}>Go to Owner Login</a></>:<><h1>Create your Owner password</h1><p>Choose a password of at least 10 characters for your private SUNORA™ Owner portal.</p>{error&&<div className="owner-alert">{error}</div>}<form className="form-stack" onSubmit={submit}><label>New password<input type="password" required minLength={10} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><label>Confirm password<input type="password" required minLength={10} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label><button className="owner-out" disabled={busy}>{busy?'Saving password…':'Save Owner Password'}</button></form></>}
 </section></main>;
}