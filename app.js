{
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TYPES={cam:'Камеры',gps:'GPS-трекеры',sens:'Датчики',tag:'Метки',acc:'Аксессуары'};
const STAT={sale:'В продаже',integ:'В интеграции',eval:'Оцениваем',list:'В каталоге',arch:'Архив'};
const LOOK={'':'Обычная для типа',solar:'Солнечная панель',box:'Автономный корпус',round:'Круглый фонарь',oval:'Овальный фонарь',probe:'Датчик-щуп',card:'Плоская карта'};
const CONF={doc:'Из документации',field:'Проверено на устройстве',team:'Со слов команды',guess:'Нужно проверить'};
const COLS=[['new','Новые'],['work','В работе'],['check','Проверка'],['done','Готово']];
const PRI={hi:'Высокий',mid:'Обычный',low:'Низкий'};
const SECS=[
['Задача клиента',[['use','Какую проблему закрывает'],['asset','На какой актив ставится']]],
['Установка',[['install','Монтаж'],['power','Питание и провода'],['setup','Активация и калибровка'],['mistakes','Типичные ошибки']]],
['Данные',[['data','Что передаёт'],['freq','Как часто'],['events','События и тревоги'],['traffic','Расход трафика']]],
['Состояния',[['normal','Когда тишина — норма'],['fail','Когда это сбой'],['leds','Что показывают индикаторы'],['fix','Что проверить саппорту']]],
['Интеграция',[['proto','Протокол'],['conn','Коннектор'],['compat','С чем совместимо']]],
['США и Канада',[['bands','Диапазоны LTE'],['cert','Сертификация'],['legal','Правила и согласия']]],
['Решения',[['promise','Можно обещать клиенту'],['nopromise','Не обещать клиенту'],['gaps','Расхождения с документацией'],['sample','Сэмпл: где и у кого']]]];
const FL=Object.fromEntries(SECS.flatMap(s=>s[1]));
const NF=Object.keys(FL).length;
const B=window.backend;const ROLE={view:'Смотреть',edit:'Редактировать',owner:'Владелец'};
let ME={id:null},role=null,can=false,ready=false,failed='',gate='';
const S={dev:{},task:{},qa:{},people:{},log:[],dlog:[],type:'',stat:'',ven:'',q:'',bq:'',qq:'',bdev:'',lw:'',ld:'',lim:200};
let form=null,dragId=null;
const devs=()=>Object.values(S.dev).sort((a,b)=>filled(b)-filled(a)||String(a.name).localeCompare(String(b.name)));
const filled=d=>Object.keys(FL).filter(k=>d.f?.[k]?.v).length;
const nm=id=>S.dev[id]?.name||'Общая';
const route=()=>{const h=location.hash.slice(1);const m=h.match(/^d-(.+?)(?:--(board|questions|history))?$/);if(m&&(S.dev[m[1]]||!ready))return{v:'dev',id:m[1],tab:m[2]||'passport'};return{v:['board','help','log','access'].includes(h)?h:'catalog'}};
const now=()=>new Date().toISOString();
const when=s=>{const d=new Date(s);return isNaN(d)?'':d.toLocaleString('ru',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fdate=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')?s.slice(8)+'.'+s.slice(5,7):'';
const who=id=>!id?'Импорт':/@/.test(id)?id:'Участник прежней версии';
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let tt;const toast=m=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,4500)};

/* рисунки */
const art=(t,n='')=>{const k=n||t;const P={
cam:'<path d="M17 8h14l2 5H15z"/><rect x="5" y="13" width="38" height="23" rx="5"/><circle cx="18" cy="24.5" r="7"/><circle cx="18" cy="24.5" r="2.5"/><circle cx="34" cy="24.5" r="3.5"/><path d="M31 32h6M24 36v4"/>',
gps:'<rect x="9" y="17" width="30" height="21" rx="4"/><path d="M15 32h8M30 28h3M30 32h3M15 27h4"/><path d="M17 12a10 10 0 0 1 14 0M20.5 14.5a5 5 0 0 1 7 0"/>',
sens:'<rect x="7" y="9" width="23" height="28" rx="5"/><circle cx="18.5" cy="21" r="5"/><path d="M14 31h9M30 24h3q6 0 6 6v9"/><circle cx="39" cy="40" r="1.5"/>',
tag:'<circle cx="24" cy="24" r="16"/><path d="M17 22a10 10 0 0 1 14 0M20 26a5.5 5.5 0 0 1 8 0"/><circle cx="24" cy="30.5" r="1.2"/>',
acc:'<rect x="8" y="17" width="20" height="14" rx="3"/><path d="M28 21h6v6h-6M34 24h8M13 24h7"/>',
solar:'<path d="M12 11h24l6 26H6z"/><path d="M9.7 20h28.6M7.8 29h32.4M20 11l-2.5 26M28 11l2.5 26"/>',
box:'<rect x="6" y="13" width="36" height="23" rx="3"/><path d="M12 13v23M36 13v23M18 20h12M18 25h12M18 30h6"/>',
round:'<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="11.5"/><path d="M19 20h.01M24 20h.01M29 20h.01M19 25h.01M24 25h.01M29 25h.01M24 30h.01"/>',
oval:'<ellipse cx="24" cy="24" rx="19" ry="11"/><ellipse cx="24" cy="24" rx="14.5" ry="7"/><path d="M16 24h.01M21 24h.01M27 24h.01M32 24h.01"/>',
probe:'<rect x="7" y="8" width="18" height="18" rx="4"/><path d="M12 14h8M12 19h5M25 17h5q6 0 6 6v8"/><rect x="33" y="31" width="6" height="11" rx="2"/>',
card:'<rect x="6" y="13" width="36" height="23" rx="3"/><circle cx="14" cy="21" r="2"/><path d="M12 30h12M29 27a6 6 0 0 1 8 0M31 30a3 3 0 0 1 4 0"/>'};
return `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" data-look="${esc(k)}" aria-hidden="true">${P[k]||P.gps}</svg>`};

/* виды */
const V={};
V.catalog={
 head:()=>`<div class="hero"><h1>Устройства</h1></div><div class="types"><button class="chip" data-a="type" data-v="" aria-pressed="${!S.type}">Все</button>${Object.entries(TYPES).map(([k,v])=>`<button class="chip" data-a="type" data-v="${k}" aria-pressed="${S.type==k}">${v}</button>`).join('')}</div>`,
 bar:()=>{const ven=[...new Set(devs().map(d=>d.vendor).filter(Boolean))].sort();
 return `<div class="row"><div class="find"><input class="search" id="q" type="search" placeholder="Модель или слово из паспорта, например: дверь" aria-label="Поиск по библиотеке" value="${esc(S.q)}"><kbd>/</kbd></div><select class="sel" data-s="ven" aria-label="Вендор">${opt([['','Все вендоры'],...ven.map(v=>[v,v])],S.ven)}</select><select class="sel" data-s="stat" aria-label="Статус">${opt([['','Любой статус'],...Object.entries(STAT)],S.stat)}</select><button class="btn red" data-a="newdev" data-w>Добавить устройство</button></div>`},
 list:()=>{const q=S.q.trim().toLowerCase();let a=devs();
 a=a.filter(d=>(!S.type||d.type==S.type)&&(S.stat?d.status==S.stat:d.status!='arch')&&(!S.ven||d.vendor==S.ven)&&(!q||txt(d).toLowerCase().includes(q)));
 const item=d=>{const n=filled(d),o=tasks(d.id).filter(t=>t.col!='done').length;return `<a class="dev" href="#d-${esc(d.id)}"><span class="pic">${art(d.type,d.look)}</span><div class="b"><h3>${esc(d.name)}</h3>${q?hit(d,q)||`<p>${esc(d.sum)}</p>`:`<p>${esc(d.sum)}</p>`}</div><span class="vn c-v">${esc(d.vendor)}</span><span class="s"><span class="tagx ${esc(d.status)}">${STAT[d.status]||''}</span></span><span class="fill" aria-label="Заполнено ${n} из ${NF} полей"><span class="meter"><i style="width:${n/NF*100}%"></i></span>${n} из ${NF}</span><span class="num c-t ${o?'':'no'}">${o||'нет'}</span></a>`};
 return a.length?Object.entries(TYPES).map(([k,l])=>{const g=a.filter(d=>d.type==k);return g.length?`<section class="block"><div class="bh"><h2>${l}</h2><span class="n">${g.length}</span></div><div class="grid"><div class="gh" aria-hidden="true"><span>Модель</span><span>Вендор</span><span>Статус</span><span>Паспорт</span><span class="c-t">Задачи</span></div>${g.map(item).join('')}</div></section>`:''}).join(''):`<div class="empty"><h2>${Object.keys(S.dev).length?'Ничего не нашлось':'В библиотеке пока пусто'}</h2><p>${Object.keys(S.dev).length?'Измените запрос или сбросьте фильтры.':'Добавьте первое устройство, и у него появятся паспорт, канбан и история.'}</p>${Object.keys(S.dev).length?'<button class="btn" data-a="reset">Сбросить фильтры</button>':''}</div>`}};
V.dev={
 head:()=>{const r=route(),d=S.dev[r.id];if(!d)return'';const t=tasks(d.id).filter(x=>x.col!='done').length,oq=qas(d.id).filter(x=>!x.a).length;
 return `<div class="dh"><div class="pic">${art(d.type,d.look)}</div><div class="d"><div class="row"><h1>${esc(d.name)}</h1><span class="tagx ${esc(d.status)}">${STAT[d.status]||''}</span><span class="vn">${esc(d.vendor)}, ${(TYPES[d.type]||'').replace(/^(?!GPS)./,c=>c.toLowerCase())}</span></div><p>${esc(d.sum)}</p></div><button class="btn small" data-a="editdev" data-w>Изменить карточку</button></div>
 <nav class="tabs" aria-label="Устройство">${[['passport','Паспорт'],['board','Канбан'+(t?' '+t:'')],['questions','Вопросы'+(oq?' '+oq:'')],['history','История']].map(([k,l])=>`<a href="#d-${esc(d.id)}${k=='passport'?'':'--'+k}" ${r.tab==k?'aria-current="page"':''}>${l}</a>`).join('')}</nav>`},
 bar:()=>{const r=route();return r.tab=='board'?boardBar():''},
 list:()=>{const r=route(),d=S.dev[r.id];if(!d)return'<p>Загружаю…</p>';
 if(r.tab=='board')return board(r.id);
 if(r.tab=='history')return logList(S.dlog,false);
 if(r.tab=='questions')return qaList(qas(r.id),0);
 const cnt=fs=>fs.filter(([k])=>d.f?.[k]?.v).length;
 return `<div class="pw"><div class="pass">${SECS.map(([n,fs],i)=>{const on=fs.filter(([k])=>d.f?.[k]?.v),off=fs.filter(([k])=>!d.f?.[k]?.v);return `<section class="sec" id="s${i}"><div class="sh"><h2>${n}</h2><span class="n">${on.length} из ${fs.length}</span></div><div class="body">${on.map(([k,l])=>{const f=d.f[k];return `<div class="fld"><b>${l}</b><div class="v">${esc(f.v)}</div><button class="ed" data-a="editf" data-k="${k}" data-w aria-label="Изменить: ${l}">Изменить</button><div class="row"><span class="tagx ${esc(f.c)}">${CONF[f.c]||''}</span><span class="m">${esc(f.s)}${f.by?(f.s?'. ':'')+esc(who(f.by))+', '+when(f.at):''}</span></div></div>`}).join('')}${off.length?`<div class="void">${off.map(([k,l])=>can?`<button data-a="editf" data-k="${k}">+ ${l}</button>`:`<span>${l}: не заполнено</span>`).join('')}</div>`:''}</div></section>`}).join('')}
 <section class="sec" id="s${SECS.length}"><div class="sh"><h2>Документы</h2><button class="ed" style="margin-left:auto" data-a="docs" data-w>Изменить список</button></div><div class="docs body">${(d.docs||[]).map(x=>/^https:\/\//.test(x.u)?`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a>`:`<span>${esc(x.t)}</span>`).join('')||'<p class="note">Документов пока нет.</p>'}</div></section></div>
 <div class="toc"><div class="cap">Заполнено ${filled(d)} из ${NF}</div>${SECS.map(([n,fs],i)=>`<button data-a="sec" data-v="${i}">${n}<span class="n">${cnt(fs)}/${fs.length}</span></button>`).join('')}<button data-a="sec" data-v="${SECS.length}">Документы<span class="n">${(d.docs||[]).length}</span></button></div></div>`}};
const boardBar=(x="")=>`<div class="row"><input class="search" id="bq" type="search" placeholder="Задача или исполнитель" aria-label="Поиск по задачам" value="${esc(S.bq)}">${x}<button class="btn red" data-a="newtask" data-w>Добавить задачу</button></div>`;
V.board={head:()=>'<div class="hero"><h1>Общий канбан</h1></div>',bar:()=>boardBar(`<select class="sel" data-s="bdev" aria-label="Устройство">${opt([['','Все устройства'],['-','Без устройства'],...devs().map(d=>[d.id,d.name])],S.bdev)}</select>`),list:()=>board(null)};
const qaList=(q,all)=>`<div class="qa">${all?'':'<div><button class="btn red" data-a="newqa" data-w>Задать вопрос команде</button></div>'}${q.map(x=>`<article class="a"><h3>${esc(x.q)}</h3>${x.a?`<div>${md(x.a)}</div>`:'<p class="late">Ждёт ответа команды</p>'}<div class="row sp"><span class="note">${all&&x.dev?`<a class="cite" href="#d-${esc(x.dev)}--questions">${esc(nm(x.dev))}</a> `:''}${esc(who(x.by))}, ${when(x.at)}</span><span class="row">${x.a?'':`<button class="ed" data-a="qtask" data-id="${esc(x.id)}" data-w>Создать задачу</button>`}<button class="ed" data-a="editqa" data-id="${esc(x.id)}" data-w>${x.a?'Изменить':'Ответить'}</button></span></div></article>`).join('')||'<div class="empty"><h2>Вопросов нет</h2><p>Задайте вопрос команде. Ответ сохранится и будет находиться через поиск.</p></div>'}</div>`;
V.help={head:()=>'<div class="hero"><h1>Вопросы команде</h1><p>Вопросы по всем устройствам. Сначала те, что ждут ответа.</p></div>',bar:()=>`<div class="row"><input class="search" id="qq" type="search" placeholder="Слово из вопроса или ответа" aria-label="Поиск по вопросам" value="${esc(S.qq)}"><button class="btn red" data-a="newqa" data-w>Задать вопрос</button></div>`,list:()=>{const q=S.qq.trim().toLowerCase();return qaList(qas('').filter(x=>!q||(x.q+' '+x.a+' '+nm(x.dev)).toLowerCase().includes(q)),1)}};
V.log={head:()=>'<div class="hero"><h1>Журнал действий</h1><p>Кто, когда и что изменил. Любую правку паспорта и удаление задачи можно вернуть.</p></div>',bar:()=>'',list:()=>{const ids=[...new Set(S.log.map(e=>e.by||''))];
 const a=S.log.filter(e=>(!S.lw||who(e.by)==S.lw)&&(!S.ld||e.dev==S.ld));
 return `<div class="row"><select class="sel" data-s="lw" aria-label="Человек">${opt([['','Все люди'],...[...new Set(ids.map(who))].map(w=>[w,w])],S.lw)}</select><select class="sel" data-s="ld" aria-label="Устройство">${opt([['','Все устройства'],...devs().map(d=>[d.id,d.name])],S.ld)}</select></div>`+logList(a,true)+(S.log.length>=S.lim?'<button class="btn" style="margin-top:14px" data-a="more">Показать раньше</button>':'')}};
V.access={head:()=>'<div class="hero"><h1>Доступ</h1><p>Человек входит через Google с этим email. Остальные данных не видят.</p></div>',bar:()=>'',list:()=>role!='owner'?'<div class="empty"><h2>Доступом управляет владелец</h2></div>':`<div class="row"><button class="btn red" data-a="invite">Пригласить</button><button class="btn" data-a="backup">Скачать копию</button><label class="btn" style="cursor:pointer">Загрузить копию<input type="file" id="restore" accept=".json" style="position:absolute;opacity:0;width:1px"></label></div><div class="log people">${Object.values(S.people).map(p=>`<div class="ev mem"><span class="who">${esc(p.email)}</span><select class="sel" data-m="${esc(p.email)}" aria-label="Права ${esc(p.email)}">${opt([...Object.entries(ROLE),['','Убрать доступ']],p.role)}</select></div>`).join('')}</div>`};
const opt=(a,v)=>a.map(([k,l])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(l)}</option>`).join('');
const tasks=id=>Object.values(S.task).filter(t=>!id||t.dev==id).sort((a,b)=>(a.o||0)-(b.o||0));
const qas=id=>Object.values(S.qa).filter(t=>!id||t.dev==id).sort((a,b)=>!!a.a-!!b.a||String(b.at).localeCompare(a.at));
const board=id=>{const q=S.bq.trim().toLowerCase();const a=tasks(id).filter(t=>(id||!S.bdev||(S.bdev=='-'?!t.dev:t.dev==S.bdev))&&(!q||(t.title+' '+(t.who||'')+' '+(t.desc||'')).toLowerCase().includes(q)));
 return `<div class="cols">${COLS.map(([k,l],i)=>{const c=a.filter(t=>t.col==k);return `<section class="col" data-col="${k}" style="--c:${['var(--mute)','light-dark(#2563c9,#7fb0ff)','var(--warn)','var(--ok)'][i]}"><h3>${l}<span class="n">${c.length}</span></h3>${c.map(t=>`<article class="card" data-id="${esc(t.id)}" draggable="${can}"><button class="t" data-a="task" data-id="${esc(t.id)}">${esc(t.title)}</button><div class="m">${id?'':`<span class="dot">${esc(t.dev?nm(t.dev):'Без устройства')}</span>`}${t.who?`<span>${esc(t.who)}</span>`:''}${t.due?`<span class="${t.due<today()&&k!='done'?'late':''}">до ${fdate(t.due)}</span>`:''}${t.pri=='hi'?'<span class="tagx hip">Высокий приоритет</span>':''}</div>${COLS[i+1]?`<button class="ed" style="justify-self:start;margin:-2px 0 -4px -7px" data-a="next" data-id="${esc(t.id)}" data-w>Дальше: ${COLS[i+1][1].toLowerCase()}</button>`:''}</article>`).join('')}</section>`}).join('')}</div>`};
const logList=(a,d)=>{if(!a.length)return '<div class="empty"><h2>Записей пока нет</h2><p>Здесь появится каждая правка: кто, когда и что изменил.</p></div>';const g=new Map();for(const e of a){const k=day(e.at);g.set(k,[...(g.get(k)||[]),e])}
 return [...g].map(([k,a])=>`<section class="block"><div class="bh"><h2>${k}</h2></div><div class="log">${a.map(e=>`<div class="ev"><span class="w">${new Date(e.at).toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})}</span><span class="who">${esc(who(e.by))}</span><div class="x"><div>${esc(e.k=='m'?e.txt.replace(/: (\S+) → (\S+)$/,(m,x,y)=>`: ${ROLE[x]||x} → ${ROLE[y]||y}`).toLowerCase().replace('доступ','Доступ'):e.txt)}${d&&e.dev?`, <a href="#d-${esc(e.dev)}">${esc(nm(e.dev))}</a>`:''}</div>${e.k=='f'?`<div class="df">Было: ${esc(cut(e.b?.v)||'пусто')}<br>Стало: ${esc(cut(e.a?.v)||'пусто')}</div>`:''}</div>${(e.k=='f'||e.k=='td')&&can?`<button class="ed" data-a="undo" data-id="${esc(e.id)}">Вернуть</button>`:'<span></span>'}</div>`).join('')}</div></section>`).join('')};
const day=s=>new Date(s).toLocaleDateString('ru',{day:'numeric',month:'long',year:'numeric'}).replace(/ г\.$/,'');
const cut=s=>{s=String(s||'');return s.length>160?s.slice(0,160)+'…':s};
const txt=d=>[d.name,d.vendor,d.sum,...Object.values(d.f||{}).map(f=>f?.v),...qas(d.id).map(x=>x.q+' '+x.a)].join(' ');
const hit=(d,q)=>{for(const[l,v]of[...Object.entries(FL).map(([k,l])=>[l,d.f?.[k]?.v]),...qas(d.id).map(x=>['Вопрос',x.q+' '+x.a])]){const i=(v||'').toLowerCase().indexOf(q);if(i<0)continue;const a=Math.max(0,i-35),z=i+q.length;return `<p class="hit"><b>${l}:</b> ${a?'…':''}${esc(v.slice(a,i))}<mark>${esc(v.slice(i,z))}</mark>${esc(v.slice(z,z+60))}${v.length>z+60?'…':''}</p>`}return''};
/* простая разметка в ответах */
const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\[\[(device|task):([\w-]+)\]\]/g,(m,t,id)=>t=='device'?(S.dev[id]?`<a class="cite" href="#d-${id}">${esc(nm(id))}</a>`:''):(S.task[id]?`<button class="cite" data-a="task" data-id="${id}">Задача: ${esc(cut(S.task[id].title))}</button>`:'')).replace(/\[\[[^\]]*$/,'');
const md=s=>{let o='',ul=0;for(const l of String(s).split('\n')){const m=l.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)/);if(m){if(!ul)o+='<ul>';ul=1;o+='<li>'+inl(m[1])+'</li>'}else{if(ul)o+='</ul>';ul=0;if(l.trim())o+='<p>'+inl(l.replace(/^#+\s*/,''))+'</p>'}}return o+(ul?'</ul>':'')};
/* отрисовка */
let last='';
const paintHead=()=>{const r=route(),h=V[r.v].head();$('head').innerHTML=h};
const paint=()=>{if(dragId)return;const r=route(),key=r.v+(r.id||'')+(r.tab||'')+can+ready;
 const lnk=([k,l,i,n])=>`<a href="#${k}" ${r.v==k||(k=='catalog'&&r.v=='dev')?'aria-current="page"':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${i}"/></svg>${l}${n?`<span class="n">${n}</span>`:''}</a>`;
 const live=devs().filter(d=>d.status!='arch'),T=[['catalog','Устройства','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',live.length],['board','Канбан','M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z',tasks().filter(t=>t.col!='done').length],['help','Вопросы','M4 5h16v11h-9l-5 4v-4H4z',qas('').filter(x=>!x.a).length],['log','Журнал','M12 4a8 8 0 1 0 8 8M12 8v4l3 2M20 4v5h-5'],...(role=='owner'?[['access','Доступ','M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21c0-5 3-7 8-7s8 2 8 7']]:[])];
 $('nav').innerHTML=`<div class="grp"><div class="cap">Разделы</div>${T.map(lnk).join('')}</div><div class="grp"><div class="cap">Типы</div>${Object.entries(TYPES).map(([k,v])=>`<button data-a="type" data-v="${k}" aria-pressed="${r.v=='catalog'&&S.type==k}">${v}<span class="n">${live.filter(d=>d.type==k).length}</span></button>`).join('')}</div>`;
 $('crumb').innerHTML=r.v=='dev'?`<a href="#catalog">Устройства</a><span>${esc(nm(r.id))}</span>`:`<span>${T.find(t=>t[0]==r.v)?.[1]||'Доступ'}</span>`;
 $('me').hidden=!ME.id;$('me').innerHTML=ME.id?`<span>${esc(ME.id)}${role?', '+ROLE[role].toLowerCase():''}</span><button class="btn small" data-a="me">Выйти</button>`:'';document.body.classList.toggle('gate',!!gate);if(gate){$('head').innerHTML='';$('bar').innerHTML='';$('list').innerHTML=gate;last='';return}
 if(key!=last){paintHead();$('bar').innerHTML=V[r.v].bar()}else if(r.v=='dev'||r.v=='catalog')paintHead();
 if(failed&&!ready){$('list').innerHTML=`<div class="empty"><h2>Данные недоступны</h2><p>${esc(failed)}</p></div>`}
 else if(!ready)$('list').innerHTML='<p>Загружаю библиотеку…</p>';
 else{const sx=document.querySelector('.cols')?.scrollLeft||0,ae=document.activeElement,foc=$('list').contains(ae)?[ae.dataset.a,ae.dataset.s,ae.dataset.id,ae.dataset.v]:null;$('list').innerHTML=V[r.v].list();const c=document.querySelector('.cols');if(c)c.scrollLeft=sx;
  if(foc){const el=[...$('list').querySelectorAll('[data-a],[data-s]')].find(e=>e.dataset.a==foc[0]&&e.dataset.s==foc[1]&&e.dataset.id==foc[2]&&e.dataset.v==foc[3]);el?.focus({preventScroll:true})}}
 if(!can)document.querySelectorAll('[data-w]').forEach(e=>e.hidden=true);
 if(key!=last&&last)scrollTo(0,0);last=key};
let raf=0;const soon=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint()})};

