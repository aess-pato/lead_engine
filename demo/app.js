{
/* ================= Konstanten ================= */
const P=[['ip','IP'],['rnd','R&D'],['product','Produkt & Portfolio'],['strategy','Strategie/Innovation'],['clevel','C-Level'],['lawfirm','Kanzleien']];
const PN=Object.fromEntries(P);
const FLOW=[['vorgeschlagen','Vorgeschlagen'],['zugewiesen','Zugewiesen'],['kontaktiert','Kontaktiert'],['gespraech','Im Gespräch'],['demo','Demo vereinbart'],['gewonnen','Kunde gewonnen']];
const OUT=[['spaeter','Später'],['kein_interesse','Kein Interesse'],['passt_nicht','Passt nicht']];
const SN=Object.fromEntries([...FLOW,...OUT]);
const RANK=Object.fromEntries(FLOW.map(([k],i)=>[k,i]));
const NEEDS_CONTACT=new Set(['kontaktiert','gespraech','demo','gewonnen']);
const REASONS={passt_nicht:['Zu klein','Falsche Branche','Kein Patentfokus','Nutzt Wettbewerber','Schon in Kontakt','Sonstiges'],
 kein_interesse:['Kein Bedarf','Kein Budget','Falscher Zeitpunkt','Niemand erreicht','Sonstiges']};
const CHANNELS=['LinkedIn','Telefon','E-Mail','Persönlich','Messe','Event'];
const SIG={growth:'Anmeldewachstum',opposition:'Einspruchsverfahren',new_fields:'Neue Technikfelder',competitor:'Wettbewerbsdruck',visit:'Website-Besuch',pricing:'Preisseite besucht',form:'Webflow-Formular',hiring:'Stellenanzeige IP',upc:'UPC-Verfahren',first_filer:'Erste EP-/PCT-Anmeldung',inventors:'Erfinder:innen neu im Haus'};
const MARKETING={visit:'SalesViewer: Website-Besuch',pricing:'SalesViewer: Preisseite',form:'Webflow-Formular'};

const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when=t=>{const d=new Date(t),n=new Date();const tm=d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});return d.toDateString()===n.toDateString()?'heute, '+tm:d.toLocaleDateString('de-DE',{day:'numeric',month:'short'})+', '+tm};
const pct=x=>Math.round(x*100)+' %';

/* ================= Zustand ================= */
const hot=window.claude?.hot;
let S={view:'list',scope:'',persona:'',q:'',open:null,drafts:{}};
let isOwner=false,data=null,docs={},notes=[],db=null,user=null,sample=null,dl=null,me={id:null},canWrite=true,live='wait',prof={};
let pick=null,oPersona=null,oKind='email',stageDraft=null,busy=false,asking=false;
const snap=()=>hot?.snapshot(()=>({...S}));
const lead=id=>data.leads.find(l=>l.id===id);
const st=id=>docs[id]||{};
const stageOf=id=>{const s=st(id).stage||'vorgeschlagen';return SN[s]?s:'spaeter'};
const myTask=id=>{const d=st(id);return d.task&&!d.task.done&&d.assignee&&d.assignee===me.id};
const nm=id=>prof[id]?.name||'Jemand';
const av=(id,c='')=>prof[id]?.avatarUrl?`<img class="av ${c}" alt="" src="${esc(prof[id].avatarUrl)}">`:`<span class="av ${c}"></span>`;
const scls=t=>t>=70?'hot':t>=50?'mid':'';
const warm=l=>!!l.intent&&(l.intent.visits>0||!!l.intent.form);
const intentPill=(l,short)=>{const i=l.intent||{};const o=[];if(i.form)o.push(short?`<span class="pill hotp" title="Formular: ${esc(i.form)}">Formular</span>`:`<span class="pill hotp">Formular: ${esc(i.form)}</span>`);if(i.visits)o.push(short?`<span class="pill web" title="${esc(i.visits)}× auf der Website${i.pricing?' · Preisseite':''}">${esc(i.visits)}× Website${i.pricing?' · €':''}</span>`:`<span class="pill web">${esc(i.visits)}× auf der Website${i.pricing?' · Preisseite':''}</span>`);return o.join('')};
const isNew=l=>!!l.change&&(l.change.new||l.change.delta>=10||(l.change.added||[]).length>0);
const ok=()=>!!db&&canWrite&&!!me.id;

/* ================= Namen ================= */
function resolve(){
 if(!user||asking)return;
 const ids=new Set();
 for(const d of Object.values(docs)){d.assignee&&ids.add(d.assignee);d.veto?.by&&ids.add(d.veto.by);d.task?.by&&ids.add(d.task.by)}
 for(const n of notes){n.by&&ids.add(n.by);n.to&&ids.add(n.to)}
 pick&&ids.add(pick);me.id&&ids.add(me.id);
 const list=[...ids];if(!list.length)return;
 asking=true;
 user.profiles(list).then(ps=>{asking=false;let ch=false;for(const id of list){const p=ps[id];if(!prof[id]||prof[id].name!==p.name||prof[id].avatarUrl!==p.avatarUrl){prof[id]={name:p.name,avatarUrl:p.avatarUrl};ch=true}}if(ch)paint()});
}

