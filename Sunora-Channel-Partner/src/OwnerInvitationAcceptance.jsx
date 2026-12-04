import React,{useState} from 'react';
import {supabase} from './supabase';
import './owners.css';

export default function OwnerInvitationAcceptance({token}){
 const [name,setName]=useState(''),[signature,setSignature]=useState(''),[accepted,setAccepted]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState(null);
 async function submit(e){
  e.preventDefault();setBusy(true);setError('');
  const {data,error:invokeError}=await supabase.functions.invoke('sunora-owner-accept',{body:{token,signer_name:name,signature_text:signature,accepted,agreement_version:'1.1'}});
  if(invokeError||!data?.success){setError(data?.error||invokeError?.message||'The agreement could not be recorded.');setBusy(false);return;}
  setResult(data);setBusy(false);
 }
 const section={marginTop:28};
 const table={width:'100%',maxWidth:'100%',tableLayout:'fixed',borderCollapse:'collapse',margin:'14px 0',fontSize:13};
 const cell={padding:'10px 6px',borderBottom:'1px solid #e6dccb',textAlign:'left',verticalAlign:'top',whiteSpace:'normal',overflowWrap:'anywhere',wordBreak:'normal',lineHeight:1.45};
 return <div className="auth-page"><section className="auth-card" style={{maxWidth:820}}>
  <img className="auth-logo" src="/sunora-logo.png" alt="SUNORA™"/>
  <div className="eyebrow">INVITATION ONLY · SUNORA™ OWNERS · PINK DIAMOND</div>
  {result?<><h1>Thank you, {result.owner_id}</h1><p>{result.message}</p><p>SUNORA™ will confirm the minimum four-panel purchase and eligibility before activating your Owner status.</p></>:<>
   <h1>SUNORA™ Owners Programme Agreement</h1>
   <p className="muted">Agreement version 1.1 · Please read the complete programme information and terms before accepting.</p>
   <div style={section}>
    <h2>SUNORA™ Owners</h2>
    <p>Families who join the SUNORA™ Owners programme bring the sun indoors. They care about their wellness, and share SUNORA™ with friends and family who love taking care of themselves too.</p>
    <h3>Pink Diamond, from day one</h3>
    <p>An investment in your health and wellness. SUNORA™ brings the quality and rhythm of the sun into your home, from a golden morning to a bright midday and a calm, warm evening. Designed to support your circadian rhythm, UV-free, with a warranty of 5 years or 50,000 hours, whichever comes first.</p>
   </div>
   <div style={section}>
    <h2>For life — 15% cashback on every direct referral</h2>
    <p>Whenever a direct client you introduce chooses SUNORA™, you receive 15% cashback on their SUNORA™ panels, for life. Just a few direct referrals can return what you invested, and you can put it towards SUNORA™ for more areas of your home or office, supporting the circadian rhythm of you and your loved ones.</p>
    <h2>A gift for your friends — SUNORA™ Friend gift</h2>
    <p>Every friend you introduce receives 5% cashback on their first SUNORA™ invoice after the completion of their site, plus a complimentary SUNORA™ light-plan session. They join the SUNORA™ Owners programme too, and start their own 15% cashback on every direct referral.</p>
    <h2>Your name, forever</h2>
    <p>Your name or your company's name becomes a permanent part of SUNORA™'s history, on the SUNORA™ Owners list on our website and on the wall of our Experience Centre in Mirdif. We will always see you as our partner and collaborator, and support you throughout your journey.</p>
    <h2>Both ways — a relationship that gives back</h2>
    <p>This is never one-sided. SUNORA™ stands with you, always: priority invitations to Experience Centre events, the first look at every new SUNORA™ product, and our team's care whenever you or the people you introduce need us.</p>
   </div>
   <div style={section}>
    <h2>Your SUNORA™ can pay for itself</h2>
    <p><b>Example: a SUNORA™ home kit</b></p>
    <table style={table}><tbody>
     <tr><td style={cell}>4 × 60×60 cm SUNORA™ panels at the SUNORA™ Owner price (15% off)</td><td style={{...cell,width:'25%',textAlign:'right'}}>AED 11,237</td></tr>
     <tr><td style={cell}>Frame and installation (one frame)</td><td style={{...cell,width:'25%',textAlign:'right'}}>AED 2,000</td></tr>
     <tr><td style={cell}>Total before VAT</td><td style={{...cell,width:'25%',textAlign:'right'}}>AED 13,237</td></tr>
     <tr><td style={cell}>VAT 5%</td><td style={{...cell,width:'25%',textAlign:'right'}}>AED 662</td></tr>
     <tr><td style={cell}><b>You pay</b></td><td style={{...cell,width:'25%',textAlign:'right'}}><b>AED 13,899</b></td></tr>
    </tbody></table>
    <p>Frame and installation: AED 2,000 for a single frame, AED 1,500 per frame when there are several frames, and AED 2,000 per frame for ceilings higher than 3 m. The final figure follows your space and ceiling height. Panel prices include shipping.</p>
   </div>
   <div style={section}>
    <h2>What each introduction gives back</h2>
    <table style={table}><thead><tr><th style={{...cell,width:'48%'}}>Example</th><th style={{...cell,width:'26%',textAlign:'right'}}>Panel value (AED)</th><th style={{...cell,width:'26%',textAlign:'right'}}>15% cashback (AED)</th></tr></thead><tbody>
     <tr><td style={cell}>A home choosing 4 × 60×60 cm</td><td style={{...cell,textAlign:'right'}}>13,220</td><td style={{...cell,textAlign:'right'}}>1,983</td></tr>
     <tr><td style={cell}>A home choosing 6 × 40×120 cm</td><td style={{...cell,textAlign:'right'}}>29,748</td><td style={{...cell,textAlign:'right'}}>4,462</td></tr>
     <tr><td style={cell}>A villa choosing 10 × 60×60 cm</td><td style={{...cell,textAlign:'right'}}>33,050</td><td style={{...cell,textAlign:'right'}}>4,958</td></tr>
     <tr><td style={cell}>A villa choosing 10 × 40×120 cm</td><td style={{...cell,textAlign:'right'}}>49,580</td><td style={{...cell,textAlign:'right'}}>7,437</td></tr>
    </tbody></table>
    <p>Examples only, before VAT. Your 15% and your friend's 5% cashback are both calculated on the value of the SUNORA™ panels only; frames, ceiling work, mouldings and installation are not included. Your 15% is earned only when a friend's SUNORA™ invoice is paid in full; we never promise an amount or a time. For example, about three villa introductions return the full cost of your home kit, and every introduction after that keeps giving back.</p>
   </div>
   <div style={section}>
    <h2>How it works</h2>
    <ol style={{lineHeight:1.8,paddingLeft:22}}>
     <li><b>Share.</b> Tell friends and family about your SUNORA™ in your own words, privately, at home, by phone or on WhatsApp.</li>
     <li><b>They visit.</b> Your friend visits our Experience Centre in Mirdif, or we visit them, quoting your SUNORA™ Owner ID.</li>
     <li><b>We take care of it.</b> We prepare the quotation and handle supply, installation and warranty. You never sell or collect money.</li>
     <li><b>Thank you, both.</b> Once their site is complete and the invoice is paid, your friend receives 5% cashback and you receive 15% cashback on the panel value.</li>
    </ol>
   </div>
   <div style={section}>
    <h2>SUNORA™ Owner terms</h2>
    <ol style={{lineHeight:1.8,paddingLeft:22}}>
     <li><b>By invitation, 25 owners every year.</b> The SUNORA™ Owners programme welcomes 25 new owners each year, one owner per business category.</li>
     <li><b>4 panels minimum.</b> Every SUNORA™ Owner programme starts at a minimum of 4 panels.</li>
     <li><b>Direct clients only.</b> You connect us with people from your family, friends and close circle who believe in SUNORA™ like you, and can use it in their own homes, offices or workplaces.</li>
     <li><b>15% cashback for every new referral.</b> For life, calculated on the value of your client's SUNORA™ panels before VAT, and paid by bank transfer once their invoice is paid in full.</li>
     <li><b>Only your own referrals count.</b> As a SUNORA™ Owner, you introduce our company to people directly, and upon the closure of their invoice you receive 15%. For example, if A joins through you, you as the SUNORA™ Owner receive 15% on A's invoice. If B later joins through A, A receives the 15%, and you as the SUNORA™ Owner receive nothing on B, even if you know B closely.</li>
     <li><b>The SUNORA™ Friend gift.</b> Your friend receives 5% cashback on their first SUNORA™ invoice, after the completion of their site. They join the SUNORA™ Owners programme and start their own 15% cashback on every direct referral. The cashback is not combined with any other discount or offer.</li>
     <li><b>A short written agreement.</b> Covers your 15%, payment timing, and sharing SUNORA™ privately and honestly as a wellness product.</li>
    </ol>
   </div>
   <div style={section}>
    <h2>Become a SUNORA™ Owner</h2>
    <p>By invitation · www.sunora.ae · info@sunora.ae · +971 56 649 2252</p>
    <p><b>SUNORA LIGHT FITTINGS AND FIXTURES TRADING L.L.C · DUBAI, UAE</b></p>
   </div>
   <form className="form-stack" onSubmit={submit} style={{marginTop:32}}>
    <h2>Accept and sign the agreement</h2>
    <label>Full name (must match your invitation) *<input required value={name} onChange={e=>setName(e.target.value)} maxLength={120}/></label>
    <label>Type your full name as your electronic signature *<input required value={signature} onChange={e=>setSignature(e.target.value)} maxLength={120}/></label>
    <label style={{display:'flex',gap:10,alignItems:'flex-start'}}><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} required style={{width:18,marginTop:4}}/><span>I have read and agree to the complete SUNORA™ Owners Programme Agreement version 1.1 above. I understand this typed signature is an electronic acknowledgement linked to the invitation sent to my email.</span></label>
    {error&&<div className="alert error">{error}</div>}
    <button className="primary-btn wide" disabled={busy||!accepted}>{busy?'Recording agreement…':'Accept and sign agreement'}</button>
   </form>
   <p className="muted" style={{fontSize:12}}>This is an email-link-based typed electronic acknowledgement, not identity verification by a third-party signature provider. The invitation link can be used once and expires after seven days.</p>
  </>}
 </section></div>;
}