/* запись */
const why=e=>({'42501':'Нет прав на правку. Ничего не сохранено.',P0002:'Запись уже удалили. Ничего не сохранено.',23505:'Такая запись уже есть.',P0001:'Должен остаться хотя бы один владелец.'})[e?.code]||'Не сохранилось. Проверьте связь и попробуйте ещё раз.';
const save=async(path,op,data,ev)=>{const[col,id]=path.split('/');try{await B.save(col,id,op,data,ev)}catch(e){toast(why(e));load('docs');return false}await Promise.all([load('docs'),load('log')]);return true};
const addTask=(t)=>{const id='t'+rid();const o=Math.max(0,...tasks().map(x=>x.o||0))+1000;return save('tasks/'+id,'set',{title:'',desc:'',dev:'',col:'new',pri:'mid',who:'',due:'',...t,o,by:ME.id,at:now()},{dev:t.dev||'',k:'t',txt:`Создана задача «${t.title}»`})};
const move=async(id,col,o)=>{const t=S.task[id];if(!t)return;const d={col};if(o!=null)d.o=o;const l=Object.fromEntries(COLS);await save('tasks/'+id,'update',d,t.col!=col?{txt:`Задача «${t.title}»: ${l[t.col]} → ${l[col]}`}:null)};

/* формы */
const inp=(n,l,v,x='')=>`<label>${l}<input id="f-${n}" name="${n}" value="${esc(v)}" ${x}></label>`;
const area=(n,l,v,x='')=>`<label>${l}<textarea id="f-${n}" name="${n}" ${x}>${esc(v)}</textarea></label>`;
const sel=(n,l,o,v)=>`<label>${l}<select id="f-${n}" name="${n}">${opt(o,v)}</select></label>`;
const devOpt=()=>[['','Без устройства'],...devs().map(d=>[d.id,d.name])];
const F={
 invite:{t:()=>'Пригласить',h:(a,v)=>inp('email','Email аккаунта Google',v.email,'type="email" required')+sel('role','Права',Object.entries(ROLE),v.role)+'<p class="note">Письмо не отправляется. Пришлите человеку ссылку на сайт сами.</p>',v:()=>({email:'',role:'view'}),s:(a,v)=>member(v.email,v.role)},
 field:{t:a=>FL[a.k],h:(a,v)=>area('v','Текст',v.v)+`<div class="two">${sel('c','Насколько можно верить',Object.entries(CONF),v.c)}${inp('s','Источник',v.s,'placeholder="Документ, тест, встреча"')}</div>`,v:a=>({c:'doc',v:'',s:'',...S.dev[a.id].f?.[a.k]}),
  s:async(a,v)=>{const b=S.dev[a.id].f?.[a.k]||null;if(b&&a.at&&b.at!=a.at&&!a.ow){a.ow=1;toast('Пока вы писали, поле изменил '+who(b.by)+'. Сохраните ещё раз, чтобы заменить.');return false}
   const n={v:v.v.trim(),c:v.c,s:v.s.trim(),by:ME.id,at:now()};return save('devices/'+a.id,'update',{f:{[a.k]:n}},{dev:a.id,k:'f',key:a.k,txt:`Паспорт, «${FL[a.k]}»`,b,a:n})}},
 dev:{t:a=>a.id?'Карточка устройства':'Новое устройство',h:(a,v)=>`<div class="two">${inp('name','Модель',v.name,'required')}${inp('vendor','Вендор',v.vendor,'required')}</div><div class="two">${sel('type','Тип',Object.entries(TYPES),v.type)}${sel('status','Статус',Object.entries(STAT),v.status)}</div>${sel('look','Картинка',Object.entries(LOOK),v.look||'')}${area('sum','Коротко: что это и зачем',v.sum)}`,v:a=>a.id?S.dev[a.id]:{type:'gps',status:'eval'},
  s:async(a,v)=>{const n={name:v.name.trim(),vendor:v.vendor.trim(),type:v.type,status:v.status,look:v.look,sum:v.sum.trim()};if(a.id){const o=S.dev[a.id],c=Object.keys(n).filter(k=>(o[k]||'')!=n[k]);if(!c.length)return true;const L={name:'модель',vendor:'вендор',type:'тип',status:'статус',look:'картинка',sum:'описание'};return save('devices/'+a.id,'update',n,{dev:a.id,k:'d',txt:'Карточка: '+c.map(k=>k=='status'?`статус ${STAT[o.status]} → ${STAT[n.status]}`:L[k]).join(', ')})}
   const id=(n.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'device')+'-'+rid().slice(-4);const ok=await save('devices/'+id,'set',{...n,f:{},docs:[]},{dev:id,k:'d',txt:`Добавлено устройство «${n.name}»`});if(ok){S.dev[id]={...n,id,f:{}};location.hash='d-'+id}return ok}},
 docs:{t:()=>'Документы',h:(a,v)=>area('l','По одному в строке: название | ссылка https',v.l),v:a=>({l:(S.dev[a.id].docs||[]).map(x=>x.t+' | '+x.u).join('\n')}),
  s:async(a,v)=>{const docs=v.l.split('\n').filter(x=>x.trim()).map(x=>{const i=x.lastIndexOf('|');return i<0?{t:x.trim(),u:/^https:/.test(x.trim())?x.trim():''}:{t:x.slice(0,i).trim(),u:x.slice(i+1).trim()}});return save('devices/'+a.id,'update',{docs},{dev:a.id,k:'d',txt:`Список документов, теперь ${docs.length}`})}},
 task:{t:a=>a.id?'Задача':'Новая задача',h:(a,v)=>inp('title','Что сделать',v.title,'required')+area('desc','Подробности',v.desc)+`<div class="two">${sel('dev','Устройство',devOpt(),v.dev||'')}${sel('col','Колонка',COLS,v.col)}${inp('who','Исполнитель',v.who,'list="ppl" placeholder="Email или имя"')}${inp('due','Срок',v.due,'type="date"')}${sel('pri','Приоритет',Object.entries(PRI),v.pri)}</div><datalist id="ppl">${[...new Set(Object.values(S.people).map(p=>p.email))].map(e=>`<option value="${esc(e)}">`).join('')}</datalist>${a.id?`<p class="note">Создано: ${esc(who(v.by))}, ${when(v.at)}</p>`:''}`,v:a=>a.id?S.task[a.id]:{col:'new',pri:'mid',dev:a.dev||'',title:a.title||'',desc:a.desc||''},del:1,
  s:async(a,v)=>{const n={title:v.title.trim(),desc:v.desc.trim(),dev:v.dev,col:v.col,who:v.who.trim(),due:v.due,pri:v.pri};if(!a.id)return addTask(n);const o=S.task[a.id];if(!o){toast('Эту задачу уже удалили.');return true}const L={title:'название',desc:'подробности',dev:'устройство',col:'колонка',who:'исполнитель',due:'срок',pri:'приоритет'},c=Object.keys(n).filter(k=>(o[k]||'')!=n[k]);if(!c.length)return true;return save('tasks/'+a.id,'update',n,{dev:n.dev,k:'t',txt:`Задача «${n.title}»: ${c.map(k=>L[k]).join(', ')}`})},
  d:a=>{const{id,...t}=S.task[a.id];return save('tasks/'+a.id,'delete',null,{dev:t.dev||'',k:'td',key:a.id,b:t,txt:`Удалена задача «${t.title}»`})}},
 qa:{t:a=>a.id?'Вопрос':'Вопрос команде',h:(a,v)=>area('q','Вопрос',v.q,'required')+area('a','Ответ, если уже известен',v.a)+(a.pick?sel('dev','К какому устройству',devs().map(d=>[d.id,d.name]),v.dev):''),v:a=>a.id?S.qa[a.id]:{q:'',a:'',dev:a.dev},del:1,
  s:async(a,v)=>{const dev=v.dev||a.dev||S.qa[a.id]?.dev,q=v.q.trim(),an=v.a.trim();if(!a.id){const ok=await save('qa/q'+rid(),'set',{dev,q,a:an,by:ME.id,at:now()},{dev,k:'q',txt:(an?'Вопрос с ответом: ':'Задан вопрос: ')+`«${cut(q)}»`});return ok}
   return save('qa/'+a.id,'update',{q,a:an,by:ME.id,at:now()},{dev,k:'q',txt:`${S.qa[a.id].a?'Изменён ответ':'Дан ответ'}: «${cut(q)}»`})},
  d:a=>save('qa/'+a.id,'delete',null,{dev:S.qa[a.id].dev,k:'q',txt:`Удалён вопрос «${cut(S.qa[a.id].q)}»`})}};