/* ================= Kopf, Tabs, Filter ================= */
function head(){
 const f=data.funnel;
 const fo=data.leads.filter(l=>l.intent?.form).length,wb=data.leads.filter(warm).length;
 $('vSum').innerHTML=`<b>${fo} Formulare · ${wb} auf eurer Website</b> · ${esc(f.heiss)} heiß · ${esc(f.neu??0)} neu seit letzter Woche`;
 $('fp').insertAdjacentHTML('beforeend',P.map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join(''));
 $('steps').innerHTML=[['Firmen finden',`PATOffice-Daten: ${f.gefunden} DACH-Anmelder und Kanzleien, davon ${f.icp} im ICP.`],
  ['HubSpot-Abgleich',`Kunden, offene Deals und Kontakte der letzten 90 Tage fallen heraus – es bleiben ${f.nach_abgleich}.`],
  ['Score','Bis 50 Punkte ICP-Passung plus bis 50 Punkte Timing-Signale. Ab 70 heiß.'],
  ['Was ist neu','Jeder Lauf wird mit dem vorherigen verglichen: neue Firmen, Score-Sprünge ab 10 Punkten und neue Signale werden markiert.'],
  ['Persona & Einstieg','Pro Unternehmen 1–2 Personas mit Landingpage, Sales-Navigator-Suche und Gesprächseinstieg für E-Mail und Telefon.'],
  ['Rückkopplung','Jeder Status mit Kanal, Persona und Grund fließt in die Auswertung: welche Signale, Personas und Kanäle wirklich zu Gesprächen führen.']]
  .map(([a,b])=>`<p><b>${a}.</b> ${esc(b)}</p>`).join('');
}
const VIEWS={list:'Leads',board:'Funnel',tasks:'Meine Aufgaben',insights:'Auswertung'};
function chrome(){
 for(const b of $('tabs').querySelectorAll('.tab'))b.setAttribute('aria-selected',b.dataset.v===S.view);
 const n=data.leads.filter(l=>myTask(l.id)).length;
 $('cntTasks').textContent=n||'';$('cntTasks').hidden=!n;
 $('cntList').textContent=data.leads.length;
 $('vTitle').textContent=VIEWS[S.view];
 const f=data.funnel,nn=data.leads.filter(isNew).length,hot=data.leads.filter(l=>l.total>=70).length;
 const cnt={'':data.leads.length,web:data.leads.filter(warm).length,form:data.leads.filter(l=>l.intent?.form).length,hot,new:nn};
 for(const b of $('seg').children){b.setAttribute('aria-pressed',b.dataset.s===S.scope);const c=b.querySelector('span');if(c)c.textContent=cnt[b.dataset.s]}
 if($('fp').value!==S.persona)$('fp').value=S.persona;
 $('tools').hidden=S.view==='insights';
}
function filtered(){
 const t=S.q.trim().toLowerCase(),sc=S.scope,pe=S.persona;
 return data.leads.filter(l=>(!sc||(sc==='new'?isNew(l):sc==='web'?warm(l):sc==='form'?!!l.intent?.form:l.total>=70))&&(!pe||l.personas.some(p=>p.key===pe))&&(!t||[l.name,l.city,l.industry].join(' ').toLowerCase().includes(t)));
}

/* ================= Markierungen ================= */
function changePill(l){
 const c=l.change;if(!c)return'';
 if(c.new)return'<span class="pill b">Neu</span>';
 if(c.delta>=10)return`<span class="pill b">▲ +${esc(c.delta)}</span>`;
 if((c.added||[]).length)return'<span class="pill b">Neues Signal</span>';
 return'';
}
function marks(l,withStage,short){
 const id=l.id,d=st(id),c=notes.filter(n=>n.lead===id&&n.kind==='note').length,o=[intentPill(l,short),changePill(l)];
 if(d.veto)o.push(`<span class="pill r">Veto · ${esc(nm(d.veto.by))}</span>`);
 if(withStage&&stageOf(id)!=='vorgeschlagen')o.push(`<span class="pill g">${esc(SN[stageOf(id)])}${d.lastChannel?' · '+esc(d.lastChannel):''}</span>`);
 if(d.task&&!d.task.done&&d.assignee)o.push(`<span class="pill y">${av(d.assignee)}${esc(nm(d.assignee))}</span>`);
 if(c)o.push(`<span class="pill">${c} Kommentar${c>1?'e':''}</span>`);
 return o.join('');
}
const stageOptions=cur=>`<optgroup label="Funnel">${FLOW.map(([k,t])=>`<option value="${k}"${k===cur?' selected':''}>${t}</option>`).join('')}</optgroup><optgroup label="Raus">${OUT.map(([k,t])=>`<option value="${k}"${k===cur?' selected':''}>${t}</option>`).join('')}</optgroup>`;

/* ================= Ansichten ================= */
function listView(rows,empty,group){
 if(!rows.length)return`<p class="empty">${empty}</p>`;
 if(group&&!['web','form'].includes(S.scope)){const a=rows.filter(warm),b=rows.filter(l=>!warm(l));
  if(a.length&&b.length)return`<h2 class="gh"><span class="dot"></span>Waren auf eurer Website <span>${a.length} · zuerst ansprechen</span></h2>${listView(a,'',false)}<h2 class="gh">Aus Patentdaten <span>${b.length}</span></h2>${listView(b,'',false)}`}
 return`<ul class="list">${rows.map(l=>{const w=l.why_now[0]||'Nur ICP-Passung, keine aktuellen Signale';const more=l.why_now.length>1?` <em>+${l.why_now.length-1}</em>`:'';
  return`<li class="it"><button class="row" type="button" data-id="${esc(l.id)}">
   <span class="sc ${scls(l.total)}">${esc(l.total)}</span>
   <span><span class="nm">${esc(l.name)}</span><br><span class="mt">${esc(l.city)} · ${esc(l.industry)}</span></span>
   <span class="why">${esc(w)}${more}</span>
   <span class="marks">${marks(l,false,true)}</span></button>
   <select class="qs" data-qs="${esc(l.id)}" aria-label="Status von ${esc(l.name)}"${ok()&&!st(l.id).veto?'':' disabled'}>${stageOptions(stageOf(l.id))}</select></li>`}).join('')}</ul>`;
}
function boardView(rows){
 const cols=[...FLOW.map(([k,t])=>({k,t,items:rows.filter(l=>!st(l.id).veto&&stageOf(l.id)===k)})),
  {k:'out',t:'Raus',items:rows.filter(l=>!st(l.id).veto&&OUT.some(([o])=>o===stageOf(l.id)))},
  {k:'veto',t:'Veto – nicht ansprechen',items:rows.filter(l=>st(l.id).veto)}];
 const tot=rows.length||1;
 return`<div class="ff" aria-hidden="true">${cols.filter(c=>c.items.length).map(c=>`<i class="${c.k==='veto'?'v':c.k==='out'?'o':''}" style="flex:${c.items.length/tot};opacity:${c.k==='vorgeschlagen'?.35:1}"></i>`).join('')}</div>
 <div class="board">${cols.map(c=>`<div class="col ${c.k==='veto'?'veto':''}"><h2>${esc(c.t)}<span>${c.items.length}</span></h2>
  ${c.items.map(l=>`<button class="card" type="button" data-id="${esc(l.id)}"><span class="ctop"><span class="sc sm ${scls(l.total)}">${esc(l.total)}</span><span class="nm">${esc(l.name)}</span></span><span class="marks">${c.k==='out'?`<span class="pill">${esc(SN[stageOf(l.id)])}${st(l.id).reason?' · '+esc(st(l.id).reason):''}</span>`:''}${marks(l,false,true)}</span></button>`).join('')}</div>`).join('')}</div>`;
}

