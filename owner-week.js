/* =====================================================================================================================
   THIS WEEK, the owners' Monday briefing (2026-12-03, Samantha's "Yes, build it", Reports & Insights Phase 3). Owners only.
   Money (billed, collected, owed, payroll) comes from the private Money snapshot (owner-money.js; the snapshot's `week`
   section is written by the Thursday payroll check on Samantha's Mac from AxisCare billing and the Viventium register).
   Hours, clients and overtime come live from AxisCare through the huddle-week function (read only, office sign-in).
   Leads come from this page's own lead list. Nothing financial is in this file. Nothing is sent to anyone.
   Rules: a number that can't be read shows "not known yet", never 0. Margin here is billed minus caregiver payroll and an
   estimate of employer taxes; profit after office costs waits on the QuickBooks rebuild and the page says so.
   ===================================================================================================================== */
(function(){
  'use strict';
  const FN = 'https://zngsgedlsxinbygwmxwn.supabase.co/functions/v1/huddle-week';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const UNK = '<span class="muted" style="font-size:.85rem;font-weight:400">not known yet</span>';
  const money = n => n == null || isNaN(n) ? null : '$' + Math.round(n).toLocaleString('en-US');
  const add = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
  const mondayOf = d => add(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7));
  const dayWord = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '';
  const GOAL_MARGIN = 38;   // published median gross margin (Activated Insights); her goal "38% or better" in the proposal

  /** The numbers, from the snapshot's week section. Pure: the test calls it. */
  function figures(w){
    if(!w || typeof w !== 'object') return null;
    const p = w.payroll || {}, tax = typeof w.tax_rate_est === 'number' ? w.tax_rate_est : 0.10;
    const cost = typeof p.caregiver_gross === 'number' ? p.caregiver_gross * (1 + tax) : null;
    const margin = typeof w.billed === 'number' && w.billed > 0 && cost != null ? Math.round((w.billed - cost) / w.billed * 1000) / 10 : null;
    const change = typeof w.billed === 'number' && typeof w.billed_prev === 'number' && w.billed_prev > 0 ? Math.round((w.billed - w.billed_prev) / w.billed_prev * 1000) / 10 : null;
    return { billed: w.billed, change, cost, margin, tax, collected: w.collected, owed: w.owed, over30: w.over_30, over30n: w.over_30_count,
      ot: p.ot, gross: p.gross, office: p.office, start: w.week_start, end: w.week_end, notes: Array.isArray(w.notes) ? w.notes : [] };
  }
  async function hw(from, to){
    try{
      const s = (await sb.auth.getSession()).data.session; if(!s) return null;
      const r = await fetch(FN, { method: 'POST', headers: { Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to }) });
      const j = await r.json().catch(() => ({})); return r.ok && j.ok ? j.week : null;
    }catch(e){ return null; }
  }
  function leadSpeed(){
    const L = (typeof LEADS !== 'undefined' && Array.isArray(LEADS)) ? LEADS : [];
    const from = add(today(), -30);
    const fresh = L.filter(l => l && !l.spam && !l.archived && String(l.created_at || '').slice(0, 10) >= from);
    const tried = fresh.filter(l => l.first_human_attempt_at);
    const fast = tried.filter(l => (Date.parse(l.first_human_attempt_at) - Date.parse(l.created_at)) / 6e4 <= 5).length;
    const open = L.filter(l => l && !l.spam && !l.archived && l.status !== 'Converted' && l.status !== 'Lost');
    const late = open.filter(l => { const f = String(l.follow_up_due || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(f) && f < today(); }).length;
    return { n: fresh.length, fast, pct: fresh.length ? Math.round(fast / fresh.length * 100) : null, late, open: open.length };
  }
  /* WINS TO PRAISE (her word 2026-12-03: "meetings should also feed me 'wins' and things to praise the team for"; she is moving
     4 hours away and wants to stay close). Found in the records, last week: families who started care, shifts covered and
     who said yes, new families called within 5 minutes, kind words families said, and each coordinator's best graded call
     (owners read every call). For her to thank people; nothing is sent and nothing is ranked. */
  async function winsFor(from, to){
    const inW = d => { const x = String(d || '').slice(0, 10); return !!x && x >= from && x <= to; };
    const L = (typeof LEADS !== 'undefined' && Array.isArray(LEADS)) ? LEADS.filter(l => l && !l.spam && !l.archived) : [];
    const name = l => l.client_name || [l.client_first_name, l.client_last_name].filter(Boolean).join(' ') || [l.first_name, l.last_name].filter(Boolean).join(' ') || 'A family';
    const out = [];
    L.filter(l => inW(l.converted_at)).forEach(l => out.push(['Started', 'Started care: ' + name(l) + (l.assigned_coordinator ? ' · thank ' + String(l.assigned_coordinator).split(' ')[0] : '')]));
    const fast = {}; L.filter(l => inW(l.created_at) && l.first_human_attempt_at && (Date.parse(l.first_human_attempt_at) - Date.parse(l.created_at)) / 6e4 <= 5)
      .forEach(l => { const o = String(l.assigned_coordinator || 'The team').split(' ')[0]; fast[o] = (fast[o] || 0) + 1; });
    Object.entries(fast).forEach(([o, k]) => out.push(['Fast', o + ' called ' + k + ' new famil' + (k > 1 ? 'ies' : 'y') + ' within 5 minutes']));
    try{ const { data } = await sb.from('app_data').select('data').eq('key', 'coverage_cases').maybeSingle();
      const cov = ((data && Array.isArray(data.data)) ? data.data : []).filter(c => c && c.status === 'resolved' && c.covered_by && inW(c.resolved_at));
      if(cov.length){ const cg = {}; cov.forEach(c => { const n = String(c.covered_by).split(' ')[0]; cg[n] = (cg[n] || 0) + 1; });
        out.push(['Covered', cov.length + ' open shift' + (cov.length > 1 ? 's' : '') + ' covered · caregivers who said yes: ' + Object.entries(cg).map(([n, k]) => n + (k > 1 ? ' (' + k + ')' : '')).join(', ')]); } }catch(e){}
    try{ const { data } = await sb.from('kind_words').select('quote,who,about,created_at').gte('created_at', from + 'T00:00:00').lte('created_at', to + 'T23:59:59').limit(10);
      (data || []).slice(0, 4).forEach(k => out.push(['Kind words', '"' + String(k.quote || '').slice(0, 140) + '"' + (k.who ? ' (' + k.who + ')' : '') + (k.about ? ' about ' + k.about : '')])); }catch(e){}
    try{ const { data } = await sb.from('call_grades').select('staff_name,staff,strength,yes,msg_at,status').eq('status', 'graded').gte('msg_at', from + 'T00:00:00').lte('msg_at', to + 'T23:59:59').limit(200);
      const best = {}; (data || []).forEach(g => { const k = g.staff_name || g.staff; if(!k || !g.strength) return; if(!best[k] || (g.yes || 0) > (best[k].yes || 0)) best[k] = g; });
      Object.entries(best).forEach(([k, g]) => out.push(['Great call', String(k).split(' ')[0] + ': ' + g.strength])); }catch(e){}
    return out;
  }
  const tile = (label, value, sub) => '<div class="ow-t"><div class="ow-l">' + esc(label) + '</div><div class="ow-n">' + (value == null ? UNK : esc(value)) + '</div>' + (sub ? '<div class="ow-s">' + esc(sub) + '</div>' : '') + '</div>';
  const need = (tag, cls, text) => '<div class="ow-r"><span class="ow-p ow-' + cls + '">' + esc(tag) + '</span><span>' + esc(text) + '</span></div>';

  let SNAP = null, busy = false;
  async function render(){
    const box = document.getElementById('owner-week'); if(!box || busy) return; busy = true;
    try{
      const f = figures(SNAP && SNAP.week);
      const mon = mondayOf(today()), last = [add(mon, -7), add(mon, -1)], prior = [add(mon, -14), add(mon, -8)], now = [mon, add(mon, 6)], next = [today(), add(today(), 13)];
      box.innerHTML = '<div class="muted">Pulling this week from AxisCare…</div>';
      const [a, b, c, n] = await Promise.all([hw(last[0], last[1]), hw(prior[0], prior[1]), hw(now[0], now[1]), hw(next[0], next[1])]);
      const sp = leadSpeed();
      let h = '<div class="muted" style="margin-bottom:.6rem">Last week, ' + esc(dayWord(last[0])) + ' to ' + esc(dayWord(last[1])) + '. Money is for the payroll week '
        + (f && f.start ? esc(dayWord(f.start)) + ' to ' + esc(dayWord(f.end)) : 'not known yet') + '.</div>';
      h += '<div class="ow-g">'
        + tile('Billed', f ? money(f.billed) : null, f && f.change != null ? (f.change >= 0 ? 'up ' : 'down ') + Math.abs(f.change) + '% from the week before' : 'private pay in AxisCare')
        + tile('Caregiver payroll', f ? money(f.cost) : null, f ? 'gross plus ' + Math.round(f.tax * 100) + '% employer taxes (estimate)' : '')
        + tile('Gross margin', f && f.margin != null ? f.margin + '%' : null, 'goal ' + GOAL_MARGIN + '% or better')
        + tile('Collected · owed', f && f.collected != null ? money(f.collected) + ' · ' + (money(f.owed) || '?') : null, f && f.over30 != null ? money(f.over30) + ' over 30 days' : '')
        + '</div><div class="ow-g">'
        + tile('Hours of care', a ? Math.round(a.hours) : null, a && a.live_in_hours ? Math.round(a.live_in_hours) + ' live-in' : '')
        + tile('Change in hours', a && b ? (a.hours >= b.hours ? '+' : '−') + Math.abs(Math.round(a.hours - b.hours)) : null, 'from the week before')
        + tile('Overtime paid', f ? money(f.ot) : null, c ? c.over_40.length + ' headed past 40 this week' : '')
        + tile('Clients', a ? a.active_clients : null, a && a.covered_pct != null ? a.covered_pct + '% of visits covered' : '')
        + '</div>';
      const items = [];
      if(f && f.over30) items.push(need('Money', 'bad', money(f.over30) + ' owed over 30 days' + (f.over30n ? ' (' + f.over30n + ' invoices)' : '') + ': check each in AxisCare billing'));
      if(f && f.margin != null && f.margin < GOAL_MARGIN) items.push(need('Margin', 'warn', 'Gross margin ' + f.margin + '%, under the ' + GOAL_MARGIN + '% goal: overtime and live-in pay are the first places to look'));
      if(sp.pct != null && sp.pct < 100) items.push(need('Leads', 'warn', 'First try within 5 minutes: ' + sp.pct + '% (' + sp.fast + ' of ' + sp.n + ', goal 100%) · ' + sp.late + ' follow-ups late'));
      if(n && n.open) items.push(need('Staffing', 'warn', n.open + ' open visits in the next 14 days'));
      if(c && c.over_40.length) items.push(need('Overtime', 'warn', c.over_40.map(x => x.name.split(' ')[0] + ' ' + Math.round(x.hours) + ' h').join(', ') + ' this week'));
      const ws = await winsFor(last[0], last[1]);
      h += '<div style="margin-top:1rem;font-weight:700;color:var(--navy)">Wins to praise</div>' + (ws.map(([t, x]) => '<div class="ow-r"><span class="ow-p ow-good">' + esc(t) + '</span><span>' + esc(x) + '</span></div>').join('')
        || '<div class="muted">No wins found in the records for last week. Ask the team what went well.</div>');
      h += '<div style="margin-top:1rem;font-weight:700;color:var(--navy)">Needs you this week</div>' + (items.join('') || '<div class="muted">Nothing needs you.</div>');
      h += '<div class="muted" style="margin-top:.8rem;font-size:.82rem">' + (f ? f.notes.map(esc).join(' ') + ' ' : '')
        + 'Profit after office costs waits on the QuickBooks rebuild; until then this is billed against caregiver payroll only.</div>';
      box.innerHTML = h;
    } finally { busy = false; }
  }
  try{ const st = document.createElement('style');
    st.textContent = '.ow-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.6rem;margin-bottom:.6rem}.ow-t{background:#F6F9FD;border-radius:8px;padding:.6rem .75rem}'
      + '.ow-l{font-size:.8rem;color:#6B7280}.ow-n{font-size:1.45rem;font-weight:700;color:var(--navy,#0E3860)}.ow-s{font-size:.8rem;color:#6B7280}'
      + '.ow-r{display:flex;gap:.6rem;align-items:center;border:1px solid #E2E8F0;border-radius:8px;padding:.45rem .6rem;margin-top:.4rem;font-size:.9rem}'
      + '.ow-p{font-size:.75rem;font-weight:700;padding:.1rem .5rem;border-radius:999px;white-space:nowrap}.ow-bad{background:#FEE2E2;color:#991B1B}.ow-good{background:#DCFCE7;color:#166534}.ow-warn{background:#FEF3C7;color:#92400E}';
    document.head.appendChild(st); }catch(e){}
  document.addEventListener('owner-money:loaded', ev => { SNAP = ev.detail || null; render(); });
  document.addEventListener('owner-money:failed', () => { SNAP = null; render(); });
  window.OwnerWeek = { render, figures, leadSpeed, winsFor };
})();
