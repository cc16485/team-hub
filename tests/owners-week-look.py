"""Owners Hub This week tab (2026-12-03, Reports & Insights Phase 3): the real page, offline, MADE-UP numbers only.
The money comes from a fake Money snapshot `week` section; AxisCare numbers from a fake huddle-week answer.
python3 tests/owners-week-look.py"""
from playwright.sync_api import sync_playwright
import os
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
HTML = open(os.path.join(HERE, 'owners.html')).read()
JS = open(os.path.join(HERE, 'owner-week.js')).read()

T = r"""async()=>{
  const R=[], ok=(n,c,d)=>R.push([c?'PASS':'FAIL',n,c?'':JSON.stringify(d===undefined?'':d).slice(0,600)]); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  for(const id of ['signin','notowner']){ const g=document.getElementById(id); if(g) g.style.display='none'; }
  document.getElementById('app').style.display='block';
  ok('a This week tab sits right after Cockpit', [...document.querySelectorAll('nav.tabs button')].map(b=>b.dataset.t).slice(0,2).join(',')==='cockpit,week');
  go('week', document.querySelector('nav.tabs button[data-t=week]'));
  const ymd=d=>new Date(Date.now()+d*864e5).toLocaleDateString('en-CA',{timeZone:'America/Chicago'});
  (0,eval)("sb.auth.getSession=async()=>({data:{session:{access_token:'t'}}})");
  (0,eval)("LEADS=[{created_at:'"+ymd(-3)+"T10:00:00Z', first_human_attempt_at:'"+ymd(-3)+"T10:02:00Z', status:'New'},{created_at:'"+ymd(-5)+"T10:00:00Z', first_human_attempt_at:'"+ymd(-5)+"T12:00:00Z', status:'Contacted', follow_up_due:'"+ymd(-1)+"'}]");
  window.__calls=[];
  { const mon=(()=>{ const d=ymd(0); const t=new Date(d+'T12:00:00Z'); t.setUTCDate(t.getUTCDate()-((t.getUTCDay()+6)%7)-7); return t.toISOString().slice(0,10); })(); const mid=new Date(Date.parse(mon+'T15:00:00Z')+864e5).toISOString();
    window.__mid=mid;
    const ans={ app_data:{ data:{ data:[{ status:'resolved', covered_by:'Bea Sample', resolved_at:mid },{ status:'open' }] }, error:null },
      kind_words:{ data:[{ quote:'Ana was wonderful', who:'Keith', about:'Ana Care', created_at:mid }], error:null },
      call_grades:{ data:[{ staff_name:'Kim Office', strength:'Let the family tell their story', yes:6, status:'graded', msg_at:mid },{ staff_name:'Kim Office', strength:'Weaker call', yes:2, status:'graded', msg_at:mid }], error:null } };
    (0,eval)("sb.from=(t)=>{ const r=window.__ANS[t]||{data:[],error:null}; const p=new Proxy(function(){},{ get(_,k){ if(k==='then') return (a,b)=>Promise.resolve(r).then(a,b); if(k==='maybeSingle'||k==='single') return ()=>Promise.resolve(r); return ()=>p; } }); return p; }");
    window.__ANS=ans;
    (0,eval)("LEADS.push({created_at:'2026-01-01T00:00:00Z', converted_at:'"+mid+"', client_name:'Started Family', assigned_coordinator:'Kim', status:'Converted'})"); }
  window.fetch=async(u,init)=>{ const b=JSON.parse(init.body); window.__calls.push(String(u)); if(window.__down) return new Response('{"ok":false,"error":"x"}',{status:200});
    const prior=b.from<ymd(-13); return new Response(JSON.stringify({ok:true, week:{ hours: prior?600.2:663.4, live_in_hours:168.1, active_clients:18, covered_pct:94, open:3, over_40:[{name:'Ada Test',hours:46.2}], by_caregiver:[], open_list:[] }}),{status:200}); };
  const W={ week_start:'2026-11-23', week_end:'2026-11-29', billed:10000, billed_prev:9000, collected:9500, owed:4000, over_30:1500, over_30_count:2,
    payroll:{ gross:7000, office:800, caregiver_gross:6000, ot:250 }, tax_rate_est:0.10, notes:['Test note.'] };
  const f=OwnerWeek.figures(W);
  ok('margin = (billed - caregiver payroll x 1.10) / billed', f.margin===34 && Math.round(f.cost)===6600, f);
  ok('change from the week before', f.change===11.1, f.change);
  ok('no week section: no figures (never zeros)', OwnerWeek.figures(null)===null);
  document.dispatchEvent(new CustomEvent('owner-money:loaded',{ detail:{ week:W } })); await sleep(300);
  const t=document.getElementById('owner-week').innerText;
  ok('money tiles', /Billed\s*\$10,000\s*up 11\.1% from the week before/.test(t) && /Caregiver payroll\s*\$6,600/.test(t) && /Gross margin\s*34%\s*goal 38% or better/.test(t) && /\$9,500 · \$4,000/.test(t) && /\$1,500 over 30 days/.test(t), t);
  ok('AxisCare tiles, rounded', /Hours of care\s*663\s*168 live-in/.test(t) && /Change in hours\s*\+63/.test(t) && /Overtime paid\s*\$250/.test(t) && /Clients\s*18/.test(t), t);
  ok('needs you: money over 30, margin under goal, leads speed, open visits, overtime', /\$1,500 owed over 30 days \(2 invoices\)/.test(t) && /Gross margin 34%, under the 38% goal/.test(t) && /First try within 5 minutes: 50% \(1 of 2, goal 100%\) · 1 follow-ups late/.test(t) && /3 open visits/.test(t) && /Ada 46 h this week/.test(t), t);
  ok('wins to praise: started, covered with caregivers who said yes, kind words, best call per coordinator', /Wins to praise/.test(t) && /Started care: Started Family · thank Kim/.test(t) && /1 open shift covered · caregivers who said yes: Bea/.test(t) && /"Ana was wonderful" \(Keith\) about Ana Care/.test(t) && /Kim: Let the family tell their story/.test(t) && !/Weaker call/.test(t), t.slice(t.indexOf('Wins'), t.indexOf('Wins')+500));
  ok('the QuickBooks caveat and the snapshot note show', /waits on the QuickBooks rebuild/.test(t) && /Test note\./.test(t));
  ok('only the huddle-week function is called', window.__calls.length===4 && window.__calls.every(u=>/functions\/v1\/huddle-week$/.test(u)), window.__calls);
  window.__down=true; document.dispatchEvent(new CustomEvent('owner-money:failed',{ detail:'x' })); await sleep(300);
  const t2=document.getElementById('owner-week').innerText;
  ok('nothing readable: "not known yet", never $0 or 0 hours', /not known yet/.test(t2) && !/\$0\b/.test(t2) && !/Hours of care\s*0\b/.test(t2), t2);
  ok('no em dash on the page', !/—/.test(t+t2));
  return R;
}"""