/* ================= LinkedIn-Export ================= */
// Spalten der LinkedIn-Vorlage für Firmenlisten (Matched Audiences)
const LI_COLS=['companyname','companywebsite','companyemaildomain','linkedincompanypageurl','stocksymbol','industry','city','state','companycountry','zipcode'];
const OUTSET=new Set(OUT.map(([k])=>k));
function exportRows(){
 const ex=$('xEx')?.checked!==false;
 return filtered().filter(l=>!ex||(!st(l.id).veto&&!OUTSET.has(stageOf(l.id))));
}
const csvCell=v=>{v=String(v??'');return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
function csvText(){
 const rows=exportRows().map(l=>{
  return [l.name,l.domain?'https://'+l.domain:'',l.domain||'','','',l.industry,l.city,'',l.country,''].map(csvCell).join(',')});
 return [LI_COLS.join(','),...rows].join('\n')+'\n';
}
function scopeLabel(){
 const s={'':'Alle',web:'Auf der Website',form:'Formular',hot:'Heiß',new:'Neu & gestiegen'}[S.scope];
 return [s,S.persona?PN[S.persona]:'',S.q?`Suche „${S.q}“`:''].filter(Boolean).join(' · ');
}
function openExport(){$('xd').showModal();renderExport()}
function renderExport(){
 const r=exportRows(),n=r.length;
 $('xSeg').textContent=scopeLabel();$('xN').textContent=n;
 $('xPrev').innerHTML=r.slice(0,5).map(l=>`<tr><td>${esc(l.name)}</td><td>${esc(l.domain||'')}</td><td>${esc(l.country)}</td></tr>`).join('')+(n>5?`<tr><td colspan="3" class="mt">… und ${n-5} weitere</td></tr>`:'');
 $('xWarn').hidden=n>=100;
 $('xSave').hidden=!dl;$('xMsg').textContent='';
}
async function saveCsv(btn){
 const d=new Date(),ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const slug=(scopeLabel()||'alle').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 btn.disabled=true;
 try{await dl.save({filename:`linkedin-zielgruppe-${slug}-${ds}.csv`,data:new Blob(['\ufeff'+csvText()],{type:'text/csv'})});$('xMsg').textContent='Gespeichert.'}
 catch(e){$('xMsg').textContent='Nicht gespeichert. Alternativ: Kopieren.'}
 finally{btn.disabled=false}
}

/* ================= Auswertung ================= */
function journey(l){
 const ev=notes.filter(n=>n.lead===l.id&&(n.kind==='stage'||n.kind==='done')).sort((a,b)=>a.at-b.at);
 let reached=RANK[stageOf(l.id)]??-1,channel=null,persona=null;
 const touches=[];
 for(const k of ['growth','opposition','new_fields','competitor','hiring'])if(l.signals.includes(k)){touches.push('PATOffice-Signal');break}
 for(const k of ['visit','pricing','form'])if(l.signals.includes(k))touches.push(MARKETING[k]);
 for(const e of ev){const s=e.kind==='done'?'kontaktiert':e.stage;if(RANK[s]!==undefined)reached=Math.max(reached,RANK[s]);
  if(e.channel){channel=channel||e.channel;touches.push('Ansprache: '+e.channel)}if(e.persona)persona=persona||e.persona}
 const d=st(l.id);if(!channel&&d.lastChannel)channel=d.lastChannel;if(!persona&&d.lastPersona)persona=d.lastPersona;
 return{reached,channel,persona,touches,out:OUT.some(([o])=>o===stageOf(l.id))?stageOf(l.id):null,reason:d.reason};
}
function bars(rows,base){
 return rows.map(r=>`<div class="br"><span>${esc(r.label)}</span><span class="t"><i style="width:${r.n?r.rate*100:0}%"></i>${base!=null?`<u style="left:${base*100}%"></u>`:''}</span><b>${r.n?pct(r.rate):'–'} <small>n=${r.n}</small></b></div>`).join('');
}
function insightsView(){
 const J=data.leads.map(l=>({l,...journey(l)}));
 const worked=J.filter(j=>j.reached>=RANK.kontaktiert);
 const talk=worked.filter(j=>j.reached>=RANK.gespraech),demo=worked.filter(j=>j.reached>=RANK.demo),won=worked.filter(j=>j.reached>=RANK.gewonnen);
 const outs=J.filter(j=>j.out);
 const base=worked.length?talk.length/worked.length:0;
 let h=`<div class="sub"><span>Was führt zu Gesprächen? Grundlage: jeder Status, den ihr setzt.</span>${live==='off'?'<span class="note">Gemeinsame Daten in dieser Ansicht nicht verfügbar.</span>':''}</div>
 <div class="kpis">
  <div class="kpi"><b>${worked.length}</b><span>angesprochen</span></div>
  <div class="kpi"><b>${talk.length}</b><span>im Gespräch oder weiter</span></div>
  <div class="kpi"><b>${demo.length}</b><span>Demos</span></div>
  <div class="kpi"><b>${won.length}</b><span>Kunden gewonnen</span></div>
  <div class="kpi"><b>${worked.length?pct(base):'–'}</b><span>Ansprache → Gespräch</span></div>
 </div>`;
 if(!worked.length&&!outs.length)return h+`<div class="hint">Noch keine Ergebnisse. Sobald ihr in der Liste Status setzt – <b>Kontaktiert</b> mit Kanal und Persona, <b>Im Gespräch</b>, <b>Demo</b>, oder <b>Passt nicht</b> mit Grund – zeigt diese Seite, welche Signale, Personas, Kanäle und Score-Bereiche wirklich zu Gesprächen führen, und wie sich Demos auf Marketing- und Sales-Touchpoints verteilen.</div>`;
 const grp=(keyFn,labels)=>{const m={};for(const j of worked){for(const k of [].concat(keyFn(j)||[])){(m[k]=m[k]||{n:0,t:0}).n++;if(j.reached>=RANK.gespraech)m[k].t++}}
  return Object.entries(m).map(([k,v])=>({label:labels?labels[k]||k:k,n:v.n,rate:v.t/v.n})).sort((a,b)=>b.rate-a.rate||b.n-a.n)};
 const bySig=grp(j=>j.l.signals,SIG),byPer=grp(j=>j.persona||'ohne Angabe',PN),byCh=grp(j=>j.channel||'ohne Angabe'),
  byScore=grp(j=>j.l.total>=70?'Score ab 70':j.l.total>=50?'Score 50–69':'Score unter 50');
 // Attribution
 const credit={};const add=(k,m,v)=>{(credit[k]=credit[k]||{first:0,last:0,lin:0})[m]+=v};
 for(const j of demo){const t=j.touches;if(!t.length)continue;add(t[0],'first',1);add(t[t.length-1],'last',1);for(const x of t)add(x,'lin',1/t.length)}
 const attr=Object.entries(credit).sort((a,b)=>b[1].lin-a[1].lin);
 // Gründe
 const rs={};for(const j of outs){const k=`${SN[j.out]}: ${j.reason||'ohne Grund'}`;rs[k]=(rs[k]||0)+1}
 // Hinweise
 const hints=[];
 for(const r of bySig)if(r.n>=5&&base>0){if(r.rate>=base*1.5)hints.push(`<b>${esc(r.label)}</b> führt deutlich öfter zum Gespräch (${pct(r.rate)} statt ${pct(base)}). Vorschlag: Gewicht im Score erhöhen.`);else if(r.rate<=base*.5)hints.push(`<b>${esc(r.label)}</b> führt selten zum Gespräch (${pct(r.rate)}). Vorschlag: Gewicht im Score senken.`)}
 const pn=Object.entries(rs).filter(([k,v])=>k.startsWith('Passt nicht')&&v>=3);for(const [k,v] of pn)hints.push(`${v}× <b>${esc(k)}</b> – Vorschlag: als Ausschlusskriterium in den ICP-Filter aufnehmen.`);
 const small=worked.length<20?'<p class="note">Noch wenige Fälle – Quoten erst ab etwa 20 angesprochenen Unternehmen belastbar.</p>':'';
 h+=`<div class="ins">
  <div><h2>Welche Signale wirken?</h2><p class="mt">Anteil der angesprochenen Unternehmen mit diesem Signal, die ins Gespräch kamen. Strich = Durchschnitt.</p>${bars(bySig,base)}${small}</div>
  <div><h2>Score-Bereiche</h2><p class="mt">Hält der Score, was er verspricht?</p>${bars(byScore,base)}
   <h2 style="margin-top:24px">Personas</h2><p class="mt">Wen ihr angesprochen habt.</p>${bars(byPer,base)}</div>
  <div><h2>Kanäle</h2><p class="mt">Über welchen Kanal der Erstkontakt lief.</p>${bars(byCh,base)}</div>
  <div><h2>Attribution der Demos</h2><p class="mt">Wie sich ${demo.length} Demo${demo.length===1?'':'s'} auf Touchpoints verteilen: erster Kontakt, letzter Kontakt und gleichmäßig verteilt.</p>
   ${attr.length?`<div class="scroll"><table class="tbl"><thead><tr><th>Touchpoint</th><th>Erster</th><th>Letzter</th><th>Linear</th></tr></thead><tbody>${attr.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${v.first}</td><td>${v.last}</td><td>${v.lin.toLocaleString("de-DE",{maximumFractionDigits:2})}</td></tr>`).join('')}</tbody></table></div>`:'<p class="note">Noch keine Demos.</p>'}</div>
  <div><h2>Warum raus?</h2><p class="mt">Gründe für „Passt nicht“ und „Kein Interesse“ – Futter für den ICP-Filter.</p>
   ${Object.keys(rs).length?Object.entries(rs).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="br"><span>${esc(k)}</span><span class="t"><i style="width:${v/outs.length*100}%;background:var(--mut)"></i></span><b>${v}</b></div>`).join(''):'<p class="note">Noch nichts aussortiert.</p>'}</div>
  <div><h2>Was daraus folgt</h2>${hints.length?hints.map(x=>`<div class="hint">${x}</div>`).join(''):'<p class="note">Vorschläge erscheinen, sobald ein Signal bei mindestens 5 Unternehmen deutlich vom Durchschnitt abweicht oder ein Ausschlussgrund mehrfach vorkommt.</p>'}</div>
 </div>`;
 return h;
}

/* ================= Zeichnen ================= */
function paint(){
 if(!data)return;
 chrome();
 const rows=filtered();
 const status=live==='off'?'<span class="note">Status, Kommentare und Aufgaben sind in dieser Ansicht nicht verfügbar.</span>':live==='slow'?'<span class="note">Gemeinsame Daten noch nicht erreichbar – Stand kann veraltet sein.</span>':'';
 let h='';
 if(S.view==='list')h=`<div class="sub"><span>${rows.length} Unternehmen, nach Score sortiert</span><span class="line">${status}<button class="btn o sm" type="button" id="xOpen">Als LinkedIn-Zielgruppe exportieren</button></span></div>`+listView(rows,'Keine Unternehmen für diese Auswahl.',true);
 else if(S.view==='board')h=`<div class="sub"><span>Wo steht welches Unternehmen?</span>${status}</div>`+boardView(rows);
 else if(S.view==='tasks'){const mine=rows.filter(l=>myTask(l.id));
  h=`<div class="sub"><span>${me.id?`${mine.length} offene Aufgabe${mine.length===1?'':'n'} für dich`:'Melde dich an, um deine Aufgaben zu sehen.'}</span>${status}</div>`+listView(mine,'Keine offenen Aufgaben. Aufgaben entstehen, wenn dir jemand ein Unternehmen zuweist.')}
 else h=insightsView()+`<details class="how"><summary>So entsteht die Liste</summary><div class="steps">${$('steps').innerHTML}</div></details>`;
 const f=document.activeElement?.dataset?.qs;
 $('main').innerHTML=h;
 if(f){const e=document.querySelector(`[data-qs="${CSS.escape(f)}"]`);e&&e.focus()}
 if(S.open)drawerUpdate();
 resolve();
}

/* ================= Panel ================= */
function openDrawer(id,preStage){
 S.open=id;pick=null;stageDraft=preStage||null;snap();
 const l=lead(id);oPersona=l.personas[0].key;oKind='email';
 const facts=l.segment==='kanzlei'?[`${l.employees} Mitarbeitende`]:[`${l.employees} Mitarbeitende`,`${l.filings_prev_12m} → ${l.filings_12m} Anmeldungen/Jahr`];
 const hs=l.hubspot,hsT=hs.status==='neu'?'Noch nicht in HubSpot.':hs.status==='bekannt'?'In HubSpot, noch nie angesprochen.':hs.status==='kontaktiert'?`Laut HubSpot vor ${hs.days_ago} Tagen per ${hs.channel} kontaktiert (${hs.role}).`:hs.status;
 $('drawer').innerHTML=`
 <div class="dh"><span class="sc ${scls(l.total)}">${esc(l.total)}</span><div class="dt"><h2>${esc(l.name)}</h2><div class="mt">${esc(l.city)}, ${esc(l.country)} · ${esc(l.industry)}</div></div><label class="dst"><span class="vh">Status</span><select id="sSel">${stageOptions(stageOf(id))}</select></label><button class="x" type="button" id="dx" aria-label="Schließen">×</button></div>
  <div class="frm" id="sStatus">
   <div class="grp" id="sContact" hidden>
    <label>Kanal<select id="sCh">${CHANNELS.map(c=>`<option>${c}</option>`).join('')}</select></label>
    <label>Wen angesprochen<select id="sPer">${l.personas.concat(P.filter(([k])=>!l.personas.some(p=>p.key===k)).map(([key,name])=>({key,name}))).map(p=>`<option value="${p.key}">${esc(p.name)}</option>`).join('')}</select></label>
   </div>
   <div class="grp" id="sReason" hidden><label>Grund<select id="sRe"></select></label></div>
   <textarea id="sNote" placeholder="Notiz (optional)" hidden></textarea>
   <div class="line" id="sSave" hidden><button class="btn" type="button" id="sGo">Status speichern</button><button class="btn o" type="button" id="sCancel">Abbrechen</button><span class="err" id="sErr"></span></div>
  </div>
 <div id="dState"></div>
 <section class="s"><h3>Warum jetzt</h3>${l.change?.added?.length?`<p class="mt" style="margin:0 0 8px">Neu seit letzter Woche: ${esc(l.change.added.join(' · '))}</p>`:''}<ul class="w">${l.why_now.map(x=>`<li>${esc(x)}</li>`).join('')||'<li>Nur ICP-Passung, keine aktuellen Signale</li>'}</ul>
  <div class="facts">${changePill(l)}${facts.map(x=>`<span class="pill">${esc(x)}</span>`).join('')}${l.sources.map(x=>`<span class="pill g">${esc(x)}</span>`).join('')}<span class="pill">Passung ${esc(l.fit)} · Timing ${esc(l.timing)}</span></div></section>
 <section class="s" id="sTask"><h3>Aufgabe</h3>
  <div class="frm" id="fAssign">
   <div class="pick"><input id="who" type="text" autocomplete="off" placeholder="Wem zuweisen? z. B. Rupert" aria-label="Wem zuweisen"><div class="hits" id="hits" hidden></div></div>
   <div id="chosen"></div>
   <textarea id="tText" placeholder="Was soll passieren? z. B. Bitte melde dich bei der Leitung Patente – Einstieg siehe unten."></textarea>
   <div class="line"><button class="btn" type="button" id="tGo">Zuweisen</button><span class="err" id="tErr"></span></div>
  </div>
  <div class="frm" id="fDone">
   <div class="grp"><label>Kanal<select id="dCh">${CHANNELS.map(c=>`<option>${c}</option>`).join('')}</select></label>
    <label>Wen angesprochen<select id="dPer">${l.personas.map(p=>`<option value="${p.key}">${esc(p.name)}</option>`).join('')}</select></label></div>
   <textarea id="dText" placeholder="Pflicht: Was ist passiert? Mit wem gesprochen, nächster Schritt?"></textarea>
   <div class="line"><button class="btn" type="button" id="dGo">Als erledigt melden</button><span class="err" id="dErr"></span></div>
  </div>
  <p class="note" id="tNone" hidden></p>
 </section>
 <section class="s"><h3>Kommentare und Verlauf</h3><ul class="log" id="dLog"></ul>
  <div class="frm" id="fNote"><textarea id="nText" placeholder="Kommentar schreiben …"></textarea><div class="line"><button class="btn o" type="button" id="nGo">Kommentieren</button><span class="err" id="nErr"></span></div></div>
  <div class="line" id="vOpenLine" style="margin-top:14px"><button class="btn red" type="button" id="vOpen">Veto einlegen …</button></div>
  <div class="frm" id="fVeto" hidden style="margin-top:14px"><textarea id="vText" placeholder="Warum soll dieses Unternehmen nicht angesprochen werden? z. B. Ich kenne den CTO persönlich und spreche ihn selbst an."></textarea>
   <div class="line"><button class="btn red" type="button" id="vGo">Veto einlegen</button><span class="err" id="vErr"></span></div></div>
 </section>
 <section class="s"><h3>Ansprache – E-Mail und Telefon</h3>
  <div class="line" style="margin-bottom:10px">
   <div class="seg" id="oPer">${l.personas.map(p=>`<button type="button" data-p="${p.key}">${esc(p.name)}</button>`).join('')}</div>
   <div class="seg" id="oKind"><button type="button" data-k="email">E-Mail</button><button type="button" data-k="phone">Telefon</button></div>
  </div>
  <div class="grp" style="margin-bottom:10px"><label>Ansprechpartner:in (aus Sales Navigator)<input id="oName" type="text" placeholder="z. B. Frau Dr. Berger"></label><label>Rolle<input id="oRole" type="text" placeholder="z. B. Leitung Patente"></label></div>
  <textarea id="oText" aria-label="Gesprächseinstieg"></textarea>
  <div class="line" style="margin-top:10px"><button class="btn o" type="button" id="oCopy">Kopieren</button><button class="btn" type="button" id="oAI" hidden>Mit Claude persönlicher machen</button><a class="btn o" id="oNav" target="_blank" rel="noopener">In Sales Navigator suchen</a><span class="note" id="oMsg"></span></div>
 </section>
 <section class="s"><h3>HubSpot</h3><p style="margin:0 0 12px">${esc(hsT)}</p><div id="hsBox"></div></section>`;
 const d=st(id);$('oName').value=d.contact?.name||'';$('oRole').value=d.contact?.role||'';
 for(const [fid,key] of [['tText','t'],['dText','d'],['vText','v'],['nText','n'],['sNote','s']]){const e=$(fid);e.value=S.drafts[id+key]||'';e.addEventListener('input',()=>{S.drafts[id+key]=e.value;snap()})}
 if(stageDraft)$('sSel').value=stageDraft;
 statusFields();renderOpener();
 $('oAI').hidden=!sample;
 $('shade').hidden=false;$('drawer').hidden=false;
 drawerUpdate();
 if(stageDraft)$('sSel').scrollIntoView({block:'center'});
 ($('sSel')&&stageDraft?$('sSel'):$('dx')).focus();
}
function closeDrawer(){const id=S.open;S.open=null;stageDraft=null;snap();$('drawer').hidden=true;$('shade').hidden=true;$('drawer').innerHTML='';const b=document.querySelector(`[data-id="${CSS.escape(id||'')}"]`);b&&b.focus()}

function statusFields(){
 const v=$('sSel').value,cur=stageOf(S.open),dirty=v!==cur;
 $('sContact').hidden=!(dirty&&NEEDS_CONTACT.has(v));
 const rs=REASONS[v];$('sReason').hidden=!(dirty&&rs);
 if(rs&&$('sRe').dataset.for!==v){$('sRe').innerHTML=rs.map(r=>`<option>${esc(r)}</option>`).join('');$('sRe').dataset.for=v}
 $('sNote').hidden=!dirty;$('sSave').hidden=!dirty;
 const d=st(S.open);if(d.lastChannel&&!$('sContact').hidden&&!$('sCh').dataset.touched)$('sCh').value=d.lastChannel;
 if(d.lastPersona&&!$('sContact').hidden&&!$('sPer').dataset.touched)$('sPer').value=d.lastPersona;
}

function renderOpener(){
 const l=lead(S.open),p=l.personas.find(x=>x.key===oPersona)||l.personas[0],o=p.opener;
 for(const b of $('oPer').children)b.setAttribute('aria-pressed',b.dataset.p===p.key);
 for(const b of $('oKind').children)b.setAttribute('aria-pressed',b.dataset.k===oKind);
 const name=$('oName').value.trim(),anrede=name?`Guten Tag ${name}`:'Guten Tag';
 const txt=oKind==='email'?`Betreff: ${o.subject}\n\n${o.email}`:o.phone.map(([k,v])=>`${k.toUpperCase()}\n${v}`).join('\n\n');
 $('oText').value=txt.replaceAll('{anrede}',anrede);
 $('oNav').href=p.salesnav;$('oMsg').textContent='';
}

function hsUpdate(){
 const id=S.open,l=lead(id),d=st(id),exists=l.hubspot.status!=='neu',pend=notes.filter(n=>n.lead===id&&n.hs==='offen'&&n.kind!=='hs').length;
 const rows=[['Firma',l.name],['Domain',l.domain||'–'],['Ort',`${l.city}, ${l.country}`],['Branche',l.industry],['Lead-Quelle',l.sources.join(', ')],['Lead-Score',l.total],
  ['Website-Interesse',l.intent?.form?`Formular: ${l.intent.form}`:l.intent?.visits?`${l.intent.visits} Besuche`:'–'],['Personas',l.personas.map(p=>p.name).join(', ')],
  ['Ansprechpartner:in',[d.contact?.name,d.contact?.role].filter(Boolean).join(', ')||'–'],['Status',SN[stageOf(id)]+(d.lastChannel?` · ${d.lastChannel}`:'')]];
 const req=d.hubspotSync;
 $('hsBox').innerHTML=`<div class="hsg"><div><p class="mt" style="margin:0 0 6px">${exists?'Diese Felder werden am bestehenden Unternehmen aktualisiert:':'Dieses Unternehmen wird neu angelegt:'}</p>
  <div class="scroll"><table class="tbl kv"><tbody>${rows.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>
  <p class="note">Dazu ${pend} Aktivität${pend===1?'':'en'} aus dem Verlauf (Status, erledigte Aufgaben).</p></div>
  <div class="hsact">${req?`<div class="box y" style="margin:0"><div class="who">Vorgemerkt</div>${esc(req.mode==='create'?'Anlegen':'Aktualisieren')} angefordert von ${esc(nm(req.by))}, ${esc(when(req.at))}. Wird übertragen, sobald die HubSpot-Verbindung steht.</div>`:''}
  ${ok()?`<button class="btn" type="button" id="hsGo">${exists?'HubSpot aktualisieren':'In HubSpot eintragen'}</button>`:''}
  <p class="note">Die HubSpot-Verbindung ist noch nicht eingerichtet. Bis dahin merkt der Knopf das Unternehmen zum Übertragen vor – nichts geht verloren.</p><span class="err" id="hsErr"></span></div></div>`;
}
function drawerUpdate(){
 const id=S.open,d=st(id),w=ok();
 let s='';
 if(d.veto)s+=`<div class="box r"><div class="who">${av(d.veto.by)}Veto von ${esc(nm(d.veto.by))}</div>${esc(d.veto.reason)}<div class="mt">${esc(when(d.veto.at))}</div>${w&&(d.veto.by===me.id||isOwner)?'<div class="acts"><button class="btn o" type="button" id="vLift">Veto aufheben</button></div>':''}</div>`;
 if(d.task&&!d.task.done&&d.assignee)s+=`<div class="box y"><div class="who">${av(d.assignee)}Aufgabe für ${esc(nm(d.assignee))}</div>${esc(d.task.text)}<div class="mt">von ${esc(nm(d.task.by))}, ${esc(when(d.task.at))}</div></div>`;
 const L=lead(id);if(warm(L))s=`<div class="box g"><div class="who">Interesse auf eurer Website</div>${L.intent.form?`Formular ausgefüllt: <b>${esc(L.intent.form)}</b>. `:''}${L.intent.visits?`${esc(L.intent.visits)} Besuche in 30 Tagen${L.intent.pricing?', darunter die Preisseite':''}.`:''}</div>`+s;
 $('dState').innerHTML=s;
 hsUpdate();
 const sel=$('sSel');
 if(document.activeElement!==sel&&!stageDraft&&sel.value!==stageOf(id)&&$('sSave').hidden)sel.value=stageOf(id);
 sel.disabled=!w||!!d.veto;statusFields();
 const open=d.task&&!d.task.done;
 $('fAssign').hidden=!w||!!d.veto||!!open;
 $('fDone').hidden=!w||!open||d.assignee!==me.id;
 $('tNone').hidden=!(w&&open&&d.assignee!==me.id)&&!(w&&d.veto);
 $('tNone').textContent=d.veto?'Solange ein Veto besteht, werden keine Aufgaben vergeben.':open?'Aufgabe läuft – siehe oben.':'';
 $('sTask').hidden=!w;
 const vf=!$('fVeto').hidden;
 $('vOpenLine').hidden=!w||!!d.veto||vf;if(d.veto)$('fVeto').hidden=true;
 $('fNote').hidden=!w;
 $('chosen').innerHTML=pick?`<span class="chosen">${av(pick)}${esc(nm(pick))}<button class="del" type="button" id="unpick">ändern</button></span>`:'';
 $('who').parentElement.hidden=!!pick;
 const log=notes.filter(n=>n.lead===id);
 $('dLog').innerHTML=log.length?log.map(n=>{
  const t={note:'',veto:'hat Veto eingelegt',unveto:'hat das Veto aufgehoben',task:`hat ${nm(n.to)} eine Aufgabe gegeben`,
   hs:`hat ${n.mode==='create'?'das Anlegen':'die Aktualisierung'} in HubSpot angefordert`,
   done:`hat erledigt${n.channel?' · '+n.channel:''}${n.persona?' · '+(PN[n.persona]||''):''}`,
   stage:`Status: ${SN[n.from]||n.from||'–'} → ${SN[n.stage]||n.stage}${n.channel?' · '+n.channel:''}${n.persona?' · '+(PN[n.persona]||''):''}${n.reason?' · '+n.reason:''}`}[n.kind]||'';
  const hsP=n.hs==='offen'?' <span class="pill" title="Wird übertragen, sobald die HubSpot-Verbindung steht">HubSpot ausstehend</span>':'';
  return`<li>${av(n.by,'l')}<div><div class="meta"><b>${esc(nm(n.by))}</b> ${esc(t)} · ${esc(when(n.at))}${hsP}${n.by===me.id&&n.kind==='note'?`<button class="del" type="button" data-del="${esc(n.id)}">löschen</button>`:''}</div>${n.text?`<div class="txt">${esc(n.text)}</div>`:''}</div></li>`}).join(''):'<li class="mt" style="display:block">Noch keine Einträge.</li>';
}

/* ================= Schreiben ================= */
async function saveLead(id,patch){await db.doc('leads/'+id).set({...st(id),...patch,updatedAt:Date.now(),updatedBy:me.id})}
async function addNote(id,o){await db.collection('notes').add({lead:id,by:me.id,at:Date.now(),...o})}
async function run(btn,errEl,fn){
 if(busy)return false;busy=true;btn&&(btn.disabled=true);errEl&&(errEl.textContent='');let good=true;
 try{await fn()}catch(e){good=false;if(e?.code==='invalid_argument'){canWrite=false;errEl&&(errEl.textContent='Du hast hier nur Leserechte.')}else errEl&&(errEl.textContent='Speichern hat nicht geklappt. Bitte noch einmal versuchen.')}
 busy=false;btn&&(btn.disabled=false);paint();return good;
}
function clearDraft(k,el){delete S.drafts[S.open+k];$(el)&&($(el).value='');snap()}
async function setStage(id,to,extra={}){
 const from=stageOf(id),patch={stage:to};
 if(extra.channel)patch.lastChannel=extra.channel;if(extra.persona)patch.lastPersona=extra.persona;
 patch.reason=extra.reason||null;
 await saveLead(id,patch);
 await addNote(id,{kind:'stage',from,stage:to,...extra,hs:'offen'});
}

/* ================= Claude ================= */
async function personalize(btn){
 const l=lead(S.open),p=l.personas.find(x=>x.key===oPersona)||l.personas[0];
 const team=notes.filter(n=>n.lead===S.open&&(n.kind==='note'||n.kind==='done')&&n.text).map(n=>'- '+n.text).join('\n')||'keine';
 const kind=oKind==='email'?'eine E-Mail (Betreffzeile, dann höchstens 110 Wörter Text, Sie-Form, Grußformel ohne Namen)':'einen Telefonleitfaden mit den Abschnitten EINSTIEG, FRAGE, NUTZEN, TERMIN, EINWAND (je 1–2 Sätze, gesprochene Sprache, Sie-Form)';
 const prompt=`Du schreibst für PATOffice (Patent-Monitoring-Software aus München) ${kind} an eine Person bei ${l.name} (${l.industry}, ${l.city}).
Persona: ${p.name}. Ansprechpartner:in: ${$('oName').value.trim()||'unbekannt'}${$('oRole').value.trim()?', '+$('oRole').value.trim():''}.
Anlässe (nur diese Fakten verwenden, nichts erfinden):
${l.why_now.map(x=>'- '+x).join('\n')}
Interne Notizen des Teams (nur als Hintergrund, nicht zitieren, keine internen Infos verraten):
${team}
Vorlage, die du persönlicher, konkreter und natürlicher machen sollst:
"""${$('oText').value}"""
Regeln: Deutsch, kein Marketing-Sprech, keine Superlative, keine erfundenen Zahlen oder Kunden, ein konkreter Anlass zuerst, eine klare Frage am Ende. Gib nur den fertigen Text aus, ohne Vorbemerkung.`;
 const old=$('oText').value;$('oMsg').textContent='Claude schreibt …';btn.disabled=true;
 try{const r=await sample(prompt,{modelTier:'default',onText:({text})=>{$('oText').value=text}});$('oText').value=r.text.trim();$('oMsg').textContent='Entwurf von Claude – bitte vor dem Senden prüfen.'}
 catch(e){$('oText').value=old;$('oMsg').textContent=e?.code==='rate_limited'?'Gerade zu viele Anfragen – bitte gleich noch einmal.':e?.code==='not_granted'?'Claude ist für diese Seite nicht freigegeben.':'Das hat nicht geklappt.'}
 btn.disabled=false;
}

/* ================= Ereignisse ================= */
document.addEventListener('click',e=>{
 const t=e.target;
 if($('hits')&&!t.closest('.pick'))$('hits').hidden=true;
 const tab=t.closest('.tab');if(tab){S.view=tab.dataset.v;snap();paint();return}
 const sg=t.closest('#seg button');if(sg){S.scope=sg.dataset.s;snap();paint();return}
 const r=t.closest('.row,.card');if(r){openDrawer(r.dataset.id);return}
 if(t.id==='dx'||t.id==='shade'){closeDrawer();return}
 if(t.id==='xOpen'){openExport();return}
 if(t.id==='xClose'){$('xd').close();return}
 if(t.id==='xEx'){renderExport();return}
 if(t.id==='xCopy'){navigator.clipboard?.writeText(csvText()).then(()=>$('xMsg').textContent='CSV kopiert – in eine leere Datei einfügen und als .csv speichern.',()=>$('xMsg').textContent='Kopieren nicht möglich.');return}
 if(t.id==='xSave'){saveCsv(t);return}
 const pb=t.closest('#oPer button');if(pb){oPersona=pb.dataset.p;renderOpener();return}
 const kb=t.closest('#oKind button');if(kb){oKind=kb.dataset.k;renderOpener();return}
 if(t.id==='oCopy'){navigator.clipboard?.writeText($('oText').value).then(()=>$('oMsg').textContent='Kopiert.',()=>{$('oText').select();$('oMsg').textContent='Text markiert – mit Strg+C kopieren.'});return}
 if(t.id==='oAI'){personalize(t);return}
 const hit=t.closest('.hit');if(hit){pick=hit.dataset.uid;$('hits').hidden=true;$('who').value='';resolve();drawerUpdate();$('tText').focus();return}
 if(t.id==='unpick'){pick=null;drawerUpdate();$('who').focus();return}
 if(t.id==='vOpen'){$('fVeto').hidden=false;$('vOpenLine').hidden=true;$('vText').focus();return}
 if(t.id==='sCancel'){stageDraft=null;$('sSel').value=stageOf(S.open);statusFields();return}
 const id=S.open;
 if(t.id==='sGo'){const to=$('sSel').value,x={};
  if(NEEDS_CONTACT.has(to)){x.channel=$('sCh').value;x.persona=$('sPer').value}
  if(REASONS[to])x.reason=$('sRe').value;
  const txt=$('sNote').value.trim();if(txt)x.text=txt;
  run(t,$('sErr'),async()=>{await setStage(id,to,x);stageDraft=null;clearDraft('s','sNote')});return}
 if(t.id==='tGo'){const txt=$('tText').value.trim();if(!pick){$('tErr').textContent='Bitte zuerst eine Person wählen.';return}if(!txt){$('tErr').textContent='Bitte kurz beschreiben, was passieren soll.';return}
  const to=pick;run(t,$('tErr'),async()=>{const from=stageOf(id);await saveLead(id,{assignee:to,task:{text:txt,by:me.id,at:Date.now(),done:false},stage:from==='vorgeschlagen'?'zugewiesen':from});await addNote(id,{kind:'task',to,text:txt});pick=null;clearDraft('t','tText')});return}
 if(t.id==='dGo'){const txt=$('dText').value.trim(),c=$('dCh').value,pe=$('dPer').value;if(!txt){$('dErr').textContent='Bitte eine Notiz hinterlegen – das ist Pflicht.';return}
  run(t,$('dErr'),async()=>{const d=st(id),from=stageOf(id);await saveLead(id,{task:{...d.task,done:true,doneAt:Date.now()},stage:RANK[from]!==undefined&&RANK[from]<RANK.kontaktiert?'kontaktiert':from,lastChannel:c,lastPersona:pe});await addNote(id,{kind:'done',channel:c,persona:pe,text:txt,hs:'offen'});clearDraft('d','dText')});return}
 if(t.id==='vGo'){const txt=$('vText').value.trim();if(!txt){$('vErr').textContent='Bitte kurz begründen.';return}
  run(t,$('vErr'),async()=>{await saveLead(id,{veto:{by:me.id,at:Date.now(),reason:txt}});await addNote(id,{kind:'veto',text:txt});clearDraft('v','vText');$('fVeto').hidden=true});return}
 if(t.id==='hsGo'){const mode=lead(id).hubspot.status==='neu'?'create':'update';run(t,$('hsErr'),async()=>{await saveLead(id,{hubspotSync:{mode,by:me.id,at:Date.now(),done:false}});await addNote(id,{kind:'hs',mode,hs:'offen'})});return}
 if(t.id==='vLift'){run(t,null,async()=>{await saveLead(id,{veto:null});await addNote(id,{kind:'unveto'})});return}
 if(t.id==='nGo'){const txt=$('nText').value.trim();if(!txt)return;run(t,$('nErr'),async()=>{await addNote(id,{kind:'note',text:txt});clearDraft('n','nText')});return}
 const del=t.dataset?.del;if(del){run(null,null,()=>db.doc('notes/'+del).delete());return}
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='fp'){S.persona=t.value;snap();paint();return}
 if(t.dataset?.qs){const id=t.dataset.qs,to=t.value;
  if(NEEDS_CONTACT.has(to)||REASONS[to]){t.value=stageOf(id);openDrawer(id,to);return}
  run(t,null,()=>setStage(id,to));return}
 if(t.id==='sSel'){stageDraft=t.value!==stageOf(S.open)?t.value:null;statusFields();return}
 if(t.id==='sCh'||t.id==='sPer')t.dataset.touched='1';
 if(t.id==='oName'||t.id==='oRole'){renderOpener();const id=S.open,c={name:$('oName').value.trim(),role:$('oRole').value.trim()},cur=st(id).contact||{};
  if(ok()&&(c.name!==(cur.name||'')||c.role!==(cur.role||'')))run(null,null,()=>saveLead(id,{contact:c}))}
});
document.addEventListener('input',e=>{
 if(e.target.id==='q'){S.q=e.target.value;snap();paint()}
 if(e.target.id==='who')search(e.target.value);
});
document.addEventListener('focusin',e=>{if(e.target.id==='who')search(e.target.value);else if($('hits')&&!e.target.closest('.pick'))$('hits').hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.open){if($('hits')&&!$('hits').hidden){$('hits').hidden=true;return}closeDrawer()}});
async function search(q){
 if(!user)return;const hs=await user.search(q);const box=$('hits');if(!box)return;
 box.innerHTML=hs.map(h=>`<button class="hit" type="button" data-uid="${esc(h.id)}"><img class="av" alt="" src="${esc(h.avatarUrl)}"><span>${esc(h.name)}${h.isMe?' (du)':''}</span></button>`).join('');
 for(const h of hs)prof[h.id]={name:h.name,avatarUrl:h.avatarUrl};
 box.hidden=!hs.length;
}

