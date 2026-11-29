/* Presidential Socialism Index: scoring, ranking and the executive-order explorer.
   Data lives in socialism-index-data.js. Scores are recomputed in the browser so readers can change the weights. */
(function(){
var P=window.PSI_PRESIDENTS||[], EOS=window.PSI_EOS||[], COUNTS=window.PSI_EO_COUNTS||{};
var CHRON=['Wilson','Harding','Coolidge','Hoover','FDR','Truman','Eisenhower','JFK','LBJ','Nixon','Ford','Carter','Reagan','Bush 41','Clinton','Bush 43','Obama','Trump 1','Biden','Trump 2'];

function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function sgn(v,d){var s=Math.abs(v).toFixed(d);return (v>0?'+':v<0?'−':'')+s}
function ord(n){var s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])}

var M=[
{k:'tax',name:'Top tax rate',signed:1,
 short:'Change in the top income-tax rate, laws he signed',
 desc:'How far the top federal income-tax rate moved under the tax laws he signed. Wilson took it from nothing to 73%; Reagan took it from 70% to 28%.',
 src:'Tax Foundation',fmt:function(v){return sgn(v,1)+' pts'}},
{k:'transfers_lag',name:'Redistribution',signed:0,
 short:'Change in government social benefits, share of GDP',
 desc:'Government social benefits to persons as a share of GDP, from his first year in office to the year he left. Captures growth in transfers while he governed.',
 src:'BEA via FRED',fmt:function(v){return sgn(v,2)+' pts of GDP'}},
{k:'regulation_lag',name:'Regulation',signed:0,
 short:'Growth in Code of Federal Regulations pages',
 desc:'Percent growth in the total pages of federal regulations from his first year to the year he left. Data starts in 1950.',
 src:'GW Regulatory Studies Center',fmt:function(v){return sgn(v,1)+'%'}},
{k:'legacy',name:'Program legacy',signed:1,
 short:'2025 cost of entitlement programs he signed, % of GDP',
 desc:'What the permanent entitlement programs he signed into law cost today: Social Security for FDR, Medicare, Medicaid and food stamps for LBJ, the ACA for Obama, and so on.',
 src:'CBO, FY2025',fmt:function(v){return v.toFixed(2)+'% of GDP'}},
{k:'control',name:'Direct control',signed:1,
 short:'Seizures, price controls, state enterprises (minus privatizations)',
 desc:'A coded count of direct takeovers: seizing industries, economy-wide wage and price controls, new government-owned enterprises and stakes in private firms. Privatization and deregulation count against.',
 src:'PraxBen coding',fmt:function(v){return sgn(v,1)+' pts'}},
{k:'vdem_stown',name:'State ownership',signed:0,
 short:'Shift in V-Dem state-ownership score (higher = more state)',
 desc:"V-Dem's experts rate each year how much of the economy the state owns or directly controls. This is the shift during his term, flipped so a higher number means more state ownership.",
 src:'V-Dem (v2clstown)',fmt:function(v){return sgn(v,2)}},
{k:'min_wage',name:'Minimum wage',signed:1,
 short:'Real minimum-wage raise he signed, 2025 $/hour',
 desc:'The increase in the federal minimum wage from laws he signed, in 2025 dollars per hour. FDR gets credit for creating it.',
 src:'Dept. of Labor via FRED; BLS CPI',fmt:function(v){return '$'+v.toFixed(2)}},
{k:'eo',name:'Executive orders',signed:1,
 short:'Net score of his executive orders (minus = anti-market)',
 desc:'Every economically relevant order scored from −2 (seizure, price control, tariff) to +2 (decontrol, major deregulation). The rest of the roughly 9,900 orders since 1913 are routine and score zero.',
 src:'American Presidency Project; Federal Register',fmt:null}
];
var PRESETS={
all:{tax:1,transfers_lag:1,regulation_lag:1,legacy:1,control:1,vdem_stown:1,min_wage:1,eo:1},
signed:{tax:1,transfers_lag:0,regulation_lag:0,legacy:1,control:1,vdem_stown:0,min_wage:1,eo:1},
outcomes:{tax:0,transfers_lag:1,regulation_lag:1,legacy:0,control:0,vdem_stown:1,min_wage:0,eo:0},
eo:{tax:0,transfers_lag:0,regulation_lag:0,legacy:0,control:0,vdem_stown:0,min_wage:0,eo:1}
};
var W=Object.assign({},PRESETS.all), TARIFFS=true;

