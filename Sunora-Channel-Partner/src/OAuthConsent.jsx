import React, { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';

const styles = {
  page: { minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: 'radial-gradient(circle at 50% 0%, #fff8e9, #f5f0e7 55%, #eee7db)', color: '#302719', fontFamily: 'Inter, Arial, sans-serif' },
  card: { width: '100%', maxWidth: 520, background: '#fffdf9', border: '1px solid #dfcfad', borderRadius: 18, padding: 32, boxShadow: '0 18px 60px rgba(69,48,12,.10)' },
  logo: { display: 'block', width: 180, maxWidth: '70%', objectFit: 'contain', margin: '0 auto 22px' },
  eyebrow: { textAlign: 'center', letterSpacing: '.18em', fontSize: 10, fontWeight: 700, color: '#a6700a', marginBottom: 10 },
  title: { fontFamily: 'Georgia, serif', fontSize: 27, fontWeight: 500, textAlign: 'center', margin: '0 0 10px', color: '#8d620d' },
  muted: { color: '#756b5d', fontSize: 14, lineHeight: 1.65, textAlign: 'center' },
  label: { display: 'block', fontSize: 12, fontWeight: 700, margin: '14px 0 6px' },
  input: { width: '100%', boxSizing: 'border-box', padding: '12px 13px', border: '1px solid #d8c9aa', borderRadius: 9, fontSize: 14, background: '#fff' },
  primary: { width: '100%', border: 0, borderRadius: 9, padding: 14, background: '#a6700a', color: '#fff', fontWeight: 700, cursor: 'pointer', marginTop: 18 },
  secondary: { width: '100%', border: '1px solid #c9b78f', borderRadius: 9, padding: 13, background: '#fff', color: '#6b4b0a', fontWeight: 700, cursor: 'pointer', marginTop: 9 },
  notice: { padding: 12, borderRadius: 9, background: '#f7f0e4', border: '1px solid #e2d3b5', fontSize: 13, lineHeight: 1.6, marginTop: 14 },
  error: { padding: 12, borderRadius: 9, background: '#fff1ef', border: '1px solid #e7b8b0', color: '#923b31', fontSize: 13, lineHeight: 1.5, marginTop: 14 },
  scope: { display: 'inline-block', padding: '6px 9px', borderRadius: 20, background: '#f5eddd', color: '#79540d', fontSize: 12, margin: '4px 5px 0 0' }
};

export default function OAuthConsent() {
  const authorizationId = new URLSearchParams(window.location.search).get('authorization_id');
  const [session, setSession] = useState(null);
  const [details, setDetails] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');

  const loadAuthorization = useCallback(async (currentSession) => {
    if (!currentSession?.access_token) return;
    setChecking(true);
    setError('');
    const { data: userData, error: userError } = await supabase.auth.getUser(currentSession.access_token);
    if (userError || !userData?.user) {
      setError('Your SUNORA session could not be verified. Please sign in again.');
      setChecking(false);
      return;
    }
    const { data: profile, error: profileError } = await supabase
      .from('profiles').select('role,full_name').eq('id', userData.user.id).maybeSingle();
    if (profileError || profile?.role !== 'admin') {
      setError('Only an authorized SUNORA administrator can approve Claude access. Please use an Admin account.');
      setChecking(false);
      return;
    }
    if (!authorizationId) {
      setError('The authorization request is missing its authorization_id. Return to Claude and reconnect the SUNORA connector.');
      setChecking(false);
      return;
    }
    const { data, error: detailsError } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
    if (detailsError || !data) {
      setError(detailsError?.message || 'Could not load the Claude authorization request.');
      setChecking(false);
      return;
    }
    if (!('authorization_id' in data) && data.redirect_url) {
      window.location.assign(data.redirect_url);
      return;
    }
    setDetails(data);
    setChecking(false);
  }, [authorizationId]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setError('SUNORA authentication is not configured on this deployment.');
      setChecking(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) loadAuthorization(data.session);
      else setChecking(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) loadAuthorization(nextSession);
      else { setDetails(null); setChecking(false); }
    });
    return () => subscription.unsubscribe();
  }, [loadAuthorization]);

  async function signIn(e) {
    e.preventDefault();
    setBusy(true); setError('');
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) {
      setError(signInError.message);
      setBusy(false);
      return;
    }
    setSession(data.session);
    await loadAuthorization(data.session);
    setBusy(false);
  }

  async function decide(decision) {
    if (!authorizationId || !details || busy) return;
    setBusy(true); setError('');
    const method = decision === 'approve' ? 'approveAuthorization' : 'denyAuthorization';
    const { data, error: decisionError } = await supabase.auth.oauth[method](authorizationId);
    if (decisionError || !data?.redirect_url) {
      setError(decisionError?.message || 'SUNORA could not complete the authorization decision.');
      setBusy(false);
      return;
    }
    window.location.assign(data.redirect_url);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null); setDetails(null); setError('');
  }

  return (
    <main style={styles.page}>
      <section style={styles.card}>
        <img src="/sunora-logo.png" alt="SUNORA — Your Wellness Sun" style={styles.logo} />
        <div style={styles.eyebrow}>SECURE CONNECTION · CLAUDE</div>
        <h1 style={styles.title}>SUNORA access approval</h1>
        <p style={styles.muted}>Connect Claude to the SUNORA Channel Partner workspace using your existing SUNORA administrator account.</p>
        {error && <div role="alert" style={styles.error}>{error}</div>}
        {checking && <div style={styles.notice}>Checking your SUNORA session and the requested permissions…</div>}
        {!checking && !session && (
          <form onSubmit={signIn}>
            <div style={styles.notice}>Sign in with your SUNORA administrator email and password. Partner accounts cannot authorize administrative MCP access.</div>
            <label style={styles.label}>Admin email</label>
            <input style={styles.input} type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} />
            <label style={styles.label}>Password</label>
            <input style={styles.input} type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} />
            <button style={styles.primary} disabled={busy}>{busy ? 'Signing in…' : 'Sign in securely'}</button>
          </form>
        )}
        {!checking && session && details && (
          <>
            <div style={styles.notice}>
              <b>{details.client?.name || 'An external MCP client'}</b> is requesting access to your SUNORA account.
              <div style={{marginTop:8}}><b>Redirect address:</b><br/><span style={{wordBreak:'break-all'}}>{details.redirect_uri || 'Not provided'}</span></div>
              {details.scope && <div style={{marginTop:10}}><b>Requested identity scopes</b><br/>{details.scope.split(' ').filter(Boolean).map(scope=><span key={scope} style={styles.scope}>{scope}</span>)}</div>}
            </div>
            <div style={styles.notice}><b>Important:</b> Approval lets the connected Claude client use the SUNORA MCP tools available to your Admin account, including partner and invoice read/write operations. Only approve if you initiated this connection.</div>
            <button style={styles.primary} disabled={busy} onClick={()=>decide('approve')}>{busy ? 'Processing…' : 'Approve Claude connection'}</button>
            <button style={styles.secondary} disabled={busy} onClick={()=>decide('deny')}>Deny access</button>
            <button style={{...styles.secondary,background:'transparent'}} disabled={busy} onClick={signOut}>Sign out</button>
          </>
        )}
        <p style={{...styles.muted,fontSize:11,marginTop:22}}>SUNORA LIGHT FITTINGS AND FIXTURES TRADING L.L.C · DUBAI, UAE</p>
      </section>
    </main>
  );
}