/* ================= Start ================= */
async function connect(){
 user=await claude.use('user');
 if(user){const m=await user.me();me={id:m.id};prof[m.id]={name:m.name,avatarUrl:m.avatarUrl};isOwner=m.isOwner;const c=await user.can('data.write');if(c===false)canWrite=false}
 claude.use('sample').then(s=>{sample=s;const b=$('oAI');if(b)b.hidden=!s});
 claude.use('downloads').then(d=>{dl=d}).catch(()=>{});
 db=await claude.use('db');
 if(!db){live='off';paint();return}
 let got=0;const timer=setTimeout(()=>{if(got<2){live='slow';paint()}},10000);
 const done=m=>{if(!m.fromCache){got++;if(got>=2){clearTimeout(timer);live='ok'}}};
 const fail=()=>{clearTimeout(timer);live='off';paint()};
 db.collection('leads').onSnapshot(s=>{docs=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));done(s.metadata);paint()},fail);
 db.collection('notes').orderBy('at').onSnapshot(s=>{notes=s.docs.map(d=>({id:d.id,...d.data()}));done(s.metadata);paint()},fail);
}
function start(saved){
 S={...S,...(saved||{})};S.drafts=S.drafts||{};S.scope=S.scope||'';S.persona=S.persona||'';
 $('q').value=S.q||'';
 fetch('leads.json').then(r=>r.json()).then(d=>{data=d;head();paint();if(S.open&&lead(S.open))openDrawer(S.open);else S.open=null}).catch(()=>{$('main').innerHTML='<p class="empty">Die Daten konnten nicht geladen werden.</p>'});
 if(window.claude?.use)connect();else live='off';
}
hot?.ready?hot.ready(start):start(hot?.data??{});

addEventListener('claude:export',e=>e.detail.setRows('#main',filtered().map(l=>{const d=st(l.id);return{Score:l.total,Neu:l.change?.new?'ja':l.change?.delta?`+${l.change.delta}`:'',Unternehmen:l.name,Ort:`${l.city}, ${l.country}`,Status:SN[stageOf(l.id)],Kanal:d.lastChannel||'',Grund:d.reason||'',Veto:d.veto?`${nm(d.veto.by)}: ${d.veto.reason}`:'',Aufgabe:d.task&&!d.task.done?`${nm(d.assignee)}: ${d.task.text}`:'','Warum jetzt':l.why_now.join('; '),Personas:l.personas.map(p=>p.name).join(', '),Kommentare:notes.filter(n=>n.lead===l.id&&n.kind==='note').map(n=>`${nm(n.by)}: ${n.text}`).join(' | ')}})));
}