// ---------- Executive-order tallies ----------
var byPres={};
EOS.forEach(function(e){(byPres[e[1]]=byPres[e[1]]||[]).push(e)});
function eoTally(id){
var list=(byPres[id]||[]).filter(function(e){return TARIFFS||!e[5]});
var net=0,anti=0,pro=0;list.forEach(function(e){net+=e[4];if(e[4]<0)anti++;else pro++});
return {net:net,anti:anti,pro:pro};
}

// ---------- Scoring ----------
function raw(p,k){
if(k==='eo'){if(!p.eoComplete)return null;var n=eoTally(p.id).net;return n===0?0:(n<0?1:-1)*Math.log1p(Math.abs(n));}
var v=p.m[k];return v==null?null:v;
}
function compute(weights){
var Z={};
M.forEach(function(m){
var vals=P.map(function(p){return raw(p,m.k)}).filter(function(v){return v!=null});
var mu=vals.reduce(function(a,b){return a+b},0)/vals.length;
var sd=Math.sqrt(vals.reduce(function(a,b){return a+(b-mu)*(b-mu)},0)/vals.length)||1;
P.forEach(function(p){var v=raw(p,m.k);(Z[p.id]=Z[p.id]||{})[m.k]=v==null?null:(v-mu)/sd});
});
var out=P.map(function(p){
var s=0,w=0;M.forEach(function(m){var z=Z[p.id][m.k],wt=weights[m.k]||0;if(z!=null&&wt>0){s+=wt*z;w+=wt}});
return {p:p,score:w?s/w:null,z:Z[p.id]};
});
out.sort(function(a,b){return (b.score==null?-99:b.score)-(a.score==null?-99:a.score)});
out.forEach(function(r,i){r.rank=i+1});
return out;
}
function metricRank(k){
var vals=P.map(function(p){return {id:p.id,v:raw(p,k)}}).filter(function(x){return x.v!=null});
vals.sort(function(a,b){return b.v-a.v});
var r={};vals.forEach(function(x,i){r[x.id]=i+1});r._n=vals.length;return r;
}

