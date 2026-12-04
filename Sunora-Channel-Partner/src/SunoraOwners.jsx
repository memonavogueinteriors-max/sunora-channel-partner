import React, { useEffect, useState } from 'react';
import { BadgePercent, Gift, Plus, RefreshCw, Users, CheckCircle2, CircleAlert } from 'lucide-react';
import './owners.css';

const money = (value, currency='AED') => new Intl.NumberFormat('en-AE', {style:'currency',currency,maximumFractionDigits:2}).format(Number(value || 0));
const yearNow = new Date().getFullYear();
const categories = ['Interior Design','Architecture','Real Estate','Construction','Wellness','Healthcare','Hospitality','Retail','Corporate','Other'];

export default function SunoraOwners({ supabase, userId }) {
  const [owners,setOwners] = useState([]);
  const [referrals,setReferrals] = useState([]);
  const [benefits,setBenefits] = useState([]);
  const [payouts,setPayouts] = useState([]);
  const [leads,setLeads] = useState([]);
  const [selectedLeadId,setSelectedLeadId] = useState('');
  const [frameCount,setFrameCount] = useState('1');
  const [ceilingHeight,setCeilingHeight] = useState('3');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [showOwner,setShowOwner] = useState(false);
  const [showReferral,setShowReferral] = useState(false);
  const [year,setYear] = useState(String(yearNow));
  const [ownerForm,setOwnerForm] = useState({full_name:'',email:'',phone:'',business_name:'',business_category:'Interior Design',programme_year:String(yearNow),panel_count:'4',panel_list_value_before_discount:'0',introduced_by_owner_id:'',notes:''});
  const [referralForm,setReferralForm] = useState({owner_id:'',friend_name:'',friend_email:'',friend_phone:'',invoice_number:'',invoice_date:new Date().toISOString().slice(0,10),panel_description:'',panel_value_before_vat:'',currency:'AED',notes:''});

  async function load() {
    setBusy(true); setError('');
    const [o,r,b,p,l] = await Promise.all([
      supabase.from('sunora_owners').select('*').order('created_at',{ascending:false}),
      supabase.from('sunora_owner_referrals').select('*, owner:sunora_owners(owner_id,full_name)').order('created_at',{ascending:false}),
      supabase.from('sunora_owner_benefits').select('*'),
      supabase.from('sunora_owner_cashback_payouts').select('*').order('paid_at',{ascending:false}),
      supabase.from('sunora_owner_referral_leads').select('*, owner:sunora_owners(owner_id,full_name)').order('created_at',{ascending:false})
    ]);
    if(o.error || r.error || b.error || p.error || l.error) setError(o.error?.message || r.error?.message || b.error?.message || p.error?.message || l.error?.message || 'Unable to load Owners programme records.');
    setOwners(o.data || []); setReferrals(r.data || []); setBenefits(b.data || []); setPayouts(p.data || []); setLeads(l.data || []); setBusy(false);
  }
  useEffect(()=>{load();},[]);

  const yearOwners = owners.filter(o=>String(o.programme_year)===year);
  const yearReferrals = referrals.filter(r=>String(owners.find(o=>o.id===r.owner_id)?.programme_year)===year);
  const earnedOwner = yearReferrals.filter(r=>r.owner_cashback_status==='earned').reduce((s,r)=>s+Number(r.owner_cashback_amount||0),0);
  const earnedFriend = yearReferrals.filter(r=>r.friend_cashback_status==='earned').reduce((s,r)=>s+Number(r.friend_cashback_amount||0),0);
  const ownerOptions = owners.filter(o=>o.status==='active');

  async function addOwner(e) {
    e.preventDefault(); setBusy(true); setError(''); setNotice('');
    const row={...ownerForm,introduced_by_owner_id:ownerForm.introduced_by_owner_id||null,programme_year:Number(year),panel_count:Number(ownerForm.panel_count),panel_list_value_before_discount:Number(ownerForm.panel_list_value_before_discount),created_by:userId};
    const {data:created,error:e1}=await supabase.from('sunora_owners').insert(row).select('id,owner_id').single();
    if(e1) setError(e1.message);
    else {
      setShowOwner(false);
      setOwnerForm({full_name:'',email:'',phone:'',business_name:'',business_category:'Other',programme_year:year,panel_count:'4',panel_list_value_before_discount:'0',introduced_by_owner_id:'',notes:''});
      await load();
      if(row.email?.trim()) {
        const {data:mail,error:mailError}=await supabase.functions.invoke('sunora-owner-invite',{body:{owner_id:created.id}});
        if(mailError||!mail?.success) setError('Owner '+created.owner_id+' was created, but the invitation email was not sent: '+(mail?.error||mailError?.message||'Unknown email error')+'. You can retry from the Owner register.');
        else setNotice('Owner '+created.owner_id+' created and invitation email sent.');
      } else setNotice('Owner '+created.owner_id+' created. Add an email address to send the invitation.');
      await load();
    }
    setBusy(false);
  }
  async function addReferral(e) {
    e.preventDefault(); setBusy(true); setError(''); setNotice('');
    const row={...referralForm,panel_value_before_vat:Number(referralForm.panel_value_before_vat),created_by:userId};
    const {data:createdReferral,error:e1}=await supabase.from('sunora_owner_referrals').insert(row).select('id').single();
    if(e1) setError(e1.message);
    else {if(selectedLeadId){await supabase.from('sunora_owner_referral_leads').update({status:'converted',linked_referral_id:createdReferral.id}).eq('id',selectedLeadId);setSelectedLeadId('');}setNotice('Direct referral saved. Cashback eligibility is calculated from the recorded payment and site-completion milestones.');setShowReferral(false);setReferralForm({owner_id:ownerOptions[0]?.id||'',friend_name:'',friend_email:'',friend_phone:'',invoice_number:'',invoice_date:new Date().toISOString().slice(0,10),panel_description:'',panel_value_before_vat:'',currency:'AED',notes:''});await load();}
    setBusy(false);
  }
  async function updateReferral(id,patch,confirmation) {
    if(!window.confirm(confirmation)) return;
    setBusy(true);setError('');setNotice('');
    const {error:e1}=await supabase.from('sunora_owner_referrals').update(patch).eq('id',id);
    if(e1) setError(e1.message); else {setNotice('Referral milestone updated. Cashback eligibility has been recalculated.');await load();}
    setBusy(false);
  }
  async function updateOwner(id,patch,confirmation) {
    if(!window.confirm(confirmation)) return;
    setBusy(true);setError('');
    const {error:e1}=await supabase.from('sunora_owners').update(patch).eq('id',id);
    if(e1) setError(e1.message); else {setNotice('Owner record updated.');await load();}
    setBusy(false);
  }
  const agreementText = 'SUNORA Owners Programme Agreement v1.0. The Owner receives 15% cashback on every direct client they personally introduce for life, calculated on SUNORA panel value before VAT and paid by bank transfer after the client invoice is paid in full. Only direct referrals count; no downline cashback is payable. The Owner agrees to share SUNORA privately and honestly as a wellness product. The Friend receives 5% cashback on their first eligible SUNORA invoice after site completion, plus a complimentary SUNORA light-plan session. Cashback cannot be combined with another discount or offer. SUNORA handles quotations, payment, supply, installation and warranty; the Owner does not sell or collect money.';
  async function confirmOwnerPurchase(o) {
    const invoice=window.prompt('Enter the SUNORA invoice number confirming this Owner purchased at least four panels.');
    if(!invoice?.trim()) return;
    if(!window.confirm('Confirm that invoice '+invoice.trim()+' proves a completed minimum four-panel Owner purchase?')) return;
    await updateOwner(o.id,{purchase_confirmed_at:new Date().toISOString(),purchase_invoice_number:invoice.trim()},'Confirm minimum four-panel purchase?');
  }
  async function recordPayout(r,type) {
    const amount=type==='owner'?r.owner_cashback_amount:r.friend_cashback_amount;
    const recipient=type==='owner'?(r.owner?.full_name||'Owner'):r.friend_name;
    const reference=window.prompt('Enter the actual bank transfer reference for '+recipient+'.');
    if(!reference?.trim()) return;
    const paidAt=window.prompt('Enter bank transfer date (YYYY-MM-DD).',new Date().toISOString().slice(0,10));
    if(!paidAt) return;
    const recipientName=window.prompt('Bank account beneficiary name (optional).',recipient)||recipient;
    if(!window.confirm('Record actual '+type+' bank transfer of '+money(amount,r.currency)+'? This will mark the cashback as paid.')) return;
    setBusy(true);setError('');
    const {error:pe}=await supabase.from('sunora_owner_cashback_payouts').insert({referral_id:r.id,beneficiary_type:type,amount,currency:r.currency,bank_transfer_reference:reference.trim(),paid_at:new Date(paidAt+'T12:00:00').toISOString(),recipient_name:recipientName,recorded_by:userId});
    if(pe)setError(pe.message);else setNotice('Bank transfer record saved and cashback marked paid.');
    await load();setBusy(false);
  }
  async function sendBenefitNotification(o,type) {
    const subject=window.prompt(type==='priority_event'?'Event invitation subject':type==='early_product_access'?'New SUNORA product announcement subject':'SUNORA light-plan session subject');
    if(!subject?.trim()) return;
    const message=window.prompt('Enter the exact message to send to '+o.full_name+'.');
    if(!message?.trim()) return;
    if(!window.confirm('Send this email to '+o.email+'?')) return;
    setBusy(true);setError('');setNotice('');
    const {data:d,error:ie}=await supabase.functions.invoke('sunora-owner-benefit-notify',{body:{owner_id:o.id,notification_type:type,subject:subject.trim(),message:message.trim()}});
    if(ie||!d?.success)setError(d?.error||ie?.message||'Notification could not be sent.');
    else setNotice('Notification sent and logged for '+o.full_name+'.');
    await load();setBusy(false);
  }
  async function updateBenefit(ownerId,patch,label) {
    setBusy(true);setError('');setNotice('');
    const {error:e1}=await supabase.from('sunora_owner_benefits').update({...patch,updated_by:userId}).eq('owner_id',ownerId);
    if(e1) setError(e1.message); else {setNotice(label+' updated.');await load();}
    setBusy(false);
  }

  return <div className="owners-module">
    <section className="welcome-panel"><div><div className="eyebrow">INVITATION ONLY · 25 OWNERS EACH YEAR</div><h2>SUNORA™ Owners</h2><p>Manage invited owners, direct introductions and the two cashback milestones. This programme is separate from Channel Partner commissions.</p></div><div className="welcome-sun"><Gift size={52}/></div></section>
    {error&&<div className="alert error"><CircleAlert size={17}/>{error}</div>}
    {notice&&<div className="alert success"><CheckCircle2 size={17}/>{notice}</div>}
    <div className="owners-toolbar"><label>Programme year <select value={year} onChange={e=>setYear(e.target.value)}>{[yearNow-1,yearNow,yearNow+1].map(y=><option key={y}>{y}</option>)}</select></label><div><button className="secondary-btn" onClick={load} disabled={busy}><RefreshCw size={16}/> Refresh</button><button className="primary-btn" onClick={()=>setShowOwner(true)} disabled={busy||yearOwners.length>=25}><Plus size={16}/> Invite owner</button><button className="primary-btn" onClick={()=>{setReferralForm(f=>({...f,owner_id:ownerOptions[0]?.id||''}));setShowReferral(true);}} disabled={!ownerOptions.length||busy}><Plus size={16}/> Add direct referral</button></div></div>
    <div className="stats-grid">
      <div className="stat-card"><div className="stat-top"><span>Owners invited</span><Users size={18}/></div><strong>{yearOwners.length} / 25</strong><small>One owner per business category</small></div>
      <div className="stat-card"><div className="stat-top"><span>Direct introductions</span><Gift size={18}/></div><strong>{yearReferrals.length}</strong><small>Owner-attributed invoices</small></div>
      <div className="stat-card"><div className="stat-top"><span>Owner cashback earned</span><BadgePercent size={18}/></div><strong>{money(earnedOwner)}</strong><small>15% after invoice is paid in full</small></div>
      <div className="stat-card"><div className="stat-top"><span>Friend gifts earned</span><BadgePercent size={18}/></div><strong>{money(earnedFriend)}</strong><small>5% after site completion</small></div>
    </div>
    <section className="panel"><div className="panel-heading"><div><h3>Owner register</h3><p>Invitation status, business category and annual eligibility</p></div></div>
      <div className="table-wrap"><table><thead><tr><th>Owner</th><th>Owner ID</th><th>Business category</th><th>Panels</th><th>Owner panel price</th><th>Status</th><th>Invitation email</th><th>Agreement</th><th>Action</th></tr></thead><tbody>
        {yearOwners.map(o=><tr key={o.id}><td><b>{o.full_name}</b><small>{o.business_name||o.email||o.phone||'—'}</small></td><td className="code">{o.owner_id||'Pending ID'}</td><td>{o.business_category}</td><td>{o.panel_count}</td><td>{money(o.owner_panel_price_after_discount)}<small>15% off · saves {money(o.owner_discount_amount)}</small></td><td><span className="status">{o.status}</span></td><td>{o.invitation_email_status==='sent'?'Sent':'Not sent'}<small>{o.invitation_email_sent_at?new Date(o.invitation_email_sent_at).toLocaleString():'—'}</small><button className="mini-btn" disabled={!o.email||busy} onClick={async()=>{setBusy(true);setError('');const {data:d,error:ie}=await supabase.functions.invoke('sunora-owner-invite',{body:{owner_id:o.id}});if(ie||!d?.success)setError(d?.error||ie?.message||'Invitation failed.');else setNotice('Invitation email sent to '+o.email+'.');await load();setBusy(false);}}>Send / resend email</button></td><td>{o.agreement_signed_at?'Signed':'Pending'}</td><td><select className="referral-status-select" value={o.status} onChange={e=>updateOwner(o.id,{status:e.target.value},'Change this Owner status to '+e.target.value+'?')}><option value="invited">Invited</option><option value="active" disabled={!o.agreement_signed_at||!o.purchase_confirmed_at}>Active (agreement + purchase required)</option><option value="suspended">Suspended</option><option value="withdrawn">Withdrawn</option></select><small>{o.agreement_version?'Agreement v'+o.agreement_version+' · '+(o.agreement_signer_name||'signed'):'Secure email acceptance pending'}</small><button className="mini-btn" disabled={!!o.purchase_confirmed_at||busy} onClick={()=>confirmOwnerPurchase(o)}>{o.purchase_confirmed_at?'Purchase verified':'Confirm 4+ panel purchase'}</button></td></tr>)}
      </tbody></table>{!yearOwners.length&&<div className="empty-state"><Users size={26}/><p>No Owners have been invited for {year}.</p></div>}</div>
      <p className="form-hint">The programme enforces a maximum of 25 owner records per year, one per business category, and a minimum purchase of four panels. Confirm the secure written agreement and minimum four-panel purchase before activating an invitation.</p>
    </section>

    <section className="panel"><div className="panel-heading"><div><h3>Website introductions</h3><p>New enquiries submitted through Owners' personal referral links. Convert a lead to an invoice-linked referral when SUNORA™ raises the invoice.</p></div><span className="status">{leads.filter(x=>x.status==='new').length} new</span></div>
      <div className="table-wrap"><table><thead><tr><th>Friend</th><th>Introduced by</th><th>Contact</th><th>Received</th><th>Lead status</th><th>Action</th></tr></thead><tbody>
       {leads.map(x=><tr key={x.id}><td><b>{x.friend_name}</b><small>{x.message||'—'}</small></td><td>{x.owner?.full_name||'—'}<small>{x.owner?.owner_id||''}</small></td><td>{x.friend_email||'—'}<small>{x.friend_phone||''}</small></td><td>{new Date(x.created_at).toLocaleDateString()}</td><td><select className="referral-status-select" value={x.status} onChange={async e=>{setBusy(true);const {error:le}=await supabase.from('sunora_owner_referral_leads').update({status:e.target.value}).eq('id',x.id);if(le)setError(le.message);else setNotice('Lead status updated.');await load();setBusy(false);}}><option value="new">New</option><option value="contacted">Contacted</option><option value="quoted">Quoted</option><option value="converted">Converted</option><option value="closed">Closed</option></select></td><td><button className="mini-btn" disabled={busy||!!x.linked_referral_id} onClick={()=>{setSelectedLeadId(x.id);setReferralForm({owner_id:x.owner_id,friend_name:x.friend_name,friend_email:x.friend_email||'',friend_phone:x.friend_phone||'',invoice_number:'',invoice_date:new Date().toISOString().slice(0,10),panel_description:'',panel_value_before_vat:'',currency:'AED',notes:'Captured from Owner referral link'});setShowReferral(true);}}>Link invoice</button></td></tr>)}
      </tbody></table>{!leads.length&&<div className="empty-state"><Users size={26}/><p>No website introductions have been received yet.</p></div>}</div>
    </section>
    <section className="panel"><div className="panel-heading"><div><h3>Owner benefits fulfilment</h3><p>Track the non-cash programme commitments for every invited Owner. Physical and website work is not completed automatically by this tracker.</p></div></div>
      <div className="table-wrap"><table><thead><tr><th>Owner</th><th>Light-plan session</th><th>Website recognition</th><th>Experience Centre wall</th><th>Pink Diamond</th><th>Events / early access</th></tr></thead><tbody>
        {yearOwners.map(o=>{const b=benefits.find(x=>x.owner_id===o.id)||{};return <tr key={o.id}><td><b>{o.full_name}</b><small>{o.owner_id}</small></td>
          <td><select className="referral-status-select" value={b.light_plan_status||'pending'} onChange={e=>updateBenefit(o.id,{light_plan_status:e.target.value},'Light-plan status')}><option value="pending">Pending</option><option value="scheduled">Scheduled</option><option value="completed">Completed</option></select><input aria-label="Light-plan session date" type="datetime-local" value={b.light_plan_scheduled_at?new Date(b.light_plan_scheduled_at).toISOString().slice(0,16):''} onChange={e=>updateBenefit(o.id,{light_plan_scheduled_at:e.target.value?new Date(e.target.value).toISOString():null},'Light-plan date')}/><button className="mini-btn" disabled={busy||!o.email} onClick={()=>sendBenefitNotification(o,'light_plan')}>Email light-plan details</button></td>
          <td><select className="referral-status-select" value={b.website_listing_status||'pending'} onChange={e=>updateBenefit(o.id,{website_listing_status:e.target.value},'Website listing')}><option value="pending">Pending</option><option value="published">Published</option></select><input aria-label="Public Owner listing URL" placeholder="Published URL" value={b.website_listing_url||''} onChange={e=>updateBenefit(o.id,{website_listing_url:e.target.value},'Website listing URL')}/></td>
          <td><select className="referral-status-select" value={b.experience_wall_status||'pending'} onChange={e=>updateBenefit(o.id,{experience_wall_status:e.target.value},'Experience Centre display')}><option value="pending">Pending</option><option value="installed">Installed</option></select></td>
          <td><select className="referral-status-select" value={b.pink_diamond_status||'active'} onChange={e=>updateBenefit(o.id,{pink_diamond_status:e.target.value},'Pink Diamond status')}><option value="active">Active</option><option value="suspended">Suspended</option></select></td>
          <td><span className="status">{b.priority_events_status||'pending'}</span><button className="mini-btn" disabled={busy||!o.email} onClick={()=>sendBenefitNotification(o,'priority_event')}>Send event invitation</button><label className="owners-actions"><input type="checkbox" checked={b.early_product_access_enabled!==false} onChange={e=>updateBenefit(o.id,{early_product_access_enabled:e.target.checked},'Early product access')}/> Early product access</label><button className="mini-btn" disabled={busy||!o.email||b.early_product_access_enabled===false} onClick={()=>sendBenefitNotification(o,'early_product_access')}>Send product update</button></td>
        </tr>})}
      </tbody></table>{!yearOwners.length&&<div className="empty-state"><Users size={26}/><p>No Owners to fulfil for {year}.</p></div>}</div>
      <p className="form-hint">The system creates a fulfilment record automatically when an Owner is registered. Staff must still schedule sessions, publish the public listing, install the physical display and send event invitations.</p>
    </section>
    <section className="panel"><div className="panel-heading"><div><h3>Direct referrals & cashback ledger</h3><p>Cashback is calculated only on SUNORA panel value before VAT; installation, frames and other works are excluded.</p></div></div>
      <div className="table-wrap"><table><thead><tr><th>Owner / friend</th><th>Invoice</th><th>Panel value</th><th>15% owner cashback</th><th>5% friend gift</th><th>Milestones / actions</th></tr></thead><tbody>
        {yearReferrals.map(r=><tr key={r.id}><td><b>{r.owner?.full_name||'Owner'}</b><small>{r.owner?.owner_id} → {r.friend_name}</small></td><td className="code">{r.invoice_number}<small>{r.invoice_date||'—'}</small></td><td>{money(r.panel_value_before_vat,r.currency)}</td><td className="gold-text">{money(r.owner_cashback_amount,r.currency)}<small>{r.owner_cashback_status}</small></td><td>{money(r.friend_cashback_amount,r.currency)}<small>{r.friend_cashback_status}</small></td><td><div className="owners-actions"><label><input type="checkbox" checked={r.invoice_paid_in_full} onChange={e=>updateReferral(r.id,{invoice_paid_in_full:e.target.checked},'Confirm invoice '+(e.target.checked?'paid in full':'not paid in full')+'?')}/> Invoice paid in full</label><label><input type="checkbox" checked={r.site_completed} onChange={e=>updateReferral(r.id,{site_completed:e.target.checked},'Confirm site '+(e.target.checked?'completed':'not completed')+'?')}/> Site completed</label><button className="mini-btn" disabled={busy||yearOwners.length>=25||r.friend_cashback_status!=='earned'} onClick={()=>{setOwnerForm(f=>({...f,full_name:r.friend_name||'',email:r.friend_email||'',phone:r.friend_phone||'',business_category:'Other',programme_year:year,introduced_by_owner_id:r.owner_id,panel_count:'4'}));setShowOwner(true);}}>Invite friend as Owner</button><button className="mini-btn" disabled={r.owner_cashback_status!=='earned'||busy} onClick={()=>recordPayout(r,'owner')}>Record 15% bank transfer</button><button className="mini-btn" disabled={r.friend_cashback_status!=='earned'||busy} onClick={()=>recordPayout(r,'friend')}>Record 5% bank transfer</button></div></td></tr>)}
      </tbody></table>{!yearReferrals.length&&<div className="empty-state"><Gift size={26}/><p>No direct referrals recorded for {year}.</p></div>}</div>
    </section>
<section className="panel"><div className="panel-heading"><div><h3>Bank transfer audit</h3><p>Recorded transfers are matched to the calculated cashback and eligibility rules.</p></div></div><div className="table-wrap"><table><thead><tr><th>Date paid</th><th>Beneficiary</th><th>Type</th><th>Amount</th><th>Transfer reference</th></tr></thead><tbody>{payouts.map(p=><tr key={p.id}><td>{p.paid_at?new Date(p.paid_at).toLocaleDateString():'—'}</td><td>{p.recipient_name||'—'}</td><td>{p.beneficiary_type==='owner'?'Owner 15%':'Friend 5%'}</td><td>{money(p.amount,p.currency)}</td><td className="code">{p.bank_transfer_reference}</td></tr>)}</tbody></table>{!payouts.length&&<div className="empty-state">No bank transfers recorded yet.</div>}</div></section>
    {showOwner&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowOwner(false);}}><section className="modal"><header><h2>Invite SUNORA Owner</h2><button className="icon-btn" onClick={()=>setShowOwner(false)}>×</button></header><form className="form-grid" onSubmit={addOwner}>
      <label>Full name *<input required maxLength="120" value={ownerForm.full_name} onChange={e=>setOwnerForm(f=>({...f,full_name:e.target.value}))}/></label><label>Business name<input value={ownerForm.business_name} onChange={e=>setOwnerForm(f=>({...f,business_name:e.target.value}))}/></label><label>Email *<input required type="email" value={ownerForm.email} onChange={e=>setOwnerForm(f=>({...f,email:e.target.value}))}/></label><label>Phone<input value={ownerForm.phone} onChange={e=>setOwnerForm(f=>({...f,phone:e.target.value}))}/></label><label>Business category *<input required list="sunora-owner-categories" value={ownerForm.business_category} onChange={e=>setOwnerForm(f=>({...f,business_category:e.target.value}))}/><datalist id="sunora-owner-categories">{categories.map(c=><option key={c} value={c}/>)}</datalist></label><div className="form-hint">Programme year: <b>{year}</b></div><label>Panel quantity *<input type="number" min="4" step="1" required value={ownerForm.panel_count} onChange={e=>setOwnerForm(f=>({...f,panel_count:e.target.value}))}/></label><label>Panel list value before discount (AED)<input type="number" min="0" step="0.01" value={ownerForm.panel_list_value_before_discount} onChange={e=>setOwnerForm(f=>({...f,panel_list_value_before_discount:e.target.value}))}/><small className="field-help">Owner price is calculated at 15% off panels. Shipping is included; frames and installation are separate.</small></label><label>Number of frames<input type="number" min="1" step="1" value={frameCount} onChange={e=>setFrameCount(e.target.value)}/></label><label>Ceiling height (metres)<input type="number" min="0" step="0.1" value={ceilingHeight} onChange={e=>setCeilingHeight(e.target.value)}/></label><div className="form-hint full-field">{(()=>{const panel=Number(ownerForm.panel_list_value_before_discount||0)*.85;const frames=Math.max(1,Number(frameCount)||1);const install=(Number(ceilingHeight)>3?2000:(frames===1?2000:1500))*frames;const before=panel+install;const vat=before*.05;return 'Quotation preview (AED): discounted panels '+money(panel)+' + frame/installation '+money(install)+' = before VAT '+money(before)+'; VAT 5% '+money(vat)+'; total '+money(before+vat)+'. Panel shipping included. Final amount subject to site measurement and SUNORA confirmation.';})()}</div><label className="full-field">Notes<textarea rows="3" value={ownerForm.notes} onChange={e=>setOwnerForm(f=>({...f,notes:e.target.value}))}/></label><div className="form-hint full-field">Owner ID is generated by the database. Invitation does not mark the agreement signed or cashback earned.</div><div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setShowOwner(false)}>Cancel</button><button className="primary-btn" disabled={busy}>{busy?'Saving…':'Create invitation'}</button></div>
    </form></section></div>}
    {showReferral&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowReferral(false);}}><section className="modal"><header><h2>Record direct Owner referral</h2><button className="icon-btn" onClick={()=>setShowReferral(false)}>×</button></header><form className="form-grid" onSubmit={addReferral}>
      <label className="full-field">Referring Owner *<select required value={referralForm.owner_id} onChange={e=>setReferralForm(f=>({...f,owner_id:e.target.value}))}>{ownerOptions.map(o=><option key={o.id} value={o.id}>{o.owner_id} — {o.full_name}</option>)}</select></label><label>Friend / client name *<input required value={referralForm.friend_name} onChange={e=>setReferralForm(f=>({...f,friend_name:e.target.value}))}/></label><label>Friend email<input type="email" value={referralForm.friend_email} onChange={e=>setReferralForm(f=>({...f,friend_email:e.target.value}))}/></label><label>Friend phone<input value={referralForm.friend_phone} onChange={e=>setReferralForm(f=>({...f,friend_phone:e.target.value}))}/></label><label>Invoice number *<input required value={referralForm.invoice_number} onChange={e=>setReferralForm(f=>({...f,invoice_number:e.target.value}))}/></label><label>Invoice date<input type="date" value={referralForm.invoice_date} onChange={e=>setReferralForm(f=>({...f,invoice_date:e.target.value}))}/></label><label>Currency<select value={referralForm.currency} onChange={e=>setReferralForm(f=>({...f,currency:e.target.value}))}><option>AED</option><option>USD</option></select></label><label>Panel value before VAT *<input required type="number" min="0" step="0.01" value={referralForm.panel_value_before_vat} onChange={e=>setReferralForm(f=>({...f,panel_value_before_vat:e.target.value}))}/></label><label className="full-field">Panels / description<input value={referralForm.panel_description} onChange={e=>setReferralForm(f=>({...f,panel_description:e.target.value}))}/></label><label className="full-field">Notes<textarea rows="3" value={referralForm.notes} onChange={e=>setReferralForm(f=>({...f,notes:e.target.value}))}/></label><div className="form-hint full-field">15% is earned only after the invoice is paid in full. The friend's 5% is earned after site completion. Both rates apply to panel value before VAT only.</div><div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setShowReferral(false)}>Cancel</button><button className="primary-btn" disabled={busy}>{busy?'Saving…':'Save referral'}</button></div>
    </form></section></div>}
  </div>;
}