const open=(kind,a={},vals=null,done=null)=>{const f=F[kind],v={...f.v(a),...vals};if(kind=='field'&&!a.at)a.at=S.dev[a.id].f?.[a.k]?.at;form={kind,a,done};
 $('dlg').innerHTML=`<form data-f="dlg"><h2 id="dt">${esc(f.t(a))}</h2>${f.h(a,v)}<div class="row sp"><div class="row">${can?'<button class="btn red">Сохранить</button>':''}<button type="button" class="btn" data-a="close">${can?'Отмена':'Закрыть'}</button></div>${f.del&&a.id&&can?'<button type="button" class="ed late" data-a="del">Удалить</button>':''}</div></form>`;
 if(!can)$('dlg').querySelectorAll('input,select,textarea').forEach(e=>e.disabled=true);if(!$('dlg').open)$('dlg').showModal()};
const shut=ok=>{const d=form?.done;form=null;$('dlg').close();d?.(!!ok)};
$('dlg').addEventListener('cancel',e=>{e.preventDefault();shut(false)});
const edit=(k,a,v)=>open(k,a,v);
const member=async(e,r)=>{try{await B.setMember(e,r)}catch(x){toast(why(x));paint();return false}await Promise.all([load('members'),load('log')]);return true};

/* тема */
const themes=()=>{const c=document.documentElement.dataset.theme||'';$('theme').innerHTML=[['dark','Тёмная тема','M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z'],['light','Светлая тема','M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19'],['','Как в системе','M3 5h18v11H3zM9 20h6M12 16v4']].map(([k,l,d])=>`<button data-a="theme" data-v="${k}" aria-pressed="${c==k}" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></button>`).join('')};
themes();