// ---------- Ranking list ----------
var rankEl=document.getElementById('rank'), openId=null;
function pill(s){return '<span class="pill '+(s<0?'n':'p')+Math.abs(s)+'">'+(s>0?'+':'−')+Math.abs(s)+'</span>'}
function eoItem(e){return '<li>'+pill(e[4])+'<span>'+esc(e[3])+' <span style="color:var(--muted)">('+e[2].slice(0,4)+')</span></span></li>'}
function detail(r){
var p=r.p;
var rows=M.map(function(m){
var v=m.k==='eo'?(p.eoComplete?eoTally(p.id).net:null):p.m[m.k];
var mr=metricRank(m.k);
if(v==null)return '<tr class="na"><td>'+esc(m.name)+'<br><small>'+esc(m.short)+'</small></td><td class="v">No data</td><td class="r">–</td></tr>';
var val=m.k==='eo'?(sgn(v,0)+' ('+eoTally(p.id).anti+' anti, '+eoTally(p.id).pro+' pro)'):m.fmt(v);
return '<tr><td>'+esc(m.name)+'<br><small style="color:var(--muted)">'+esc(m.short)+'</small></td><td class="v">'+esc(val)+'</td><td class="r">'+ord(mr[p.id])+' of '+mr._n+'</td></tr>';
}).join('');
var list=(byPres[p.id]||[]).filter(function(e){return TARIFFS||!e[5]});
var anti=list.filter(function(e){return e[4]<0}).sort(function(a,b){return a[4]-b[4]||a[2].localeCompare(b[2])}).slice(0,6);
var pro=list.filter(function(e){return e[4]>0}).sort(function(a,b){return b[4]-a[4]||a[2].localeCompare(b[2])}).slice(0,6);
var eoNote=p.eoComplete?'':'<p style="font-size:.84rem;color:var(--muted);margin-top:14px"><em>The public record for '+esc(p.name)+'’s executive orders is incomplete, so they are listed but not scored.</em></p>';
return '<table class="mtab"><thead><tr><th>Measure</th><th style="text-align:right">Value</th><th style="text-align:right">Rank toward state</th></tr></thead><tbody>'+rows+'</tbody></table>'+
'<div class="eo-cols"><div><h4>Most anti-market orders</h4><ul>'+(anti.length?anti.map(eoItem).join(''):'<li class="none">None scored</li>')+'</ul></div>'+
'<div><h4>Most pro-market orders</h4><ul>'+(pro.length?pro.map(eoItem).join(''):'<li class="none">None scored</li>')+'</ul></div></div>'+eoNote+
(list.length?'<button class="linkish" type="button" data-eo="'+esc(p.id)+'">See all '+list.length+' of his scored orders ↓</button>':'');
}
var CHEV='<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>';
function renderRank(){
var res=compute(W), base=compute(PRESETS.all), baseRank={};base.forEach(function(r){baseRank[r.p.id]=r.rank});
var changed=JSON.stringify(W)!==JSON.stringify(PRESETS.all)||!TARIFFS;
var max=Math.max.apply(null,res.map(function(r){return Math.abs(r.score||0)}))||1;
rankEl.innerHTML=res.map(function(r){
var s=r.score, p=r.p, half=50*Math.abs(s||0)/max;
var left=s>=0?50:50-half, col=s>=0?'var(--state)':'var(--market)';
var mv='';if(changed){var d=baseRank[p.id]-r.rank;if(d>0)mv='<span class="move up" title="Up from '+ord(baseRank[p.id])+'">▲'+d+'</span>';else if(d<0)mv='<span class="move dn" title="Down from '+ord(baseRank[p.id])+'">▼'+(-d)+'</span>';}
return '<li class="prow'+(openId===p.id?' open':'')+'" data-id="'+esc(p.id)+'"><button type="button" aria-expanded="'+(openId===p.id)+'">'+
'<span class="rk">'+r.rank+'</span>'+
'<span class="nm">'+esc(p.name)+mv+'<small>'+esc(p.term)+' · '+(p.party==='D'?'Democrat':'Republican')+'</small></span>'+
'<span class="bar" aria-hidden="true"><i style="left:'+left+'%;width:'+half+'%;background:'+col+'"></i></span>'+
'<span class="sc">'+(s==null?'–':sgn(s,2))+'</span>'+CHEV+'</button>'+
'<div class="detail">'+(openId===p.id?detail(r):'')+'</div></li>';
}).join('');
}
rankEl.addEventListener('click',function(e){
var go=e.target.closest('[data-eo]');
if(go){filterTo(go.getAttribute('data-eo'));return}
var b=e.target.closest('.prow>button');if(!b)return;
var id=b.parentNode.getAttribute('data-id');openId=openId===id?null:id;renderRank();
});

