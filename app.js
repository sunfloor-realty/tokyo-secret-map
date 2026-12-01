'use strict';
(() => {
const {spots,markets,review}=window.SECRET_MAP;
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors={'Coffee & food':'#966143','Gardens & culture':'#51776B','Outdoors':'#477C97','After dark':'#785C8A','Neighborhood walks':'#777047'};
const symbols={'Coffee & food':'☕','Gardens & culture':'✿','Outdoors':'≈','After dark':'☾','Neighborhood walks':'◇'};
const money=n=>'¥'+Math.round(n).toLocaleString('en-US');
let category='',selected=null,onlySaved=false,visible=spots.slice(),market='Shibuya',map,layer,markers=new Map(),favorites=new Set();
try{favorites=new Set(JSON.parse(localStorage.getItem('sunfloor-secret-favorites')||'[]'));}catch{}
const mapLink=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.name+' '+p.jp+' '+p.area+' '+p.ward+' Japan');
function toast(text){$('toast').textContent=text;$('toast').classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('visible'),2600)}
function save(id){if(favorites.has(id))favorites.delete(id);else favorites.add(id);try{localStorage.setItem('sunfloor-secret-favorites',JSON.stringify([...favorites]))}catch{};renderDetail();render();updateEmail();toast(favorites.has(id)?'Saved to your Tokyo list':'Removed from your list')}
for(const w of [...new Set(spots.map(p=>p.ward))].sort())$('district').insertAdjacentHTML('beforeend',`<option>${esc(w)}</option>`);
for(const c of ['',...Object.keys(colors)]){const b=document.createElement('button');b.textContent=c||'All discoveries';b.dataset.category=c;b.setAttribute('aria-pressed',String(!c));b.addEventListener('click',()=>{category=c;for(const x of $('categories').children)x.setAttribute('aria-pressed',String(x.dataset.category===c));render();fit()});$('categories').append(b)}
function icon(p){return L.divIcon({className:'pin-shell',iconSize:[32,40],iconAnchor:[14,31],tooltipAnchor:[0,-30],html:`<div class="pin ${selected===p.id?'selected':''}" style="background:${colors[p.category]}"><span>${symbols[p.category]}</span></div>`})}
if(window.L){
 map=L.map('map',{scrollWheelZoom:false,zoomControl:true}).setView([35.686,139.70],11);map.zoomControl.setPosition('bottomright');
 let loaded=0,failed=0;
 const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'}).addTo(map);
 tiles.on('tileload',()=>{loaded++;$('map-warning').hidden=true});tiles.on('tileerror',()=>{failed++;if(!loaded&&failed>3)$('map-warning').hidden=false});
 layer=L.layerGroup().addTo(map);
}else{$('map-warning').hidden=false}
function fit(){if(map&&visible.length)map.fitBounds(visible.map(p=>[p.lat,p.lng]),{padding:[48,65],maxZoom:14,animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches})}
function render(){
 const q=$('search').value.trim().toLowerCase(),ward=$('district').value;
 visible=spots.filter(p=>(!category||p.category===category)&&(!ward||p.ward===ward)&&(!onlySaved||favorites.has(p.id))&&(!q||[p.name,p.jp,p.area,p.ward,p.description].join(' ').toLowerCase().includes(q)));
 $('count').textContent=`${visible.length} ${visible.length===1?'discovery':'discoveries'}`;
 $('place-list').replaceChildren();
 if(!visible.length)$('place-list').innerHTML='<p class="no-results">No spots match yet. Try another word or reset your filters.</p>';
 for(const p of visible){const b=document.createElement('button');b.className='place-card'+(selected===p.id?' active':'');b.setAttribute('aria-label',`Explore ${p.name}, ${p.area}`);b.innerHTML=`<span class="small"><span class="category-dot" style="background:${colors[p.category]}"></span>${esc(p.category)} ${favorites.has(p.id)?'· ♥':''}</span><strong>${esc(p.name)}</strong><span class="small">${esc(p.area)} · ${esc(p.ward)}</span>`;b.onclick=()=>select(p.id);$('place-list').append(b)}
 if(map){layer.clearLayers();markers.clear();for(const p of visible){const m=L.marker([p.lat,p.lng],{icon:icon(p),title:p.name+' — '+p.area,alt:p.name,keyboard:true}).addTo(layer);m.bindTooltip(`<strong>${esc(p.name)}</strong><small>${esc(p.area)} · ${esc(p.category)}</small>${esc(p.description)}<a href="${mapLink(p)}" target="_blank" rel="noopener">Open in Google Maps</a>`,{direction:'top',interactive:true,opacity:1});m.on('click',()=>select(p.id));markers.set(p.id,m)}}
}
function select(id,pan=true){const p=spots.find(x=>x.id===id);if(!p)return;selected=id;history.replaceState(null,'','#spot='+encodeURIComponent(id));renderDetail();render();setMarket(p.ward);if(pan&&map)map.setView([p.lat,p.lng],15,{animate:!matchMedia('(prefers-reduced-motion: reduce)').matches});$('detail').parentElement.scrollTop=0;if(pan&&matchMedia('(max-width:760px)').matches)$('detail').scrollIntoView({block:'start',behavior:'smooth'})}
function renderDetail(){
 const p=spots.find(x=>x.id===selected);
 if(!p){$('detail').innerHTML='<div class="empty-detail"><p class="eyebrow">A CITY, SHARED</p><h3>What will you discover?</h3><p>Pick a pin or a place below. Save the ones you love and build your own little Tokyo.</p></div>';return}
 $('detail').innerHTML=`<div class="detail-inner"><button class="detail-close" aria-label="Close place detail">×</button><span class="eyebrow">${esc(p.category)}</span><h3>${esc(p.name)}</h3><p class="jp">${esc(p.jp)}</p><p>${esc(p.description)}</p>${p.note?`<p class="small"><strong>Before you go:</strong> ${esc(p.note)}</p>`:''}<p class="small">${esc(p.area)} · ${esc(p.ward)}<br>Approximate pin; confirm exact venue in Google Maps.</p><div class="detail-actions"><a class="button" href="${mapLink(p)}" target="_blank" rel="noopener">Google Maps</a><button id="save-place" aria-pressed="${favorites.has(p.id)}">${favorites.has(p.id)?'♥ Saved':'♡ Save spot'}</button><button id="share-place">Share spot</button></div><p class="source-row">Guest sheet${p.photos.length>1?'s':''}: ${p.photos.map(n=>'IMG_'+n).join(', ')} ${p.source?`· <a href="${esc(p.source)}" target="_blank" rel="noopener">Place information</a>`:'· Guest-supplied; current venue details not independently confirmed'}</p><p><a href="#living" class="small">Explore housing in ${esc(p.ward)}</a></p></div>`;
 $('save-place').onclick=()=>save(p.id);$('share-place').onclick=()=>share(p.id);$('detail').querySelector('.detail-close').onclick=()=>{selected=null;history.replaceState(null,'',location.pathname+location.search);renderDetail();render()};
}
function reset(){category='';onlySaved=false;$('saved-only').setAttribute('aria-pressed','false');$('search').value='';$('district').value='';for(const x of $('categories').children)x.setAttribute('aria-pressed',String(!x.dataset.category));render()}
function surprise(fromHero=false){if(fromHero)reset();if(!visible.length){toast('Reset your filters to discover a spot');return};const p=visible[Math.floor(Math.random()*visible.length)];select(p.id);$('explore').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});toast('Your next little Tokyo discovery')}
$('search').oninput=()=>render();$('district').onchange=()=>{render();fit()};$('saved-only').onclick=()=>{onlySaved=!onlySaved;$('saved-only').setAttribute('aria-pressed',String(onlySaved));render();fit()};$('reset').onclick=()=>{reset();fit()};$('surprise').onclick=()=>surprise();$('hero-surprise').onclick=()=>surprise(true);$('fit').onclick=fit;$('tokyo').onclick=()=>map&&map.setView([35.687,139.708],11);
for(const m of markets){const b=document.createElement('button');b.textContent=m.name;b.dataset.ward=m.name;b.onclick=()=>setMarket(m.name);$('market-tabs').append(b);$('contact-area').insertAdjacentHTML('beforeend',`<option>${esc(m.name)}</option>`)}
$('contact-area').insertAdjacentHTML('beforeend','<option>Still exploring</option>');
function setMarket(name){const m=markets.find(x=>x.name===name);if(!m)return;market=name;for(const b of $('market-tabs').children)b.setAttribute('aria-pressed',String(b.dataset.ward===name));$('market-name').textContent=name;$('market-areas').textContent=m.areas;for(const side of ['buy','rent']){$(side+'-label').textContent=m[side+'Label'];$(side+'-price').textContent=money(m[side]);$(side+'-period').textContent=m[side+'Period'];$(side+'-source').href=m[side+'Source']}$('market-method').textContent=m.method;$('contact-area').value=name;updateEmail()}
function updateEmail(){const area=$('contact-area').value,intent=$('intent').value;const names=[...favorites].map(id=>spots.find(p=>p.id===id)?.name).filter(Boolean);const body=`Hello SunFloor Realty,\n\nI explored the Tokyo Secret Map and would like to talk about ${intent.toLowerCase()} in or around ${area}.\n${names.length?'\nMy favorite spots: '+names.join(', ')+'.\n':''}\nMy preferred budget:\nMy timing:\nMy commute or other priorities:\n\nThank you!`; $('email-cta').href='mailto:info@sunfloorrealty.com?subject='+encodeURIComponent(`Tokyo Secret Map — ${intent} in ${area}`)+'&body='+encodeURIComponent(body)}
$('intent').onchange=updateEmail;$('contact-area').onchange=updateEmail;
async function share(id){const base=location.href.split('#')[0],url=base+(id?'#spot='+encodeURIComponent(id):'');try{await navigator.clipboard.writeText(url);toast('Link copied. Pass the secret along.');$('share-status').textContent='Map link copied.'}catch{if(navigator.share){try{await navigator.share({title:'Tokyo Secret Map · SunFloor Realty',url})}catch{}}else{window.prompt('Copy this map link:',url)}}}
$('share').onclick=()=>share();
$('review-notes').innerHTML=review.map(r=>`<article><small>IMG_${esc(r.photo)}</small><h3>${esc(r.name)}</h3><p>${esc(r.text)}</p></article>`).join('');
renderDetail();render();setMarket(market);
const initial=location.hash.match(/^#spot=(.+)$/);if(initial){const id=decodeURIComponent(initial[1]);if(spots.some(p=>p.id===id)){select(id);requestAnimationFrame(()=>$('explore').scrollIntoView())}}
window.addEventListener('hashchange',()=>{const match=location.hash.match(/^#spot=(.+)$/);if(match)select(decodeURIComponent(match[1]))});
})();