/* события */
const A={
 type:e=>{const v=e.dataset.v;S.type=S.type==v&&route().v=='catalog'?'':v;if(route().v!='catalog')location.hash='catalog';else paint()},
 sec:e=>$('s'+e.dataset.v).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}),
 theme:e=>{const t=e.dataset.v;try{t?localStorage.setItem('theme',t):localStorage.removeItem('theme')}catch(x){}if(t)document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme;themes()},
 reset:()=>{S.type=S.stat=S.ven=S.q='';last='';paint()},
 me:()=>B.signOut(),signin:()=>B.signIn(),invite:()=>open('invite'),
 backup:async()=>{try{const data={saved:now(),docs:await B.docs(),log:await B.fullLog()};const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='iot-library-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}catch(e){toast('Копия не скачалась. Попробуйте ещё раз.')}},
 newdev:()=>edit('dev',{}),editdev:()=>edit('dev',{id:route().id}),docs:()=>edit('docs',{id:route().id}),
 editf:e=>edit('field',{id:route().id,k:e.dataset.k}),
 newtask:()=>{const r=route();edit('task',{dev:r.id||(S.bdev.length>1?S.bdev:'')})},
 task:e=>S.task[e.dataset.id]&&(can?edit:open)('task',{id:e.dataset.id}),
 next:e=>{const t=S.task[e.dataset.id];if(t)move(t.id,COLS[COLS.findIndex(c=>c[0]==t.col)+1][0])},
 newqa:()=>{const d=route().id;edit('qa',{dev:d||devs()[0]?.id,pick:!d})},editqa:e=>edit('qa',{id:e.dataset.id}),
 qtask:e=>{const x=S.qa[e.dataset.id];if(x)edit('task',{dev:x.dev,title:'Выяснить: '+cut(x.q)})},
 close:()=>shut(false),
 more:()=>{S.lim+=200;load('log')},
 del:async e=>{if(e.dataset.sure){e.disabled=true;if(await F[form.kind].d(form.a)){shut(true);toast('Удалено')}else e.disabled=false}else{e.dataset.sure=1;e.textContent='Точно удалить?'}},
 undo:async e=>{const ev=[...S.log,...S.dlog].find(x=>String(x.id)==e.dataset.id);if(!ev)return;
  if(ev.k=='f'){const b=S.dev[ev.dev]?.f?.[ev.key]||null,n={...(ev.b||{v:'',c:'doc',s:''}),by:ME.id,at:now()};if(await save('devices/'+ev.dev,'update',{f:{[ev.key]:n}},{dev:ev.dev,k:'f',key:ev.key,txt:`Возвращено прежнее: «${FL[ev.key]}»`,b,a:n}))toast('Прежний текст возвращён')}
  else if(S.task[ev.key])toast('Задача уже на доске');else if(await save('tasks/'+ev.key,'set',ev.b,{dev:ev.dev,k:'t',txt:`Возвращена задача «${ev.b.title}»`}))toast('Задача снова на доске')}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a]?.(b)});
