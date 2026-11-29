{
/* ---------- content policy: Hindi and Punjabi TV only ----------
   Sources are iptv-org's Hindi and Punjabi language playlists (not the worldwide index).
   Every channel must also pass isAllowed() below. There is no user-facing way to load
   another playlist, so the filter cannot be bypassed. Nothing outside iptv-org is used. */
const SOURCES=[
  {lang:'hin',url:'https://iptv-org.github.io/iptv/languages/hin.m3u'},
  {lang:'pan',url:'https://iptv-org.github.io/iptv/languages/pan.m3u'}];
const BANDS=[ /* friendly band -> iptv-org group-titles ('lang:pan' = any Punjabi-language channel) */
  ['Entertainment',['Entertainment','General','Undefined','Culture','Family','Series','Comedy']],
  ['Bollywood Movies',['Movies','Classic']],
  ['Music',['Music']],
  ['Punjabi',['lang:pan']],
  ['Kids',['Kids','Animation']],
  ['News',['News','Legislative']],
  ['Devotional',['Religious']]];
const ALLOWED_GROUPS=new Set(BANDS.flatMap(b=>b[1]).filter(g=>!g.startsWith('lang:')));
/* channels registered outside India are only kept for these groups (StarPlus UK, Colors MENA, Hindi cartoons) */
const ABROAD_OK=new Set(['Entertainment','Movies','Classic','Music','Kids','Animation','Comedy']);
/* Punjabi diaspora channels (Canada, UK, US) may also carry Sikh devotional programming */
const ABROAD_OK_PAN=new Set([...ABROAD_OK,'Religious']);
/* not Hindi/Punjabi programming even though tagged so: dubbed foreign feeds, Urdu and Kashmiri channels */
const DENY=/russia|romania|urdu|kashir/i;
/* major Indian brands: always allowed (except sports) and sorted to the top of each band */
const MAJOR=/^(star ?plus|star bharat|star utsav|star gold|colou?rs|zee|sony|sab\b|&tv|and ?tv|dd national|9x|b4u|zing|mtv|dangal|shemaroo|goldmines|aaj tak|abp|india tv|ndtv india|news18 india|republic bharat|ptc|chardikla|pitaara|mh one|balle balle)/i;
const country=id=>((id||'').match(/\.([a-z]{2})(@|$)/)||[])[1]||'';
function isAllowed(c){
  if(DENY.test(c.name))return false;
  const gs=c.groups;
  if(gs.some(g=>/xxx|adult|sports|shop|business/i.test(g))||/sports?\b|business/i.test(c.name))return false;
  const cc=country(c.id);
  if(cc==='pk')return false;                                 /* Pakistani channels are out of scope */
  if(MAJOR.test(c.name))return true;                         /* known Indian brands even when iptv-org lists no category */
  if(!gs.some(g=>ALLOWED_GROUPS.has(g)))return false;        /* drops business, lifestyle, education, etc. */
  if(cc==='in')return true;
  if(!cc)return gs.every(g=>g!=='Undefined');                /* unknown origin: needs a real category */
  const ok=c.langs.includes('pan')?ABROAD_OK_PAN:ABROAD_OK;
  return gs.some(g=>ok.has(g));                              /* abroad: no foreign news */
}
const bandOf=c=>BANDS.filter(b=>b[1].some(g=>g.startsWith('lang:')?c.langs.includes(g.slice(5)):c.groups.includes(g))).map(b=>b[0]);
const TUNE_TIMEOUT=12000;
const track=(name,params)=>{try{window.rbtvTrack&&window.rbtvTrack(name,params||{})}catch(e){}};
const BLOCK=window.RBTV_BLOCK||{names:[],urls:[]};
const blocked=c=>BLOCK.urls.includes(c.url)||BLOCK.names.some(n=>n&&c.name.toLowerCase().includes(String(n).toLowerCase()));
const norm=s=>String(s).toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g,'').replace(/[^a-z0-9]/g,'');
const $=id=>document.getElementById(id);
const screen=$('screen'),video=$('video'),cv=$('noise'),ctx=cv.getContext('2d'),msg=$('msg'),osd=$('osd');
const store={get(k,d){try{const v=localStorage.getItem('rtv2:'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('rtv2:'+k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let lastPlayed='',watchTimer=null,failCur=null,all=[],band='All',chans=[],idx=0,on=false,hls=null,tuneTimer=null,osdTimer=null,noiseRaf=0,audio=null,noiseGain=null,dead=new Set(),deadRun=0;
video.volume=store.get('vol',0.7);$('vol').value=video.volume;
$('skip').checked=store.get('skip',true);
let favs=new Set(store.get('favs',[]));
const isFav=c=>favs.has(norm(c.name));

/* ---------- playlist ---------- */
function parseM3U(text,lang,seen,out){
  const lines=text.split(/\r?\n/),secure=location.protocol==='https:';
  let cur=null;
  for(let raw of lines){
    const l=raw.trim();if(!l)continue;
    if(l.startsWith('#EXTINF')){
      const attrs={};l.replace(/([\w-]+)="([^"]*)"/g,(m,k,v)=>{attrs[k]=v});
      const ci=l.lastIndexOf('",');const name=(ci>-1?l.slice(ci+2):l.slice(l.indexOf(',')+1)).trim();
      cur={name:name||'Unknown',logo:attrs['tvg-logo']||'',id:attrs['tvg-id']||'',groups:(attrs['group-title']||'Undefined').split(';').map(s=>s.trim()).filter(Boolean),langs:[lang]};
    }else if(l.startsWith('#')){continue}
    else if(cur){
      /* a secure page can't load http:// media, so try the same stream over https; dead ones get skipped */
      let url=l;if(secure&&url.startsWith('http:'))url='https:'+url.slice(5);
      const key=(cur.id||cur.name).split('@')[0].toLowerCase();
      const ch={...cur,url};
      if(seen.has(key)){const prev=seen.get(key);if(prev&&!prev.langs.includes(lang)){prev.langs.push(lang);prev.bands=bandOf(prev)}}
      else if(/^https?:\/\//.test(url)&&isAllowed(ch)&&!blocked(ch)){ch.bands=bandOf(ch);seen.set(key,ch);out.push(ch)}
      else seen.set(key,null);
      cur=null;
    }
  }
  return out;
}
async function loadPlaylist(){
  setStatus('Fetching channels...');
  try{
    const texts=await Promise.allSettled(SOURCES.map(src=>fetch(src.url,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.text()})));
    const seen=new Map(),out=[];
    texts.forEach((t,i)=>{if(t.status==='fulfilled')parseM3U(t.value,SOURCES[i].lang,seen,out)});
    all=out.sort((a,b)=>(MAJOR.test(b.name)-MAJOR.test(a.name))||(country(b.id)==='in')-(country(a.id)==='in'));
    if(!all.length)throw new Error('no playable channels found');
    buildBands();
    setStatus(all.length.toLocaleString()+' Hindi and Punjabi channels');
    return true;
  }catch(e){setStatus('Could not load channels: '+e.message);showMsg('प्रसारण बंद है\nNo playlist');return false}
}
function buildBands(){
  const counts={};all.forEach(c=>c.bands.forEach(g=>counts[g]=(counts[g]||0)+1));
  const names=BANDS.map(b=>b[0]).filter(n=>counts[n]);
  const nf=all.filter(isFav).length;if(nf){names.unshift('Favourites');counts['Favourites']=nf}
  $('band').innerHTML=['All',...names].map(n=>`<option value="${esc(n)}">${esc(n)} (${(n==='All'?all.length:counts[n]).toLocaleString()})</option>`).join('');
  const want=new URLSearchParams(location.search).get('tune');
  if(want){const w=norm(want),i=all.findIndex(c=>norm(c.name).startsWith(w))>-1?all.findIndex(c=>norm(c.name).startsWith(w)):all.findIndex(c=>norm(c.name).includes(w));
    if(i>-1){setBand('All',i);return}setStatus('That channel is not in the free catalog right now.')}
  const saved=store.get('band','Entertainment');setBand(['All',...names].includes(saved)?saved:(names[0]||'All'),store.get('idx',0));
}
function setBand(b,i=0){
  band=b;$('band').value=b;store.set('band',b);
  chans=b==='All'?all:b==='Favourites'?all.filter(isFav):all.filter(c=>c.bands.includes(b));
  idx=Math.min(Math.max(0,i),chans.length-1);renderList();
}

/* ---------- static ---------- */
function drawNoise(){
  const img=ctx.createImageData(cv.width,cv.height),d=img.data;
  for(let i=0;i<d.length;i+=4){const v=Math.random()*255|0;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}
  ctx.putImageData(img,0,0);noiseRaf=requestAnimationFrame(drawNoise);
}
function initAudio(){
  if(audio)return;
  try{
    audio=new (window.AudioContext||window.webkitAudioContext)();
    const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),ch=buf.getChannelData(0);
    for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
    const n=audio.createBufferSource();n.buffer=buf;n.loop=true;
    const f=audio.createBiquadFilter();f.type='bandpass';f.frequency.value=3000;f.Q.value=.5;
    noiseGain=audio.createGain();noiseGain.gain.value=0;
    n.connect(f).connect(noiseGain).connect(audio.destination);n.start();
  }catch(e){audio=null}
}
function staticOn(){
  screen.classList.add('tuning');if(!noiseRaf)drawNoise();
  if(noiseGain)noiseGain.gain.setTargetAtTime(video.muted?0:video.volume*.12,audio.currentTime,.02);
}
function staticOff(){
  screen.classList.remove('tuning');cancelAnimationFrame(noiseRaf);noiseRaf=0;
  if(noiseGain)noiseGain.gain.setTargetAtTime(0,audio.currentTime,.05);
}

/* ---------- tuning ---------- */
function stopStream(){
  clearTimeout(tuneTimer);
  if(hls){hls.destroy();hls=null}
  video.removeAttribute('src');video.load();
}
function tune(i,dir=1){
  if(!on||!chans.length)return;
  idx=(i+chans.length)%chans.length;store.set('idx',idx);
  const c=chans[idx];
  stopStream();staticOn();showMsg('');showOSD(c);updateDial();markCur();
  const fail=why=>{
    if(chans[idx]!==c)return;
    dead.add(c.url);renderListMarks();track('playback_error',{channel_name:c.name,reason:String(why).slice(0,40)});
    if($('skip').checked&&deadRun<25){deadRun++;showMsg('रुकावट के लिए खेद है\nSorry for the interruption');tuneTimer=setTimeout(()=>tune(idx+dir,dir),700)}
    else{deadRun=0;showMsg('रुकावट के लिए खेद है\nSorry for the interruption');setStatus(c.name+': '+why)}
  };
  failCur=why=>{if(video.getAttribute('src')===c.url)fail(why)};
  tuneTimer=setTimeout(()=>fail('timed out'),TUNE_TIMEOUT);
  const native=video.canPlayType('application/vnd.apple.mpegurl');
  const isHls=/\.m3u8?(\?|$)/i.test(c.url)||!/\.(mp4|webm|ogg)(\?|$)/i.test(c.url);
  if(isHls&&window.Hls&&Hls.isSupported()&&!native){
    hls=new Hls({manifestLoadingTimeOut:8000,fragLoadingTimeOut:10000,maxBufferLength:20});
    hls.on(Hls.Events.ERROR,(e,d)=>{if(d.fatal)fail(d.details||'stream error')});
    hls.loadSource(c.url);hls.attachMedia(video);
  }else{video.src=c.url}
  video.play().catch(()=>{});
  setStatus('Tuning '+c.name+'...');
  updateFav();
  if(!deadRun)track('channel_select',{channel_name:c.name,band});
}
video.addEventListener('playing',()=>{clearTimeout(tuneTimer);deadRun=0;staticOff();showMsg('');const c=chans[idx];if(c){dead.delete(c.url);setStatus('Now showing: '+c.name);if(lastPlayed!==c.url){lastPlayed=c.url;track('playback_start',{channel_name:c.name,band})}}});
video.addEventListener('waiting',()=>{if(on)staticOn()});
video.addEventListener('error',()=>{if(on&&!hls&&failCur){clearTimeout(tuneTimer);failCur('cannot play this stream')}});

/* ---------- power ---------- */
async function power(){
  on=!on;$('led').classList.toggle('on',on);track(on?'tv_power_on':'tv_power_off',{});
  clearInterval(watchTimer);if(on)watchTimer=setInterval(()=>{if(!video.paused&&video.readyState>2&&!document.hidden)track('watch_progress',{seconds:60,channel_name:(chans[idx]||{}).name,band})},60000);
  if(on){
    initAudio();if(audio&&audio.state==='suspended')audio.resume();
    screen.classList.remove('off');screen.classList.add('boot');setTimeout(()=>screen.classList.remove('boot'),600);
    staticOn();
    if(!all.length&&!(await loadPlaylist()))return;
    tune(idx);
  }else{
    stopStream();staticOff();showMsg('');osd.classList.add('hide');
    screen.classList.add('off');screen.style.animation='none';void screen.offsetWidth;screen.style.animation='';
    setStatus('Off. Press Power to watch.');
  }
}

/* ---------- UI ---------- */
function setStatus(t){$('status').textContent=t}
function showMsg(t){msg.textContent=t}
function showOSD(c){
  $('osdNum').textContent=String(idx+1).padStart(3,'0');$('osdName').textContent=c.name;$('osdGrp').textContent=band==='All'?c.bands.join(' / '):band;
  osd.classList.remove('hide');clearTimeout(osdTimer);osdTimer=setTimeout(()=>osd.classList.add('hide'),3500);
}
function updateDial(){const a=chans.length>1?-140+280*idx/(chans.length-1):0;$('needle').style.transform=`rotate(${a}deg)`}
function renderList(){
  const q=$('q').value.trim().toLowerCase();
  const rows=[];chans.forEach((c,i)=>{if(!q||c.name.toLowerCase().includes(q))rows.push(i)});
  $('list').innerHTML=rows.slice(0,600).map(i=>{const c=chans[i];return `<li><button data-i="${i}" class="${i===idx?'cur':''}"><span class="n">${i+1}</span>${c.logo?`<img alt="" loading="lazy" referrerpolicy="no-referrer" src="${esc(c.logo)}" onerror="this.style.visibility='hidden'">`:'<span></span>'}<span class="t${dead.has(c.url)?' bad':''}">${esc(c.name)}</span></button><button class="star" data-fav="${i}" aria-label="${isFav(c)?'Remove from':'Add to'} favourites: ${esc(c.name)}" aria-pressed="${isFav(c)}">${isFav(c)?'&#9733;':'&#9734;'}</button></li>`}).join('')
    +(rows.length>600?`<li class="status" style="padding:10px">Showing 600 of ${rows.length.toLocaleString()}. Search to narrow down.</li>`:'')
    +(!rows.length?'<li class="status" style="padding:10px">No channels match.</li>':'');
}
function renderListMarks(){if($('guide').classList.contains('open'))renderList()}
function markCur(){if($('guide').classList.contains('open'))renderList()}
function openGuide(){$('guide').classList.add('open');renderList();$('q').focus();const cur=$('list').querySelector('.cur');if(cur)cur.scrollIntoView({block:'center'})}
function closeGuide(){$('guide').classList.remove('open');$('guideBtn').focus()}

function updateFav(){const c=chans[idx],f=c&&isFav(c);$('fav').setAttribute('aria-pressed',!!f);$('fav').innerHTML=(f?'&#9733;':'&#9734;')+' Favourite'}
function toggleFav(c){if(!c)return;const k=norm(c.name);const adding=!favs.has(k);adding?favs.add(k):favs.delete(k);store.set('favs',[...favs]);
  track(adding?'favorite_add':'favorite_remove',{channel_name:c.name});const keep=chans[idx];buildBandsKeep(keep);updateFav();setStatus((adding?'Saved ':'Removed ')+c.name+(adding?' to Favourites':' from Favourites'))}
function buildBandsKeep(keep){const b=band;buildBands();const list=b==='Favourites'&&!all.some(isFav)?'All':b;setBand(list,0);const i=keep?chans.indexOf(keep):-1;if(i>-1)idx=i;renderList()}
$('fav').onclick=()=>{if(chans[idx])toggleFav(chans[idx])};
/* ---------- full screen ----------
   Fullscreens the whole screen element so scanlines, OSD and static stay. Phones that can't fullscreen
   an element (iPhone Safari) fall back to the native video player, which drops the retro overlay. */
const scr=$('screen'),fsBar=$('fsBar');let fsHide=null;
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
const canElFs=!!(scr.requestFullscreen||scr.webkitRequestFullscreen);
function showFsBar(){scr.classList.add('fs-show');clearTimeout(fsHide);fsHide=setTimeout(()=>scr.classList.remove('fs-show'),3000)}
async function toggleFull(){
  if(fsEl()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
  try{
    if(canElFs){await (scr.requestFullscreen||scr.webkitRequestFullscreen).call(scr);
      try{await screen.orientation.lock('landscape')}catch(e){}}
    else if(video.webkitEnterFullscreen&&video.readyState>0){video.webkitEnterFullscreen()}
    else{setStatus(on?'Full screen works once a channel is playing.':'Press Power first, then go full screen.');return}
    track('fullscreen_enter',{channel_name:(chans[idx]||{}).name||'',band});
  }catch(e){setStatus('Full screen is not available in this browser.')}
}
const onFsChange=()=>{const f=!!fsEl();scr.classList.toggle('is-fs',f);$('fsBtn').setAttribute('aria-pressed',f);if(f)showFsBar();else{try{screen.orientation.unlock()}catch(e){}}};
document.addEventListener('fullscreenchange',onFsChange);document.addEventListener('webkitfullscreenchange',onFsChange);
$('fsBtn').onclick=toggleFull;$('fsExit').onclick=e=>{e.stopPropagation();toggleFull()};
$('fsUp').onclick=e=>{e.stopPropagation();deadRun=0;tune(idx+1,1);showFsBar()};
$('fsDown').onclick=e=>{e.stopPropagation();deadRun=0;tune(idx-1,-1);showFsBar()};
scr.addEventListener('dblclick',toggleFull);
scr.addEventListener('pointermove',()=>{if(fsEl())showFsBar()});
scr.addEventListener('click',()=>{if(fsEl())showFsBar()});
/* swipe up/down in full screen changes channel */
let sy=null;scr.addEventListener('touchstart',e=>{if(fsEl())sy=e.touches[0].clientY},{passive:true});
scr.addEventListener('touchend',e=>{if(sy===null)return;const d=e.changedTouches[0].clientY-sy;sy=null;if(Math.abs(d)>60){deadRun=0;d<0?tune(idx+1,1):tune(idx-1,-1);showFsBar()}},{passive:true});
$('power').onclick=power;
$('up').onclick=()=>{deadRun=0;tune(idx+1,1)};
$('down').onclick=()=>{deadRun=0;tune(idx-1,-1)};
$('band').onchange=e=>{setBand(e.target.value,0);deadRun=0;track('band_change',{band:e.target.value});tune(0)};
$('vol').oninput=e=>{video.volume=+e.target.value;video.muted=false;store.set('vol',video.volume)};
$('skip').onchange=e=>store.set('skip',e.target.checked);
$('guideBtn').onclick=()=>{openGuide();track('guide_open',{})};$('closeGuide').onclick=closeGuide;
$('guide').onclick=e=>{if(e.target.id==='guide')closeGuide()};
let qTimer=null;$('q').oninput=()=>{renderList();clearTimeout(qTimer);qTimer=setTimeout(()=>{const t=$('q').value.trim();if(t.length>1)track('search',{search_term:t.toLowerCase(),results:$('list').querySelectorAll('button[data-i]').length})},1200)};
$('list').onclick=e=>{const s=e.target.closest('button[data-fav]');if(s){toggleFav(chans[+s.dataset.fav]);renderList();return}const b=e.target.closest('button[data-i]');if(!b)return;deadRun=0;if(!on)power().then(()=>tune(+b.dataset.i));else tune(+b.dataset.i);closeGuide()};

/* dial: tap left half = down, right half = up; drag rotates through channels */
let drag=null;
$('dial').addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,moved:0};e.currentTarget.setPointerCapture(e.pointerId)});
$('dial').addEventListener('pointermove',e=>{if(!drag)return;const d=(e.clientX-drag.x)-(e.clientY-drag.y);if(Math.abs(d)>28){drag.moved=1;drag.x=e.clientX;drag.y=e.clientY;deadRun=0;tune(idx+(d>0?1:-1),d>0?1:-1)}});
$('dial').addEventListener('pointerup',e=>{if(drag&&!drag.moved){const r=e.currentTarget.getBoundingClientRect();const up=e.clientX>r.left+r.width/2;deadRun=0;tune(idx+(up?1:-1),up?1:-1)}drag=null});
$('dial').addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();tune(idx+1,1)}if(e.key==='ArrowLeft'){e.preventDefault();tune(idx-1,-1)}});

document.addEventListener('keydown',e=>{
  if(e.target.matches('input,select'))return;
  if($('guide').classList.contains('open')){if(e.key==='Escape')closeGuide();return}
  const k=e.key.toLowerCase();
  if(k==='arrowup'){e.preventDefault();deadRun=0;tune(idx+1,1)}
  else if(k==='arrowdown'){e.preventDefault();deadRun=0;tune(idx-1,-1)}
  else if(k==='g')openGuide();
  else if(k==='s'&&chans[idx])toggleFav(chans[idx]);
  else if(k==='f')toggleFull();
  else if(k==='p')power();
  else if(k==='m'){video.muted=!video.muted;setStatus(video.muted?'Muted':'Sound on')}
  else if(k==='r'&&chans.length){deadRun=0;tune(Math.random()*chans.length|0)}
});
}
