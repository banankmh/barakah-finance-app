'use strict';
/* Barakah v2 — dependency-free Supabase browser client. Publishable key only. */
const URL_BASE='https://bownwgtbpkvkhhrkgupx.supabase.co';
const PUBLIC_KEY='sb_publishable_Faex3V4caPPfMqDfGMEMKQ_Z8ayjNE0';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const state={session:null,workspaces:[],workspace:null,page:'dashboard',period:'month',date:new Date().toLocaleDateString('en-CA'),currency:'ILS',tables:{},pending:false,authMode:'login'};
const tables=['import_review_notes','accounts','transactions','purchases','projects','parties','obligations','obligation_settlements'];
let refreshing=false;
const titleMap={reviewNotes:'مراجعة المعاملات',dashboard:'لوحة التحكم',transactions:'الفلوس اللي دخلت وطلعت',purchases:'مشترياتنا',projects:'الشغل والطلبات',parties:'العملاء والموردون',accounts:'الحسابات',obligations:'الفلوس إلنا وعلينا',reports:'التقارير',settings:'الإعدادات'};
const kinds={income:'دخل',expense:'مصروف',transfer_in:'تحويل دخل',transfer_out:'تحويل طلع',advance_in:'سلفة أخذناها',advance_out:'سلفة أعطيناها',refund_in:'فلوس رجعت إلنا',refund_out:'فلوس رجعناها'};
const incomes=new Set(['income','transfer_in','advance_in','refund_in']);
const outflows=new Set(['expense','transfer_out','advance_out','refund_out']);
const iso=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const money=(v,c=state.currency)=>new Intl.NumberFormat('ar',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(v||0))+' '+({ILS:'₪',USD:'$',JOD:'د.أ'}[c]||c);
const txt=(x)=>String(x??'');
const escapeHTML=(s)=>txt(s).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const short=id=>id?String(id).slice(0,8).toUpperCase():'—';
const nameOf=(list,id)=>list.find(x=>x.id===id)?.name||'—';
let timer;function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),5000)}
function errMessage(e){return e?.message||String(e)}
function saveSession(){if(state.session)localStorage.setItem('barakah-auth',JSON.stringify(state.session));else localStorage.removeItem('barakah-auth')}
async function http(path,{method='GET',body,auth=true,headers={}}={}){
 if(!navigator.onLine)throw Error('لا يوجد اتصال بالإنترنت. الحفظ مؤجل حتى يعود الاتصال.');
 const token=auth&&state.session?.access_token;
 const h={apikey:PUBLIC_KEY,...headers};if(token)h.Authorization='Bearer '+token;
 if(body!==undefined)h['Content-Type']='application/json';
 const res=await fetch(URL_BASE+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)});
 const raw=await res.text();let data=null;try{data=raw?JSON.parse(raw):null}catch{data=raw}
 if(!res.ok){const e=new Error(data?.msg||data?.message||data?.error_description||data?.error||('HTTP '+res.status));e.status=res.status;throw e}return data;
}
async function refreshAuth(){if(!state.session?.refresh_token)return false;try{const s=await http('/auth/v1/token?grant_type=refresh_token',{method:'POST',auth:false,body:{refresh_token:state.session.refresh_token}});state.session=s;saveSession();return true}catch{state.session=null;saveSession();return false}}
async function api(path,opts={}){try{return await http(path,opts)}catch(e){if(e.status===401&&await refreshAuth())return http(path,opts);throw e}}
async function fetchRows(table,filter={}){const all=[];for(let offset=0;offset<10000;offset+=500){const q=new URLSearchParams({select:'*',order:'created_at.desc',limit:'500',offset:String(offset)});for(const [k,v] of Object.entries(filter))q.set(k,'eq.'+v);const res=await api('/rest/v1/'+table+'?'+q);all.push(...res);if(res.length<500)return all}toast('تنبيه: تجاوز السجل عشرة آلاف صف؛ يلزم تقسيم التحميل.');return all}
async function insert(table,row){const d=await api('/rest/v1/'+table,{method:'POST',headers:{Prefer:'return=representation'},body:row});return d[0]}
function requireWorkspace(){if(!state.workspace)throw Error('اختاري مساحة العمل أولًا')}
const workspace=()=>state.workspace?.id;
function isEditable(){const w=state.workspace;if(!w)return false;return w.created_by===state.session?.user?.id||w.role==='editor'||w.role==='owner'}
async function loadWorkspaces(){
 const owned=await fetchRows('workspaces');const members=await fetchRows('workspace_members',{user_id:state.session.user.id});
 // RLS controls visible workspaces; enrich roles without relying on user-editable metadata.
 state.workspaces=owned.map(w=>({...w,role:members.find(m=>m.workspace_id===w.id)?.role||(w.created_by===state.session.user.id?'owner':'viewer')}));
 const old=sessionStorage.getItem('barakah-workspace');state.workspace=state.workspaces.find(w=>w.id===old)||state.workspaces[0]||null;
 renderWorkspaceOptions();
 if(state.workspace)await loadData();else{state.tables={};render()}
}
function renderWorkspaceOptions(){const select=$('#workspaceSelect');select.replaceChildren();for(const w of state.workspaces){const o=document.createElement('option');o.value=w.id;o.textContent=(w.kind==='home'?'🏠 ':'💼 ')+w.name;select.append(o)}if(state.workspace)select.value=state.workspace.id;else{const o=document.createElement('option');o.textContent='أنشئي مساحة أولًا';select.append(o)}}
async function loadData(){if(!workspace()||refreshing)return;refreshing=true;try{const ws=workspace();const results=await Promise.all(tables.map(t=>fetchRows(t,{workspace_id:ws})));if(ws!==workspace())return;tables.forEach((t,i)=>state.tables[t]=results[i]);render()}finally{refreshing=false}}
function list(t){return state.tables[t]||[]}
const byId=(arr,id)=>arr.find(v=>v.id===id);
const currencyRows=(arr)=>arr.filter(x=>x.currency===state.currency);
function range(period=state.period,date=state.date){const d=date||iso();if(period==='day')return [d,d];if(period==='year')return [d.slice(0,4)+'-01-01',d.slice(0,4)+'-12-31'];const y=d.slice(0,4),m=d.slice(5,7);return [y+'-'+m+'-01',y+'-'+m+'-'+String(new Date(Number(y),Number(m),0).getDate()).padStart(2,'0')]}
function filteredTransactions(p=state.period){const [start,end]=range(p);return currencyRows(list('transactions')).filter(t=>t.occurred_on>=start&&t.occurred_on<=end).sort((a,b)=>b.occurred_on.localeCompare(a.occurred_on)||b.recorded_at.localeCompare(a.recorded_at))}
const sum=(arr,fn=x=>x.amount)=>arr.reduce((a,t)=>a+Number(fn(t)||0),0);
function metrics(rows){return {in:sum(rows.filter(t=>incomes.has(t.kind))),out:sum(rows.filter(t=>outflows.has(t.kind))),income:sum(rows.filter(t=>t.kind==='income')),expense:sum(rows.filter(t=>t.kind==='expense'))}}
function stat(label,value,hint,highlight=false){return `<div class="stat ${highlight?'highlight':''}"><span class="tag">${label}</span><strong>${money(value)}</strong><small>${hint}</small></div>`}
function periodControls(extra=''){return `<div class="toolbar"><label>نوع التقرير<select id="period"><option value="day" ${state.period==='day'?'selected':''}>يومي</option><option value="month" ${state.period==='month'?'selected':''}>شهري</option><option value="year" ${state.period==='year'?'selected':''}>سنوي</option></select></label><label>التاريخ رقم العمليةي<input id="reportDate" type="date" value="${state.date}"></label><label>العملة<select id="currency">${['ILS','USD','JOD'].map(c=>`<option ${state.currency===c?'selected':''}>${c}</option>`).join('')}</select></label>${extra}</div>`}
function accountWarning(){return `<div class="notice warn">الأرقام تعرض حركة النقدية فقط؛ التحويلات بين حساباتك قد تزيد إجمالي الداخل والخارج لكنها لا تمثل دخلًا أو مصروفًا تشغيليًا. المستحقات والربح منفصلان. كل عملة تُعرض وحدها.</div>`}
function rowTransactions(arr){if(!arr.length)return `<tr><td colspan="8" class="empty">لا توجد عمليات مسجلة خلال هذه الفترة</td></tr>`;return arr.map(t=>`<tr><td>${escapeHTML(t.occurred_on)}</td><td><span class="pill ${incomes.has(t.kind)?'':'grey'}">${kinds[t.kind]||t.kind}</span></td><td>${escapeHTML(t.description)}</td><td>${escapeHTML(t.category||'—')}</td><td>${escapeHTML(nameOf(list('accounts'),t.account_id))}</td><td>${escapeHTML(nameOf(list('projects'),t.project_id))}</td><td class="amt ${incomes.has(t.kind)?'pos':'neg'}">${incomes.has(t.kind)?'+':'−'}${money(t.amount,t.currency)}</td><td>${escapeHTML(t.receipt_ref||short(t.id))}</td></tr>`).join('')}
function tableTransactions(arr){return `<div class="table-scroll"><table><thead><tr><th>التاريخ</th><th>الحركة</th><th>التفاصيل</th><th>النوع</th><th>الحساب</th><th>المشروع</th><th>القيمة</th><th>رقم العملية</th></tr></thead><tbody>${rowTransactions(arr)}</tbody></table></div>`}
function monthBars(){const yr=state.date.slice(0,4),vals=Array.from({length:12},(_,i)=>{const mon=yr+'-'+String(i+1).padStart(2,'0');const r=currencyRows(list('transactions')).filter(t=>t.occurred_on.startsWith(mon));return {...metrics(r),name:mon,num:i+1}});const peak=Math.max(1,...vals.flatMap(x=>[x.in,x.out]));return `<div class="bars">${vals.map(x=>`<div class="barset" title="${x.name}: وارد ${money(x.in)}، صادر ${money(x.out)}"><div class="barpair"><span class="bar" style="height:${x.in/peak*100}%"></span><span class="bar out" style="height:${x.out/peak*100}%"></span></div><small>${x.num}</small></div>`).join('')}</div><div class="legend">■ الأخضر: إجمالي الداخل &nbsp; ■ البرتقالي: إجمالي الخارج (بما يشمل التحويلات والسلف)</div>`}
function obligationOpen(o){return Number(o.original_amount)-sum(list('obligation_settlements').filter(s=>s.obligation_id===o.id))}
function dashboard(){const rows=filteredTransactions(),m=metrics(rows);const debts=currencyRows(list('obligations'));const receivables=sum(debts.filter(o=>o.direction==='receivable'),obligationOpen),payables=sum(debts.filter(o=>o.direction==='payable'),obligationOpen);return `${periodControls()}${accountWarning()}<div class="stats">${stat('كل الفلوس اللي دخلت',m.in,'يشمل السلف والتحويلات الواردة')}${stat('كل الفلوس اللي طلعت',m.out,'يشمل السلف والتحويلات الصادرة')}${stat('الفرق بين الداخل والخارج',m.in-m.out,'لا يساوي الربح',true)}${stat('الدخل من الشغل',m.income,'دون التحويلات والسلف')}</div><div class="stats">${stat('مصاريف الشغل',m.expense,'دون التحويلات والسلف')}${stat('فلوس إلنا عند الناس',receivables,'فلوس ما استلمناها بعد')}${stat('فلوس علينا للناس',payables,'فلوس لسه علينا ندفعها')}${stat('الفرق بين اللي إلنا واللي علينا',receivables-payables,'ليس رصيدًا نقديًا')}</div><div class="twocol"><section class="panel"><div class="section-header"><h2>حركة الأشهر خلال ${state.date.slice(0,4)}</h2></div>${monthBars()}</section><section class="panel"><div class="section-header"><h2>أحدث الحركات</h2><button class="mini-btn" data-pagegoto="transactions">عرض السجل</button></div>${tableTransactions(rows.slice(0,5))}</section></div>`}
function genericTable(title,headers,rows,actionLabel,action){return `<div class="section-header"><h2>${title}</h2>${actionLabel?`<button class="btn primary" data-action="${action}">+ ${actionLabel}</button>`:''}</div><div class="panel table-scroll"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.join(''):`<tr><td colspan="${headers.length}" class="empty">لا توجد بيانات بعد. ابدئي بإضافة أول سجل.</td></tr>`}</tbody></table></div>`}
function listPage(){if(!state.workspace)return '<div class="panel empty">أنشئي مساحة عمل للبدء.</div>';switch(state.page){case 'reviewNotes':return window.BarakahReview.page();case 'dashboard':return dashboard();case 'reports':return reports();case 'transactions':return `${periodControls('<button class="btn quiet" data-action="csv">تصدير CSV</button>')}<div class="notice">سجل مالي تفصيلي. يتم تسجيل كل حركة على حدة وربطها بالحساب والمشروع عند الحاجة.</div>${genericTable('سجل الحركات',['التاريخ','النوع','التفاصيل','النوع','الحساب','المشروع','القيمة','رقم العملية'],filteredTransactions().map(rowTransactionsSingle),'إضافة حركة','transaction')}`;case 'accounts':return genericTable('الصندوق والبنوك',['الاسم','النوع','العملة','رصيد البداية','الرصيد الآن'],list('accounts').map(a=>`<tr><td>${escapeHTML(a.name)}</td><td>${escapeHTML(a.kind)}</td><td>${a.currency}</td><td>${money(a.opening_balance,a.currency)}</td><td class="amt">${money(Number(a.opening_balance)+sum(list('transactions').filter(t=>t.account_id===a.id),t=>incomes.has(t.kind)?t.amount:-t.amount),a.currency)}</td></tr>`),'إضافة حساب','account');case 'parties':return genericTable('الأشخاص والمؤسسات',['الاسم','النوع','الهاتف','ملاحظات'],list('parties').map(p=>`<tr><td>${escapeHTML(p.name)}</td><td>${escapeHTML(({institution:'مؤسسة',supplier:'مورد',person:'شخص',customer:'عميل',other:'أخرى'})[p.party_type])}</td><td>${escapeHTML(p.phone||'—')}</td><td>${escapeHTML(p.notes||'—')}</td></tr>`),'جهة جديدة','party');case 'projects':return genericTable('المشاريع وطلبات التوريد',['اسم المشروع','الجهة','الحالة','طريقة حساب الربح','العملة'],list('projects').map(p=>`<tr><td>${escapeHTML(p.name)}</td><td>${escapeHTML(nameOf(list('parties'),p.party_id))}</td><td>${escapeHTML(p.status)}</td><td>${escapeHTML(p.profit_method)}</td><td>${p.currency}</td></tr>`),'مشروع جديد','project');case 'purchases':return genericTable('المشتريات التفصيلية',['التاريخ','الصنف','العدد أو الكمية','سعر الوحدة','الإجمالي','المورد','المشروع','الفاتورة'],list('purchases').map(p=>`<tr><td>${p.purchased_on}</td><td>${escapeHTML(p.item_name)}</td><td>${p.quantity} ${escapeHTML(p.unit)}</td><td>${money(p.unit_price,p.currency)}</td><td class="amt">${money(Number(p.unit_price)*Number(p.quantity),p.currency)}</td><td>${escapeHTML(nameOf(list('parties'),p.supplier_id))}</td><td>${escapeHTML(nameOf(list('projects'),p.project_id))}</td><td>${escapeHTML(p.receipt_ref||'—')}</td></tr>`),'شراء جديد','purchase');case 'obligations':return genericTable('الفلوس إلنا وعلينا',['الجهة','الاتجاه','القيمة كاملًا','اللي اندفع','اللي ضايل','موعد الدفع'],list('obligations').map(o=>`<tr><td>${escapeHTML(nameOf(list('parties'),o.party_id))}</td><td>${o.direction==='receivable'?'لنا عندهم':'علينا لهم'}</td><td>${money(o.original_amount,o.currency)}</td><td>${money(Number(o.original_amount)-obligationOpen(o),o.currency)}</td><td class="amt">${money(obligationOpen(o),o.currency)}</td><td>${o.due_on||'—'}</td></tr>`),'دين جديد','obligation');case 'settings':return settings();default:return '<div class="panel">الصفحة غير متاحة</div>'}}
function rowTransactionsSingle(t){return rowTransactions([t])}
function reports(){const rows=filteredTransactions(),m=metrics(rows);const byCat={};for(const t of rows.filter(t=>t.kind==='expense'))byCat[t.category||'غير مصنف']=(byCat[t.category||'غير مصنف']||0)+Number(t.amount);return `${periodControls('<button class="btn quiet" data-action="csv">تصدير الحركات CSV</button><button class="btn quiet" data-action="print">طباعة التقرير</button>')}<div class="stats">${stat('دخلنا من الشغل',m.income,'فلوس سجلناها كدخل')}${stat('مصاريف الشغل',m.expense,'فلوس سجلناها كمصاريف')}${stat('الفرق بين الدخل والمصاريف',m.income-m.expense,'ليس صافي الربح المحاسبي',true)}${stat('جميع الحركات',rows.length,'عدد السجلات')}</div><div class="twocol"><div class="panel"><h2>على شو صرفنا؟</h2>${Object.entries(byCat).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="section-header"><span>${escapeHTML(k)}</span><strong>${money(v)}</strong></div>`).join('')||'<div class="empty">لا مصروفات</div>'}</div><div class="panel"><h2>مقارنة الأشهر</h2>${monthBars()}</div></div><section class="panel" style="margin-top:20px"><h2>كشف العمليات للفترة</h2>${tableTransactions(rows)}</section>`}
function settings(){const me=state.session.user;return `<div class="twocol"><div class="panel"><h2>معلومات المساحة</h2><p>الاسم: <b>${escapeHTML(state.workspace.name)}</b></p><p>النوع: <b>${state.workspace.kind==='home'?'منزل':'شغل'}</b></p><p>معرف المساحة: <code>${state.workspace.id}</code></p><p>صلاحيتك: <b>${state.workspace.role}</b></p><div class="notice warn">لا ترسلي كلمة المرور أو مفتاح إدارة Supabase لأي شخص. مشاركة المساحة تكون لمستخدمين موثوقين فقط.</div></div><div class="panel"><h2>مشاركة بين جهازين</h2><p>معرّف مستخدمك (UID):</p><p style="overflow-wrap:anywhere"><code>${escapeHTML(me.id)}</code></p><button class="mini-btn" data-action="copyuid">نسخ المعرّف</button><p class="muted">لإضافة زوجك: يسجل أولًا بحسابه، ثم يرسل لك معرّف المستخدم الخاص به من هذه الصفحة. بصفتك مالكة المساحة تضيفينه من هنا.</p>${state.workspace.created_by===me.id?'<button class="btn primary" data-action="member">إضافة عضو بالمعرّف</button>':''}</div></div>`}
function render(){const active=state.workspace;$('#pageTitle').textContent=titleMap[state.page];$('#spaceLabel').textContent=active?(active.kind==='home'?'مالية المنزل':'مالية الشغل')+' • '+active.name:'مرحبًا بك';$$('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===state.page));$('#quickAdd').disabled=!active||!isEditable();$('#content').innerHTML=active?listPage():`<div class="panel empty"><h2>ابدئي بإنشاء مساحة عمل</h2><p>مساحة للمنزل أو الشغل، ولكل مساحة بيانات مستقلة.</p><button class="btn primary" data-action="workspace">+ إنشاء مساحة</button></div>`;bindContent()}
function bindContent(){if(state.page==='reviewNotes')window.BarakahReview.bind();const p=$('#period'),d=$('#reportDate'),c=$('#currency');if(p)p.onchange=()=>{state.period=p.value;render()};if(d)d.onchange=()=>{state.date=d.value||iso();render()};if(c)c.onchange=()=>{state.currency=c.value;render()};$$('[data-action]').forEach(el=>el.onclick=()=>{const a=el.dataset.action;if(a==='csv')exportCSV();else if(a==='print')window.print();else if(a==='copyuid')navigator.clipboard.writeText(state.session.user.id).then(()=>toast('تم نسخ المعرّف'));else openEditor(a)});$$('[data-pagegoto]').forEach(el=>el.onclick=()=>goPage(el.dataset.pagegoto))}
function goPage(page){state.page=page;render()}
const options=(items,empty='بدون ربط')=>[{value:'',label:empty},...items.map(x=>({value:x.id,label:x.name}))];
function field(name,label,type='text',optionsList=null,extra={}){return {name,label,type,optionsList,...extra}}
function editorSchema(action){const ws=workspace(),accounts=list('accounts'),parties=list('parties'),projects=list('projects');switch(action){
 case 'workspace':return {title:'مساحة جديدة',fields:[field('name','اسم المساحة'),field('kind','نوع المساحة','select',[{value:'work',label:'الشغل'},{value:'home',label:'المنزل'}])],save:async v=>insert('workspaces',{name:v.name,kind:v.kind,created_by:state.session.user.id})};
 case 'account':return {title:'حساب جديد',fields:[field('name','اسم الحساب (مثل: نقدي شيكل)'),field('kind','نوع الحساب','select',[{value:'cash',label:'نقدي'},{value:'bank',label:'بنك'},{value:'wallet',label:'محفظة'}]),field('currency','العملة','select',currencies()),field('opening_balance','رصيد البداية','number',null,{default:'0',step:'0.01'})],save:async v=>insert('accounts',{workspace_id:ws,name:v.name,kind:v.kind,currency:v.currency,opening_balance:Number(v.opening_balance)})};
 case 'party':return {title:'إضافة جهة أو مورد',fields:[field('name','اسم الجهة'),field('party_type','النوع','select',[{value:'institution',label:'مؤسسة'},{value:'supplier',label:'مورد'},{value:'person',label:'شخص'},{value:'customer',label:'عميل'},{value:'other',label:'أخرى'}]),field('phone','الهاتف','tel',null,{required:false}),field('notes','ملاحظات','textarea',null,{required:false})],save:async v=>insert('parties',{workspace_id:ws,...v})};
 case 'project':return {title:'مشروع أو طلب توريد',fields:[field('name','اسم المشروع / الطلب'),field('party_id','الجهة','select',options(parties),{required:false}),field('status','الحالة','select',[{value:'open',label:'مفتوح'},{value:'on_hold',label:'معلق'},{value:'completed',label:'مكتمل'},{value:'cancelled',label:'ملغى'}]),field('profit_method','طريقة حساب الربح','select',[{value:'margin',label:'فرق سعر'},{value:'fixed',label:'أجر ثابت'},{value:'mixed',label:'مختلط'}]),field('fixed_fee','المبلغ المتفق عليه','number',null,{default:'0',step:'0.01'}),field('currency','العملة','select',currencies()),field('notes','ملاحظات','textarea',null,{required:false})],save:async v=>insert('projects',{workspace_id:ws,...v,party_id:v.party_id||null,fixed_fee:Number(v.fixed_fee)})};
 case 'transaction':return {title:'تسجيل حركة مالية',fields:[field('occurred_on','التاريخ','date',null,{default:iso()}),field('kind','نوع الحركة','select',Object.entries(kinds).map(([value,label])=>({value,label}))),field('account_id','الحساب المالي','select',options(accounts,'اختاري الحساب').slice(1)),field('amount','القيمة','number',null,{step:'0.01'}),field('description','التفاصيل'),field('category','النوع','text',null,{required:false}),field('project_id','المشروع','select',options(projects),{required:false}),field('party_id','الجهة','select',options(parties),{required:false}),field('funding_owner_type','الفلوس لمين؟','select',[{value:'personal',label:'مال شخصي'},{value:'institution',label:'مال مؤسسة'}]),field('funding_party_id','المؤسسة صاحبة الفلوس','select',options(parties),{required:false}),field('receipt_ref','رقم الفاتورة / رقم العملية','text',null,{required:false})],save:async v=>{const a=byId(accounts,v.account_id);if(!a)throw Error('اختاري حسابًا');if(v.funding_owner_type==='institution'&&!v.funding_party_id)throw Error('اختاري المؤسسة المالكة للتمويل');return insert('transactions',{workspace_id:ws,created_by:state.session.user.id,occurred_on:v.occurred_on,kind:v.kind,account_id:v.account_id,amount:Number(v.amount),currency:a.currency,description:v.description,category:v.category||null,project_id:v.project_id||null,party_id:v.party_id||null,funding_owner_type:v.funding_owner_type,funding_party_id:v.funding_owner_type==='institution'?v.funding_party_id:null,receipt_ref:v.receipt_ref||null})}};
 case 'purchase':return {title:'تسجيل مشتريات',fields:[field('purchased_on','تاريخ الشراء','date',null,{default:iso()}),field('item_name','اسم الصنف'),field('quantity','العدد أو الكمية','number',null,{step:'0.001',default:'1'}),field('unit','الوحدة','text',null,{default:'قطعة'}),field('unit_price','سعر الوحدة','number',null,{step:'0.01'}),field('currency','العملة','select',currencies()),field('supplier_id','المورد','select',options(parties),{required:false}),field('project_id','المشروع','select',options(projects),{required:false}),field('transaction_id','ربط بدفعة مسجلة مسبقًا','select',options(list('transactions').map(t=>({...t,name:t.occurred_on+' — '+t.description+' ('+money(t.amount,t.currency)+')'})),'بدون ربط'),{required:false}),field('receipt_ref','رقم الفاتورة','text',null,{required:false}),field('notes','ملاحظات','textarea',null,{required:false})],save:async v=>{if(v.transaction_id){const t=byId(list('transactions'),v.transaction_id);if(t.currency!==v.currency)throw Error('عملة المشتريات يجب أن تطابق الدفعة المرتبطة')}return insert('purchases',{workspace_id:ws,created_by:state.session.user.id,item_name:v.item_name,quantity:Number(v.quantity),unit_price:Number(v.unit_price),unit:v.unit,purchased_on:v.purchased_on,currency:v.currency,supplier_id:v.supplier_id||null,project_id:v.project_id||null,transaction_id:v.transaction_id||null,receipt_ref:v.receipt_ref||null,notes:v.notes||null})}};
 case 'obligation':return {title:'إضافة مستحق أو دين',fields:[field('party_id','الجهة','select',options(parties,'اختاري الجهة').slice(1)),field('direction','الفلوس لمين؟','select',[{value:'receivable',label:'لنا عندهم'},{value:'payable',label:'علينا لهم'}]),field('original_amount','القيمة','number',null,{step:'0.01'}),field('currency','العملة','select',currencies()),field('project_id','المشروع','select',options(projects),{required:false}),field('due_on','تاريخ موعد الدفع','date',null,{required:false}),field('description','التفاصيل')],save:async v=>insert('obligations',{workspace_id:ws,created_by:state.session.user.id,party_id:v.party_id,direction:v.direction,original_amount:Number(v.original_amount),currency:v.currency,project_id:v.project_id||null,due_on:v.due_on||null,description:v.description})};
 case 'member':return {title:'مشاركة مساحة العمل',fields:[field('user_id','معرّف المستخدم UID'),field('role','الصلاحية','select',[{value:'editor',label:'إضافة وتعديل'},{value:'viewer',label:'مشاهدة فقط'}])],save:async v=>{if(state.workspace.created_by!==state.session.user.id)throw Error('إضافة الأعضاء للمالك فقط');return api('/rest/v1/workspace_members',{method:'POST',body:{workspace_id:ws,user_id:v.user_id,role:v.role}})}};
 default:throw Error('غير معروف');}}
function currencies(){return ['ILS','USD','JOD'].map(value=>({value,label:value}))}
function openEditor(action){try{if(action!=='workspace'&&!isEditable()&&action!=='member')throw Error('صلاحيتك لا تسمح بالإضافة');const schema=editorSchema(action);$('#dialogTitle').textContent=schema.title;const root=$('#fields');root.replaceChildren();for(const x of schema.fields){const label=document.createElement('label');label.textContent=x.label;if(x.type==='textarea')label.classList.add('wide');let ctrl;if(x.type==='select'){ctrl=document.createElement('select');for(const opt of x.optionsList){const e=document.createElement('option');e.value=opt.value;e.textContent=opt.label;ctrl.append(e)}}else if(x.type==='textarea'){ctrl=document.createElement('textarea');ctrl.rows=2}else{ctrl=document.createElement('input');ctrl.type=x.type;if(x.step)ctrl.step=x.step;if(x.type==='number')ctrl.min='0'}ctrl.name=x.name;ctrl.required=x.required!==false;if(x.default!==undefined)ctrl.value=x.default;label.append(ctrl);root.append(label)}$('#editor').onsubmit=async e=>{e.preventDefault();if(state.pending)return;const fd=new FormData($('#editor'));const values=Object.fromEntries(fd.entries());for(const f of schema.fields){if(f.type==='number'&&(!Number.isFinite(Number(values[f.name]))||Number(values[f.name])<0))return toast('الرجاء إدخال مبلغ أو كمية صحيحة');if(f.type==='number'&&['amount','quantity','original_amount'].includes(f.name)&&Number(values[f.name])<=0)return toast('يجب أن يكون القيمة أو العدد أو الكمية أكبر من صفر')}try{state.pending=true;$('#saveDialog').disabled=true;await schema.save(values);$('#dialog').close();toast('تم حفظ السجل بنجاح');if(action==='workspace')await loadWorkspaces();else await loadData()}catch(err){toast('تعذر الحفظ: '+errMessage(err))}finally{state.pending=false;$('#saveDialog').disabled=false}};$('#dialog').showModal()}catch(e){toast(errMessage(e))}}
function exportCSV(){const rows=filteredTransactions();const cols=['التاريخ','النوع','التفاصيل','النوع','القيمة','العملة','الحساب','المشروع','الجهة','المصدر','رقم العملية'];const csv=[cols,...rows.map(t=>[t.occurred_on,kinds[t.kind],t.description,t.category||'',t.amount,t.currency,nameOf(list('accounts'),t.account_id),nameOf(list('projects'),t.project_id),nameOf(list('parties'),t.party_id),t.funding_owner_type==='institution'?'مؤسسة':'شخصي',t.receipt_ref||''])].map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');const blob=new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'});const obj=URL.createObjectURL(blob);const a=document.createElement('a');a.href=obj;a.download='barakah-'+state.date+'-'+state.currency+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(obj),1500)}
async function authenticate(e){e.preventDefault();const email=$('#email').value.trim(),password=$('#password').value;$('#authBtn').disabled=true;try{if(state.authMode==='signup'){const data=await http('/auth/v1/signup',{method:'POST',auth:false,body:{email,password}});if(data.access_token){state.session=data;saveSession();await enter()}else toast('تم إرسال رابط تأكيد البريد إذا كان مطلوبًا. افتحي البريد ثم سجلي الدخول.')}else{const data=await http('/auth/v1/token?grant_type=password',{method:'POST',auth:false,body:{email,password}});state.session=data;saveSession();await enter()}}catch(err){toast('فشل الدخول: '+errMessage(err))}finally{$('#authBtn').disabled=false}}
async function enter(){if(!state.session?.user)throw Error('لم يتم التحقق من الحساب');$('#auth').classList.add('hidden');$('#shell').classList.remove('hidden');$('#userEmail').textContent=state.session.user.email||'';await loadWorkspaces()}
async function init(){$('#authForm').onsubmit=authenticate;$('#switchAuth').onclick=()=>{state.authMode=state.authMode==='login'?'signup':'login';$('#authBtn').textContent=state.authMode==='login'?'تسجيل الدخول':'إنشاء حساب';$('#switchAuth').textContent=state.authMode==='login'?'ليس لديك حساب؟ إنشاء حساب':'عندك حساب؟ تسجيل الدخول'};$('#logout').onclick=async()=>{try{await api('/auth/v1/logout',{method:'POST'})}catch{}state.session=null;saveSession();state.workspaces=[];state.workspace=null;state.tables={};$('#shell').classList.add('hidden');$('#auth').classList.remove('hidden')};$('#workspaceSelect').onchange=async e=>{state.workspace=state.workspaces.find(w=>w.id===e.target.value);sessionStorage.setItem('barakah-workspace',state.workspace.id);try{await loadData()}catch(err){toast(errMessage(err))}};$('#newWorkspace').onclick=()=>openEditor('workspace');$('#quickAdd').onclick=()=>openEditor('transaction');$('#closeDialog').onclick=$('#cancelDialog').onclick=()=>$('#dialog').close();$$('#nav button').forEach(b=>b.onclick=()=>goPage(b.dataset.page));window.addEventListener('online',()=>{$('#connection').textContent='● متصل';$('#connection').classList.remove('offline');if(state.session)loadData().catch(e=>toast(errMessage(e)))});window.addEventListener('offline',()=>{$('#connection').textContent='● دون إنترنت';$('#connection').classList.add('offline')});setInterval(()=>{if(state.session&&state.workspace&&navigator.onLine&&document.visibilityState==='visible'&&!$('#dialog').open)loadData().catch(()=>{})},30000);if(!navigator.onLine){$('#connection').textContent='● دون إنترنت';$('#connection').classList.add('offline')}
 try{state.session=JSON.parse(localStorage.getItem('barakah-auth')||'null')}catch{state.session=null}if(state.session){try{await refreshAuth();if(state.session)await enter()}catch(err){toast(errMessage(err));$('#shell').classList.add('hidden');$('#auth').classList.remove('hidden')}}if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{})}

function setupPasswordRecovery() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const query = new URLSearchParams(window.location.search);

  const accessToken = params.get('access_token');
  const recoveryType = params.get('type');
  const authError = params.get('error_description')
    || query.get('error_description');

  const appURL = window.location.origin + window.location.pathname;

  // التعامل مع رابط استعادة كلمة المرور القادم من الإيميل
  if (accessToken && recoveryType === 'recovery') {
    // إزالة التوكن من شريط العنوان
    window.history.replaceState({}, '', appURL);

    const authScreen = document.getElementById('auth');
    authScreen.classList.remove('hidden');

    authScreen.innerHTML = `
      <div class="auth-panel">
        <div class="brand big">
          <span class="brandmark">ب</span>
          <span>بَرَكَة
            <small>استعادة الحساب</small>
          </span>
        </div>

        <h1>تعيين كلمة مرور جديدة</h1>
        <p class="muted">
          اكتبي كلمة مرور جديدة لحسابك في بركة.
        </p>

        <form id="recoveryForm" class="stack">
          <label>
            كلمة المرور الجديدة
            <input
              id="newPassword"
              type="password"
              autocomplete="new-password"
              minlength="8"
              required
            >
          </label>

          <label>
            تأكيد كلمة المرور
            <input
              id="confirmPassword"
              type="password"
              autocomplete="new-password"
              minlength="8"
              required
            >
          </label>

          <button
            id="recoverySubmit"
            class="btn primary"
            type="submit"
          >
            حفظ كلمة المرور الجديدة
          </button>
        </form>

        <p id="recoveryMessage" class="muted"></p>
      </div>
    `;

    document.getElementById('recoveryForm')
      .addEventListener('submit', async function (event) {
        event.preventDefault();

        const password = document.getElementById('newPassword').value;
        const confirm = document.getElementById('confirmPassword').value;
        const message = document.getElementById('recoveryMessage');
        const button = document.getElementById('recoverySubmit');

        if (password.length < 8) {
          message.textContent = 'كلمة المرور يجب أن تتكون من 8 أحرف على الأقل.';
          return;
        }

        if (password !== confirm) {
          message.textContent = 'كلمتا المرور غير متطابقتين.';
          return;
        }

        button.disabled = true;
        message.textContent = 'جارٍ تحديث كلمة المرور...';

        try {
          const response = await fetch(URL_BASE + '/auth/v1/user', {
            method: 'PUT',
            headers: {
              'apikey': PUBLIC_KEY,
              'Authorization': 'Bearer ' + accessToken,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ password })
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(
              result.msg ||
              result.message ||
              result.error_description ||
              'تعذر تحديث كلمة المرور'
            );
          }

          localStorage.removeItem('barakah-auth');

          authScreen.innerHTML = `
            <div class="auth-panel">
              <div class="brand big">
                <span class="brandmark">ب</span>
                <span>بَرَكَة</span>
              </div>

              <h1>تم تغيير كلمة المرور بنجاح</h1>

              <p class="muted">
                يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.
              </p>

              <a class="btn primary" href="${appURL}">
                العودة لتسجيل الدخول
              </a>
            </div>
          `;

        } catch (error) {
          message.textContent = 'تعذر التحديث: ' + error.message;
          button.disabled = false;
        }
      });

    return;
  }

  // عرض رسالة واضحة عندما يكون رابط الإيميل غير صالح
  if (authError) {
    window.history.replaceState({}, '', appURL);
  }

  // تشغيل واجهة بركة المعتادة
  init();

  // إضافة زر نسيت كلمة المرور
  const switchButton = document.getElementById('switchAuth');

  if (switchButton) {
    const forgotButton = document.createElement('button');

    forgotButton.type = 'button';
    forgotButton.className = 'plain';
    forgotButton.textContent = 'نسيت كلمة المرور؟';
    forgotButton.style.display = 'block';
    forgotButton.style.margin = '14px auto';

    switchButton.after(forgotButton);

    forgotButton.addEventListener('click', async function () {
      const emailInput = document.getElementById('email');
      const email = emailInput.value.trim();

      if (!email || !emailInput.checkValidity()) {
        toast('اكتبي بريدك الإلكتروني الصحيح أولًا.');
        emailInput.focus();
        return;
      }

      forgotButton.disabled = true;

      try {
        const response = await fetch(
          URL_BASE + '/auth/v1/recover?redirect_to=' +
          encodeURIComponent(appURL),
          {
            method: 'POST',
            headers: {
              'apikey': PUBLIC_KEY,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email })
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.msg ||
            result.message ||
            result.error_description ||
            'تعذر إرسال رابط الاستعادة'
          );
        }

        toast(
          'إذا كان البريد مسجلًا، ستصلك رسالة استعادة كلمة المرور. افحصي الوارد وغير المرغوب فيها.'
        );

      } catch (error) {
        toast('تعذر إرسال الرابط: ' + error.message);
      } finally {
        forgotButton.disabled = false;
      }
    });
  }

  if (authError) {
    toast('رابط الإيميل غير صالح أو انتهت صلاحيته. اطلبي رابطًا جديدًا.');
  }
}

setupPasswordRecovery();