document.addEventListener('change',async e=>{if(e.target.dataset.m){if(await member(e.target.dataset.m,e.target.value||null))toast('Права изменены');return}if(e.target.id=='restore'){const f=e.target.files[0];e.target.value='';try{const d=JSON.parse(await f.text());const n=await B.importDocs(d.docs);await load('all');toast('Добавлено записей: '+n)}catch(x){toast('Копия не загрузилась. Проверьте, что это файл из кнопки «Скачать копию».')}return}const k=e.target.dataset.s;if(k){S[k]=e.target.value;paint()}});
document.addEventListener('input',e=>{const i=e.target.id;if(i=='q'||i=='bq'||i=='qq'){S[i]=e.target.value;$('list').innerHTML=V[route().v].list();if(!can)document.querySelectorAll('[data-w]').forEach(x=>x.hidden=true)}});
document.addEventListener('keydown',e=>{if(e.key=='/'&&ready&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest?.('input,textarea,select,dialog')){e.preventDefault();if(route().v!='catalog'){location.hash='catalog';setTimeout(()=>$('q')?.focus(),60)}else $('q').focus()}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target;
 if(f.dataset.f=='dlg'&&form){const b=f.querySelector('.red'),cur=form;if(b.disabled)return;b.disabled=true;const ok=await F[cur.kind].s(cur.a,Object.fromEntries(new FormData(f)));b.disabled=false;if(ok&&form==cur){shut(true);toast('Сохранено');soon()}}});