R = []
R.append(['PASS' if 'owner-week.js?v=2' in HTML else 'FAIL', 'owners.html loads owner-week.js', ''])
R.append(['PASS' if 'innerHTML' in JS and 'esc(' in JS else 'FAIL', 'everything drawn goes through esc()', ''])
R.append(['PASS' if not any(w in JS for w in ('send_message', 'ghl', 'mailto:')) else 'FAIL', 'nothing is sent from this tab', ''])
with sync_playwright() as p:
    b = p.chromium.launch()
    for size in ({'width': 1100, 'height': 1100}, {'width': 390, 'height': 844}):
        pg = b.new_page(viewport=size)
        pg.route('**/*', lambda r: r.abort() if 'supabase.co' in r.request.url else r.continue_())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto('file://' + HERE + '/owners.html'); pg.wait_for_timeout(1200)
        out = pg.evaluate(T)
        wide = pg.evaluate('document.documentElement.scrollWidth')
        out.append(['PASS' if wide <= size['width'] + 2 else 'FAIL', 'no sideways scrolling at ' + str(size['width']), wide])
        R += [[s, str(size['width']) + ': ' + n, d] for s, n, d in out]
        pg.close()
    b.close()
for s, n, d in R: print(s, '·', n, '' if s == 'PASS' else d)
print(sum(r[0] == 'PASS' for r in R), '/', len(R))
