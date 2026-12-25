'use strict';

// Public, local-only player. The editor owns the blob URLs and can reuse them after cleanup.
window.startCardPreview = function startCardPreview(container, opts) {
  const local = url => typeof url === 'string' && url.startsWith('blob:');
  const photos = opts.photos.filter(local);
  if (!photos.length) throw new Error('Выберите фотографии для видеооткрытки.');
  const seconds = [15,30,60].includes(Number(opts.seconds)) ? Number(opts.seconds) : 15;
  const tall = opts.frame === 'tall';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const theme = opts.theme !== 'none' && /^[a-z]+$/.test(opts.theme || '') ? opts.theme : '';
  const style = ['warm','pop','cinema'].includes(opts.style) ? opts.style : 'warm';
  const events = new AbortController();
  const listen = (node, type, fn) => node.addEventListener(type,fn,{signal:events.signal});

  // Mirror the three five-second animation slots and photo order of the studio timeline.
  const take = theme ? (seconds === 15 ? 2 : 5) : 0;
  const count = theme ? Math.max(photos.length, {15:3,30:5,60:12}[seconds]) : seconds / 3.75;
  const cuts = count === 3 ? [1,2,2] : [.2,.54,.8].map(p=>Math.round(count*p));
  const frames = [];
  let cursor = 0;
  for(let i=0;i<count;i++){
    const title = i===0 ? opts.name : i===count-1 ? opts.end : i===Math.floor(count/2) ? opts.phrase : '';
    const byline = i===0 ? opts.eventLabel : i===count-1 ? opts.sign : '';
    frames.push({at:cursor, photo:photos[i%photos.length], title, byline});
    cursor += (seconds-3*take)/count;
    if(take) cuts.forEach((cut,j)=>{
      if(cut===i+1){
        frames.push({at:cursor, clip:j*5+(5-take)/2});
        cursor += take;
      }
    });
  }

  const root = document.createElement('div');
  root.className = 'card-preview'+(tall?' portrait':'');
  root.innerHTML = `
    <style>
      .card-preview{width:100%;max-width:102svh;margin:1.2rem auto;color:#fff;background:#132b51;border-radius:18px;overflow:hidden}
      .card-preview.portrait{max-width:min(100%,max(250px,35svh))}
      .card-preview .screen{display:block;position:relative;width:100%;aspect-ratio:16/9;isolation:isolate;overflow:hidden;border-radius:0;container-type:inline-size;background:#142947}
      .card-preview.portrait .screen{aspect-ratio:9/16}
      .card-preview .screen:active,.card-preview button:active{transform:none}
      .card-preview .screen img,.card-preview .screen video{position:absolute;inset:0;width:100%;height:100%;max-height:none!important;object-fit:contain;margin:0!important;border-radius:0!important}
      .card-preview .screen .wash{filter:blur(16px) brightness(.56);transform:scale(1.12);object-fit:cover}
      .card-preview .screen video{object-fit:cover;opacity:0}
      .card-preview .screen.cut video{opacity:1}
      .card-preview .badge{position:absolute;left:4%;top:6%;background:#0d1d37b0;color:white;padding:.36em .75em;border-radius:2em;font:540 clamp(10px,2.4cqw,13px)/1.3 Onest,sans-serif}
      .card-preview .words{position:absolute;inset:auto 0 0;padding:12% 5% 5%;text-align:center;background:linear-gradient(transparent,#061630da);overflow-wrap:anywhere;text-wrap:balance;text-shadow:0 1px 4px #081637b0}
      .card-preview .words b{display:block;font:600 5.1cqw/1.06 Onest,sans-serif;letter-spacing:-.04em}
      .card-preview .words small{display:block;font:520 3.2cqw/1.28 Onest,sans-serif;color:#ffdf78;margin-top:.35em}
      .card-preview.portrait .words{padding:25% 6% 11%}
      .card-preview.portrait .words b{font-size:8.5cqw}.card-preview.portrait .words small{font-size:5.6cqw}
      .card-preview .timeline{height:3px;background:#fff2}
      .card-preview .timeline div{height:100%;background:#ffdf78;transform-origin:left}
      .card-preview .controls{display:flex;align-items:center;gap:1px;justify-content:center;flex-wrap:wrap;padding:5px;font:500 12px/1 Onest,sans-serif;font-variant-numeric:tabular-nums}
      .card-preview .controls span{flex:auto;text-align:center;white-space:nowrap}
      .card-preview .controls button{display:grid;place-items:center;width:40px;height:40px;color:white;border-radius:50%;padding:0}
      .card-preview .controls button:hover{background:#ffffff25}
      .card-preview button:focus-visible{outline:2px solid #ffdf78;outline-offset:-4px}
      .card-preview svg{height:20px;width:20px}
      .card-preview .overlay{display:grid;place-items:center;position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);background:#ffffffed;color:#143561;width:46px;height:46px;border-radius:50%}
      .card-preview .overlay[hidden],.card-preview .words[hidden]{display:none}
    </style>
    <button type="button" class="screen">
      <img class="wash" alt=""><img class="photo" alt=""><video muted playsinline preload="auto" aria-hidden="true"></video>
      <span class="badge">Ближе · Пример</span>
      <span class="words"><b></b><small></small></span>
      <span class="overlay"><svg aria-hidden="true"><use href="#play"></use></svg></span>
    </button>
    <div class="timeline"><div></div></div>
    <div class="controls">
      <button type="button" class="toggle"><svg aria-hidden="true"><use href="#play"></use></svg></button>
      <button type="button" class="restart" aria-label="Смотреть сначала" title="Смотреть сначала"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/></svg></button>
      <span aria-live="off"></span>
      <button type="button" class="sound"><svg aria-hidden="true"><use href="#volume-on"></use></svg></button>
    </div>`;
  container.replaceChildren(root);
  const get = selector => root.querySelector(selector);
  const screen = get('.screen'), film = get('video'), words = get('.words');
  const music = new Audio('/blizhe/demos/music-'+style+'.mp3');
  const voice = local(opts.voiceUrl) ? new Audio(opts.voiceUrl) : null;
  const tracks = voice ? [music, voice] : [music];
  const media = [...tracks,film];
  music.loop=true;
  music.volume=voice?.17:.65;
  film.muted=true;
  if(theme) film.src='/blizhe/demos/scene-'+theme+'.mp4';
  listen(film,'error',()=>screen.classList.remove('cut'));

  let time=0, epoch=0, raf=0, current=null, playing=false, closed=false, muted=false;
  const stamp=t=>'0'+Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  const label=(button,text)=>{button.title=text;button.setAttribute('aria-label',text)};
  function controls(){
    const state=playing?'Пауза':time>=seconds?'Повторить':'Смотреть';
    label(screen,state);label(get('.toggle'),state);
    get('.overlay').hidden=playing;
    get('.toggle use').setAttribute('href',playing?'#pause':'#play');
    label(get('.sound'),muted?'Включить звук':'Выключить звук');
    get('.sound use').setAttribute('href',muted?'#volume-off':'#volume-on');
  }
  function show(){
    const part=frames.find((f,i)=>!frames[i+1] || time<frames[i+1].at);
    if(part!==current){
      current=part;
      film.pause();
      screen.classList.toggle('cut',!part.photo&&!film.error);
      if(part.photo){
        get('.photo').src=get('.wash').src=part.photo;
      }else if(!film.error){
        film.currentTime=part.clip+time-part.at;
        if(playing)film.play().catch(()=>{if(current===part&&playing)screen.classList.remove('cut')});
      }
      words.hidden=!part.title&&!part.byline;
      get('.words b').textContent=part.title||'';
      get('.words small').textContent=part.byline||'';
      if(!words.hidden&&!reduced.matches)words.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:400});
    }
    get('.timeline div').style.transform='scaleX('+time/seconds+')';
    const clock=get('.controls span'), text=stamp(time)+' / '+stamp(seconds);
    if(clock.textContent!==text)clock.textContent=text;
  }
  function pause(){
    playing=false;cancelAnimationFrame(raf);media.forEach(m=>m.pause());controls();
  }
  function tick(){
    if(!playing||closed)return;
    time=Math.min(seconds,(performance.now()-epoch)/1000);
    show();
    if(time>=seconds)pause();
    else raf=requestAnimationFrame(tick);
  }
  function audio(){
    for(const track of tracks){
      track.pause();
      if(muted||!playing)continue;
      if(track===voice && time>=track.duration)continue;
      track.currentTime=track===music ? time%15 : time;
      track.play().catch(e=>{
        if(!closed && e.name==='NotAllowedError' && playing){muted=true;audio();controls()}
      });
    }
  }
  function play(restart=false){
    if(playing)pause();
    if(restart||time>=seconds)time=0;
    current=null;playing=true;epoch=performance.now()-time*1000;
    controls();audio();tick();
  }
  const toggle=()=>playing?pause():play();
  listen(screen,'click',toggle);
  listen(get('.toggle'),'click',toggle);
  listen(get('.restart'),'click',()=>play(true));
  listen(get('.sound'),'click',()=>{muted=!muted;audio();controls()});
  listen(document,'visibilitychange',()=>{if(document.hidden)pause()});
  listen(reduced,'change',()=>{if(reduced.matches)pause()});
  if(reduced.matches){controls();show()}else play();
  return ()=>{
    if(closed)return;
    closed=true;events.abort();pause();
    media.forEach(m=>{m.removeAttribute('src');m.load()});
    root.remove();
  };
};