document.addEventListener('dragstart',e=>{const c=e.target.closest?.('.card');if(c&&can){dragId=c.dataset.id;e.dataTransfer.setData('text/plain',dragId);e.dataTransfer.effectAllowed='move'}});
document.addEventListener('dragover',e=>{const c=e.target.closest?.('.col');if(!dragId)return;document.querySelectorAll('.over').forEach(x=>x!=c&&x.classList.remove('over'));if(c){e.preventDefault();c.classList.add('over')}});
document.addEventListener('dragend',()=>{dragId=null;soon()});
document.addEventListener('drop',e=>{const c=e.target.closest?.('.col');if(!c||!dragId)return;e.preventDefault();const id=dragId;dragId=null;const all=tasks().filter(t=>t.col==c.dataset.col&&t.id!=id);const cards=[...c.querySelectorAll('.card')].filter(x=>x.dataset.id!=id);const nx=cards.find(x=>{const r=x.getBoundingClientRect();return e.clientY<r.top+r.height/2});let o;if(nx){const i=all.findIndex(t=>t.id==nx.dataset.id);o=((all[i-1]?.o??(all[i].o-2000))+all[i].o)/2}else{const lastc=cards.at(-1),i=lastc?all.findIndex(t=>t.id==lastc.dataset.id):-1;o=i<0?Date.now()/1e3:all[i+1]?(all[i].o+all[i+1].o)/2:all[i].o+1000}move(id,c.dataset.col,o);soon()});
let dlogId='';const nav=()=>{const r=route(),id=r.v=='dev'&&r.tab=='history'?r.id:'';if(id!=dlogId){S.dlog=[];dlogId=id;if(id)load('log')}paint()};
addEventListener('hashchange',nav);
const pull={
 docs:async()=>{const m={devices:{},tasks:{},qa:{}};for(const d of await B.docs())m[d.col][d.id]={...d.data,id:d.id};S.dev=m.devices;S.task=m.tasks;S.qa=m.qa},
 members:async()=>{S.people=Object.fromEntries((await B.members()).map(p=>[p.email,p]));role=S.people[ME.id]?.role||null;can=role=='edit'||role=='owner'},
 log:async()=>{const id=dlogId;const[a,b]=await Promise.all([B.log(S.lim),id?B.log(300,id):[]]);S.log=a;if(id==dlogId)S.dlog=b}};