// ---------- Controls ----------
var wgrid=document.getElementById('wgrid');
wgrid.innerHTML=M.map(function(m){
return '<label class="wrow"><span>'+esc(m.name)+'</span><input type="range" min="0" max="3" step="0.5" value="1" data-k="'+m.k+'" aria-label="Weight for '+esc(m.name)+'"><output data-o="'+m.k+'">1</output></label>';
}).join('');
function syncInputs(){
wgrid.querySelectorAll('input').forEach(function(i){i.value=W[i.dataset.k];wgrid.querySelector('[data-o="'+i.dataset.k+'"]').textContent=W[i.dataset.k]});
document.getElementById('tariffs').checked=TARIFFS;
var match='';Object.keys(PRESETS).forEach(function(k){if(JSON.stringify(PRESETS[k])===JSON.stringify(W))match=k});
document.querySelectorAll('#presets .chip').forEach(function(c){c.setAttribute('aria-pressed',c.dataset.p===match)});
}
wgrid.addEventListener('input',function(e){var i=e.target;if(!i.dataset.k)return;W[i.dataset.k]=parseFloat(i.value);update()});
document.getElementById('presets').addEventListener('click',function(e){var c=e.target.closest('.chip');if(!c)return;W=Object.assign({},PRESETS[c.dataset.p]);update()});
document.getElementById('tariffs').addEventListener('change',function(e){TARIFFS=e.target.checked;update();renderEO()});
document.getElementById('share').addEventListener('click',function(){
var u=location.href.split('#')[0]+'#'+hash();
var btn=this;
function done(){btn.textContent='Link copied';setTimeout(function(){btn.textContent='Copy link to this view'},1800)}
if(navigator.clipboard)navigator.clipboard.writeText(u).then(done,function(){prompt('Copy this link:',u)});else prompt('Copy this link:',u);
});
function hash(){return 'w='+M.map(function(m){return W[m.k]}).join(',')+'&t='+(TARIFFS?1:0)}
function readHash(){
var h=location.hash.slice(1), w=/w=([\d.,]+)/.exec(h), t=/t=([01])/.exec(h);
if(w){var a=w[1].split(',').map(parseFloat);if(a.length===M.length&&a.every(function(x){return x>=0&&x<=3})){M.forEach(function(m,i){W[m.k]=a[i]})}}
if(t)TARIFFS=t[1]==='1';
if(w||t)document.getElementById('weights').open=true;
}
function update(){syncInputs();renderRank();if(history.replaceState)history.replaceState(null,'',JSON.stringify(W)===JSON.stringify(PRESETS.all)&&TARIFFS?location.pathname:'#'+hash())}

// ---------- Measure cards ----------
document.getElementById('mcards').innerHTML=M.map(function(m,i){
return '<div class="mcard"><span class="k">'+(i+1)+'</span><h3>'+esc(m.name)+'</h3><p>'+esc(m.desc)+'</p><span class="cred'+(m.signed?' s':'')+'">'+(m.signed?'Credited to the signer':'Measured over his term')+'</span><p class="src">Source: '+esc(m.src)+'</p></div>';
}).join('');

// ---------- Executive-order explorer ----------
var NAME={};P.forEach(function(p){NAME[p.id]=p.name});
var q=document.getElementById('eo-q'), ps=document.getElementById('eo-pres'), dir=document.getElementById('eo-dir');
ps.innerHTML+=CHRON.filter(function(id){return byPres[id]}).map(function(id){return '<option value="'+esc(id)+'">'+esc(NAME[id])+' ('+byPres[id].length+')</option>'}).join('');
var shown=40;
function norm(s){return s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()}
function hits(){
var t=norm(q.value.trim()), p=ps.value, d=dir.value;
return EOS.filter(function(e){
return (!p||e[1]===p)&&(!d||(d==='anti'?e[4]<0:e[4]>0))&&(!t||norm(e[3]).indexOf(t)>-1);
}).sort(function(a,b){return a[2].localeCompare(b[2])});
}
function renderEO(){
var h=hits(), list=document.getElementById('eo-list');
var anti=h.filter(function(e){return e[4]<0}).length;
document.getElementById('eo-count').textContent=h.length+' order'+(h.length===1?'':'s')+' · '+anti+' anti-market, '+(h.length-anti)+' pro-market'+(TARIFFS?'':' · trade orders still listed, but left out of the scores above');
list.innerHTML=h.slice(0,shown).map(function(e){
return '<li>'+pill(e[4])+'<span class="d">'+e[2]+'</span><span class="t">'+(e[0]?'EO '+e[0]+': ':'')+esc(e[3])+(e[5]?'<em>TRADE</em>':'')+'</span><span class="p">'+esc(NAME[e[1]]||e[1])+'</span></li>';
}).join('')||'<li style="display:block;text-align:center;color:var(--muted);font-style:italic;padding:30px 0">No orders match that search.</li>';
document.getElementById('eo-more').style.display=h.length>shown?'block':'none';
}
[q,ps,dir].forEach(function(el){el.addEventListener('input',function(){shown=40;renderEO()})});
document.getElementById('eo-more').addEventListener('click',function(){shown+=80;renderEO()});
function filterTo(id){ps.value=id;q.value='';dir.value='';shown=40;renderEO();document.getElementById('orders').scrollIntoView({behavior:'smooth'})}

document.getElementById('eo-scored').textContent=EOS.length;
readHash();syncInputs();renderRank();renderEO();
})();
