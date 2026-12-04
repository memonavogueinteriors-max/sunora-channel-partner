import React,{useEffect,useState} from 'react';
import {Gift,Users,Wallet,CalendarDays,LogOut,RefreshCw,Sun,ShieldCheck,Copy,Share2,MessageCircle,Check} from 'lucide-react';
import './sunora-owner-dashboard.css';
const cash=(v,c='AED')=>new Intl.NumberFormat('en-AE',{style:'currency',currency:c,maximumFractionDigits:2}).format(Number(v||0));
export default function SunoraOwnerDashboard({supabase,session,onSignOut}){
 const [owner,setOwner]=useState(null),[referrals,setReferrals]=useState([]),[benefits,setBenefits]=useState(null),[payouts,setPayouts]=useState([]),[leads,setLeads]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [copied,setCopied]=useState(false);
 const [settingPassword,setSettingPassword]=useState(new URLSearchParams(window.location.search).has('owner-set-password') || new URLSearchParams(window.location.hash.replace(/^#/,'')).get('type')==='recovery');
 const [newPassword,setNewPassword]=useState(''),[confirmPassword,setConfirmPassword]=useState(''),[passwordMessage,setPasswordMessage]=useState(''),[passwordBusy,setPasswordBusy]=useState(false);
 async function load(){
  setLoading(true);setError('');
  const {data:o,error:oe}=await supabase.from('sunora_owners').select('id,owner_id,full_name,email,business_name,business_category,programme_year,status,panel_count,agreement_signed_at,purchase_confirmed_at').eq('auth_user_id',session.user.id).single();
  if(oe||!o){setError('Your Owner profile could not be found. Please contact SUNORA support.');setLoading(false);return;}
  setOwner(o);
  const [r,b,p,l]=await Promise.all([
   supabase.from('sunora_owner_referrals').select('id,friend_name,invoice_number,invoice_date,panel_description,panel_value_before_vat,currency,invoice_paid_in_full,site_completed,owner_cashback_amount,friend_cashback_amount,owner_cashback_status,friend_cashback_status,owner_cashback_paid_at,friend_cashback_paid_at').eq('owner_id',o.id).order('created_at',{ascending:false}),
   supabase.from('sunora_owner_benefits').select('light_plan_status,light_plan_scheduled_at,website_listing_status,website_listing_url,experience_wall_status,pink_diamond_status,priority_events_status,priority_events_last_invited_at,early_product_access_enabled').eq('owner_id',o.id).maybeSingle(),
   supabase.from('sunora_owner_cashback_payouts').select('id,referral_id,beneficiary_type,amount,currency,bank_transfer_reference,paid_at,recipient_name').eq('beneficiary_type','owner').order('paid_at',{ascending:false}),
   supabase.from('sunora_owner_referral_leads').select('id,friend_name,friend_email,friend_phone,status,created_at').eq('owner_id',o.id).order('created_at',{ascending:false})
  ]);
  if(r.error||b.error||p.error||l.error)setError(r.error?.message||b.error?.message||p.error?.message||l.error?.message||'Unable to load Owner information.');
  setReferrals(r.data||[]);setBenefits(b.data||null);setPayouts(p.data||[]);setLeads(l.data||[]);setLoading(false);
 }
 useEffect(()=>{load();},[session.user.id]);
 const earned=referrals.filter(r=>['earned','paid'].includes(r.owner_cashback_status)).reduce((s,r)=>s+Number(r.owner_cashback_amount||0),0);
 const pending=referrals.filter(r=>r.owner_cashback_status==='pending').reduce((s,r)=>s+Number(r.owner_cashback_amount||0),0);
 const paid=payouts.reduce((s,p)=>s+Number(p.amount||0),0);
 const active=owner?.status==='active';
 if(loading)return <div className="sunora-owner-page"><div className="owner-loading">Loading your private SUNORA workspace…</div></div>;
 if(settingPassword)return <main className="sunora-owner-page"><section className="owner-panel" style={{maxWidth:520,margin:'12vh auto'}}><h1>Set your Owner password</h1><p>Create a password for your private SUNORA Owner portal.</p>{passwordMessage&&<div className="owner-alert">{passwordMessage}</div>}<form onSubmit={async e=>{e.preventDefault();setPasswordMessage('');if(newPassword.length<10){setPasswordMessage('Use at least 10 characters.');return;}if(newPassword!==confirmPassword){setPasswordMessage('Passwords do not match.');return;}setPasswordBusy(true);const {error}=await supabase.auth.updateUser({password:newPassword});setPasswordBusy(false);if(error)setPasswordMessage(error.message);else{window.history.replaceState({},'',window.location.pathname);setSettingPassword(false);setPasswordMessage('Password saved. Your Owner portal is ready.');}}}><label>New password<input type="password" required minLength={10} autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label><label>Confirm password<input type="password" required minLength={10} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></label><button className="owner-out" disabled={passwordBusy}>{passwordBusy?'Saving…':'Save password'}</button></form></section></main>;
 return <main className="sunora-owner-page">
  <header className="owner-top"><div className="owner-brand"><img src="/sunora-logo.png" alt="SUNORA"/><span>OWNERS PRIVATE PORTAL</span></div><button className="owner-out" onClick={onSignOut}><LogOut size={16}/> Sign out</button></header>
  <section className="owner-hero"><div><span className="owner-eyebrow">PINK DIAMOND · SUNORA OWNERS</span><h1>Welcome, {owner?.full_name}</h1><p>Your personal SUNORA Owner workspace. Your information is private to your account.</p><div className="owner-meta">{owner?.owner_id} · {owner?.business_category} · {owner?.programme_year}</div></div><Sun size={54}/></section>
  {error&&<div className="owner-alert">{error}</div>}
  {!active&&<div className="owner-pending"><strong>Owner activation pending</strong><p>Your agreement is recorded. SUNORA will activate your programme after confirming the minimum four-panel purchase. Your private profile is available while activation is pending; referral earning starts when your Owner status is active.</p></div>}
  <section className="owner-stats">
   <article><span>Direct introductions</span><strong>{referrals.length}</strong><small>Your personal referrals only</small></article>
   <article><span>15% cashback earned</span><strong>{cash(earned)}</strong><small>On your referrals' panel value before VAT</small></article>
   <article><span>Pending cashback</span><strong>{cash(pending)}</strong><small>Subject to full invoice payment</small></article>
   <article><span>Cashback paid</span><strong>{cash(paid)}</strong><small>Recorded bank transfers</small></article>
  </section>
  <section className="owner-panel owner-referral-share">
   <div className="owner-panel-title"><div><span className="owner-eyebrow">YOUR PERSONAL INTRODUCTION ID</span><h2>Share SUNORA™ with your circle</h2><p>Share your Owner ID with friends and family. Ask them to quote it when they contact SUNORA™ or visit the Experience Centre.</p></div><Share2/></div>
   <div className="owner-share-code"><span>Your SUNORA™ Owner ID</span><strong>{owner?.owner_id}</strong></div>
   <div className="owner-share-actions">
    <button type="button" className="owner-out" onClick={async()=>{try{await navigator.clipboard.writeText(owner?.owner_id||'');setCopied(true);setTimeout(()=>setCopied(false),2500);}catch{setError('Copy is unavailable in this browser. Please select your Owner ID and copy it.');}}}>{copied?<Check size={16}/>:<Copy size={16}/>} {copied?'Copied':'Copy Owner ID'}</button>
    <a className="owner-out" href={"https://wa.me/?text="+encodeURIComponent("I would like to introduce you to SUNORA™. Please use my personal Owner referral link: "+window.location.origin+"/?owner-ref="+owner?.owner_id)} target="_blank" rel="noreferrer"><MessageCircle size={16}/> Share via WhatsApp</a>
    <button type="button" className="owner-out" onClick={async()=>{const link=window.location.origin+"/?owner-ref="+owner?.owner_id;try{await navigator.clipboard.writeText(link);setCopied(true);setTimeout(()=>setCopied(false),2500);}catch{setError("Please copy this link from your browser address bar: "+link);}}}><Copy size={16}/> Copy referral link</button>
    <button type="button" className="owner-out" onClick={async()=>{const referralLink=window.location.origin+"/?owner-ref="+owner?.owner_id;const message="I would like to introduce you to SUNORA™. Please use my personal referral link: "+referralLink+" SUNORA™ will take care of the quotation, supply and installation.";try{if(navigator.share)await navigator.share({title:"SUNORA™ introduction",text:message});else{await navigator.clipboard.writeText(message);setCopied(true);}}catch(e){if(e?.name!=="AbortError")setError("Sharing is not available on this device. You can copy your Owner ID instead.");}}}><Share2 size={16}/> Share with a friend</button>
   </div>
   <p className="owner-share-note">SUNORA™ handles the quotation, payment, supply, installation and warranty. You never sell products or collect money. Your 15% cashback is calculated on eligible panel value before VAT after the referred invoice is paid in full.</p>
  </section>
  <section className="owner-panel"><div className="owner-panel-title"><div><h2>Introduction activity</h2><p>People who submitted their details through your personal referral link.</p></div><Users/></div>
   {leads.length?<div className="owner-table-wrap"><table><thead><tr><th>Name</th><th>Contact</th><th>Submitted</th><th>Status</th></tr></thead><tbody>{leads.map(x=><tr key={x.id}><td>{x.friend_name}</td><td>{x.friend_email||x.friend_phone||'—'}</td><td>{new Date(x.created_at).toLocaleDateString()}</td><td><span className="owner-lead-status">{x.status}</span></td></tr>)}</tbody></table></div>:<p className="owner-empty">No introductions have been submitted yet. Share your personal referral link to start receiving introductions.</p>}
  </section>
  <section className="owner-panel"><div className="owner-panel-title"><div><h2>My direct referrals</h2><p>Only people you personally introduced. No downline cashback applies.</p></div><Users/></div>
   {referrals.length?<div className="owner-table-wrap"><table><thead><tr><th>Friend</th><th>Invoice</th><th>Panel value</th><th>Your 15%</th><th>Friend's 5%</th><th>Milestones</th></tr></thead><tbody>{referrals.map(r=><tr key={r.id}><td>{r.friend_name}</td><td>{r.invoice_number}</td><td>{cash(r.panel_value_before_vat,r.currency)}</td><td>{cash(r.owner_cashback_amount,r.currency)}<small>{r.owner_cashback_status}</small></td><td>{cash(r.friend_cashback_amount,r.currency)}<small>{r.friend_cashback_status}</small></td><td>{r.invoice_paid_in_full?'Invoice paid':'Payment pending'} · {r.site_completed?'Site complete':'Site pending'}</td></tr>)}</tbody></table></div>:<p className="owner-empty">Your direct introductions will appear here when SUNORA records them.</p>}
  </section>
  <section className="owner-panel"><div className="owner-panel-title"><div><h2>My SUNORA benefits</h2><p>Your programme recognition and fulfilment status.</p></div><Gift/></div>
   <div className="owner-benefits"><div><strong>Pink Diamond</strong><span>{benefits?.pink_diamond_status||'Pending'}</span></div><div><strong>Website recognition</strong><span>{benefits?.website_listing_status||'Pending'}</span>{benefits?.website_listing_url&&<a href={benefits.website_listing_url} target="_blank" rel="noreferrer">View listing</a>}</div><div><strong>Experience Centre wall</strong><span>{benefits?.experience_wall_status||'Pending'}</span></div><div><strong>Light-plan session</strong><span>{benefits?.light_plan_status||'Pending'}</span>{benefits?.light_plan_scheduled_at&&<small>{new Date(benefits.light_plan_scheduled_at).toLocaleString()}</small>}</div><div><strong>Priority events</strong><span>{benefits?.priority_events_status||'Pending'}</span></div><div><strong>Early product access</strong><span>{benefits?.early_product_access_enabled?'Enabled':'Not yet available'}</span></div></div>
  </section>
  <section className="owner-panel"><div className="owner-panel-title"><div><h2>My bank transfer history</h2><p>Only transfers recorded for your own cashback.</p></div><Wallet/></div>{payouts.length?<div className="owner-table-wrap"><table><thead><tr><th>Date</th><th>Amount</th><th>Reference</th><th>Beneficiary</th></tr></thead><tbody>{payouts.map(p=><tr key={p.id}><td>{new Date(p.paid_at).toLocaleDateString()}</td><td>{cash(p.amount,p.currency)}</td><td>{p.bank_transfer_reference}</td><td>{p.recipient_name||owner?.full_name}</td></tr>)}</tbody></table></div>:<p className="owner-empty">No cashback transfers have been recorded yet.</p>}</section>
  <footer className="owner-footer"><ShieldCheck size={15}/> Your Owner workspace is protected by account-level data permissions. <button onClick={load} disabled={loading}><RefreshCw size={14}/> Refresh</button></footer>
 </main>;
}