// один запрос на таблицу за раз; изменение во время чтения даёт ещё одно чтение
const run={};const one=k=>{const c=run[k];if(c){c.again=c.again||c.p.then(()=>one(k));return c.again}const x=run[k]={};x.p=pull[k]().catch(()=>{if(ready)toast('Нет связи с базой. Показаны последние загруженные данные.');else throw 0}).finally(()=>{delete run[k]});return x.p};
const load=async k=>{await Promise.all((k=='all'?['docs','members','log']:[k]).map(one));if(ready&&!role){await closed();return}soon()};
const box=(h,t,b='')=>`<div class="empty" style="margin:14vh auto 0;max-width:440px"><h1>${h}</h1><p>${t}</p>${b}</div>`;
const closed=async()=>{ready=false;S.dev={};S.task={};S.qa={};S.log=[];S.dlog=[];S.people={};gate=box('Доступа пока нет',`Вы вошли как ${esc(ME.id)}. Попросите владельца библиотеки пригласить этот email, затем обновите страницу.`);paint()};
const start=async()=>{paint();
 if(!B){gate=box('Сайт ещё не подключён к базе','Заполните config.js по инструкции из README.');return paint()}
 B.onSignOut(()=>location.reload());
 try{const u=await B.user();if(!u){gate=box('Библиотека IoT-девайсов','Паспорта, задачи и вопросы по камерам, трекерам и датчикам. Вход по приглашению.','<button class="btn red" data-a="signin">Войти через Google</button>');return paint()}
  ME.id=String(u.email||'').toLowerCase();if(!await B.role())return closed();
  await load('all');ready=true;nav();B.watch(load)}
 catch(e){failed='Не удаётся связаться с базой. Обновите страницу. Если не помогло, проверьте в Supabase, не стоит ли проект на паузе.';paint()}};
start();
}
