import React,{useEffect,useState} from 'react';

export default function OwnerPasswordSetup({supabase}){
 const [session,setSession]=useState(null);
 const [loading,setLoading]=useState(true);
 const [password,setPassword]=useState('');
 const [confirm,setConfirm]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [saved,setSaved]=useState(false);
 useEffect(()=>{
  let alive=true;
  supabase.auth.getSession().then(({data,error})=>{
   if(!alive)return;
   if(error)setError(error.message);
   setSession(data?.session||null);
   setLoading(false);
  });
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{if(alive)setSession(next);});
  return()=>{alive=false;subscription.unsubscribe();};
 },[supabase]);
 async function submit(e){
  e.preventDefault();setError('');
  if(password.length<10){setError('Please use at least 10 characters.');return;}
  if(password!==confirm){setError('The passwords do not match.');return;}
  if(!session){setError('Your secure password link has expired or was already used. Request a new Owner password setup email.');return;}
  setBusy(true);
  const {error:saveError}=await supabase.auth.updateUser({password});
  setBusy(false);
  if(saveError){setError(saveError.message);return;}
  setSaved(true);
  window.history.replaceState({},'',window.location.pathname);
 }
 return <main className="sunora-owner-page"><section className="owner-panel" style={{maxWidth:520,margin:'10vh auto',padding:28}}>
  <div className="owner-brand" style={{marginBottom:24}}><img src="/sunora-logo.png" alt="SUNORA™"/><span>OWNERS PRIVATE PORTAL</span></div>
  {loading?<><h1>Verifying your secure link…</h1><p>Please wait while SUNORA™ verifies your password setup link.</p></>:saved?<><h1>Password created successfully</h1><p>Your SUNORA™ Owner password is saved. You can now enter your private Owner dashboard.</p><button className="owner-out" onClick={()=>{window.location.replace('/');}}>Continue to Owner Portal</button></>:!session?<><h1>Secure link not active</h1><div className="owner-alert">{error||'This password setup link could not establish a secure session. It may have expired or already been used.'}</div><p>Ask SUNORA to send a fresh Owner password setup email, then open the newest email on this device.</p><a className="owner-out" href="/" style={{display:'inline-flex',textDecoration:'none'}}>Go to Owner Login</a></>:<><h1>Create your Owner password</h1><p>Choose a password of at least 10 characters for your private SUNORA™ Owner portal.</p>{error&&<div className="owner-alert">{error}</div>}<form className="form-stack" onSubmit={submit}><label>New password<input type="password" required minLength={10} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><label>Confirm password<input type="password" required minLength={10} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label><button className="owner-out" disabled={busy}>{busy?'Saving password…':'Save Owner Password'}</button></form></>}
 </section></main>;
}