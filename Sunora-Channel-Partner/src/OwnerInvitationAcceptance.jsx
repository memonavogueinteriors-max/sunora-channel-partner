import React,{useState} from 'react';
import {supabase} from './supabase';
import './owners.css';

const agreement = [
 'You receive 15% cashback on every direct client you personally introduce for life, calculated on SUNORA panel value before VAT.',
 'Owner cashback is paid by bank transfer only after the referred client invoice is paid in full.',
 'Only your own direct referrals count. There is no downline cashback.',
 'You agree to share SUNORA privately and honestly as a wellness product.',
 'Your friend receives 5% cashback on their first eligible SUNORA invoice after site completion, plus a complimentary SUNORA light-plan session.',
 'Cashback cannot be combined with another discount or offer.',
 'SUNORA handles quotations, payment, supply, installation and warranty. Owners do not sell products or collect money.'
];

export default function OwnerInvitationAcceptance({token}){
 const [name,setName]=useState(''),[signature,setSignature]=useState(''),[accepted,setAccepted]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState(null);
 async function submit(e){
  e.preventDefault();setBusy(true);setError('');
  const {data,error:invokeError}=await supabase.functions.invoke('sunora-owner-accept',{body:{token,signer_name:name,signature_text:signature,accepted}});
  if(invokeError||!data?.success){setError(data?.error||invokeError?.message||'The agreement could not be recorded.');setBusy(false);return;}
  setResult(data);setBusy(false);
 }
 return <div className="auth-page"><section className="auth-card" style={{maxWidth:720}}>
  <img className="auth-logo" src="/sunora-logo.png" alt="SUNORA"/>
  <div className="eyebrow">INVITATION ONLY · SUNORA OWNERS</div>
  {result?<><h1>Thank you, {result.owner_id}</h1><p>{result.message}</p><p>SUNORA will confirm the minimum four-panel purchase and eligibility before activating your Owner status.</p></>:<>
   <h1>Your SUNORA Owners Agreement</h1><p className="muted">Please read the programme commitments before accepting. Agreement version 1.0.</p>
   <ol style={{lineHeight:1.8,paddingLeft:22}}>{agreement.map((x,i)=><li key={i}>{x}</li>)}</ol>
   <form className="form-stack" onSubmit={submit}>
    <label>Full name (must match your invitation) *<input required value={name} onChange={e=>setName(e.target.value)} maxLength={120}/></label>
    <label>Type your full name as your electronic signature *<input required value={signature} onChange={e=>setSignature(e.target.value)} maxLength={120}/></label>
    <label style={{display:'flex',gap:10,alignItems:'flex-start'}}><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} required style={{width:18,marginTop:4}}/><span>I have read and agree to the SUNORA Owners Programme terms above. I understand this typed signature is an electronic acknowledgement linked to the invitation sent to my email.</span></label>
    {error&&<div className="alert error">{error}</div>}
    <button className="primary-btn wide" disabled={busy||!accepted}>{busy?'Recording agreement…':'Accept and sign agreement'}</button>
   </form>
   <p className="muted" style={{fontSize:12}}>This is an email-link-based typed electronic acknowledgement, not identity verification by a third-party signature provider. The invitation link can be used once and expires after seven days.</p>
  </>}
 </section></div>;
}