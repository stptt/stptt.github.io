'use strict';
// Each page has its own triptych. The person being celebrated stays selected across pages.
(() => {
  const hero=$('.hero'),nav=$('#nav'),toggle=$('.burger');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const skies=$$('.sky'),pause=$('#pause-art'),score=$('#score'),sound=$('#music-toggle');
  const tiles=$$('.strip button'),status=$('.scene-status'),edge=$('.turn-edge');
  const art=[
    {word:'любимых',sample:1,track:'warm'},
    {word:'друзей',sample:2,track:'pop'},
    {word:'родных',sample:0,track:'cinema'}
  ];
  const artPath=new URL('./art/',document.currentScript.src);
  const interval=7000;
  let outgoing=null;
  function atmosphere(){
    const key=skies[index].dataset.art;
    hero.dataset.art=key;
    // Light, birds and snow follow the illustration, not the order in the carousel.
    const scene=key==='listen'||key==='clip-love'?3:
      ['home-love','photo-love','summer'].includes(key)?0:
      key==='winter'||key==='clip-family'?2:1;
    window.BlizheAir?.setScene(scene);
  }
  function clearOutgoing(){
    if(!outgoing)return;
    outgoing.remove();
    outgoing=null;
  }
  function loadCovers(keys,animate){
    const filenames=pitch.coverFiles?.split(' ');
    const current=skies[index];
    const old=current?.querySelector('img');
    if(current)settle();
    if(animate&&old?.naturalWidth&&inView){
      // Hold the last decoded frame across the network request, even on a slow link.
      outgoing=old.cloneNode();
      outgoing.className='outgoing';
      outgoing.style.objectPosition=getComputedStyle(old).objectPosition;
      outgoing.style.width=getComputedStyle(old).width;
      edge.before(outgoing);
    }
    const active=index<0?Number(pitch.scene):index;
    for(let offset=0;offset<skies.length;offset++){
      const i=(active+offset)%skies.length;
      const img=skies[i].querySelector('img'),thumb=tiles[i].querySelector('img');
      const url=new URL(filenames?.[i]||keys[i]+'.webp',artPath).href;
      skies[i].dataset.art=keys[i];
      img.fetchPriority=i===active?'high':'low';
      if(img.src!==url)img.src=url;
      if(thumb.src!==url)thumb.src=url;
    }
    if(!outgoing)return;
    const layer=outgoing;
    const cleanup=()=>{if(layer===outgoing)clearOutgoing()};
    current.querySelector('img').decode().then(()=>{
      if(layer!==outgoing)return;
      if(reduce.matches||paused||!inView){cleanup();return}
      const flip=peel(layer,1,565);
      flip.finished.then(cleanup,cleanup);
    },cleanup);
  }
  const ease='cubic-bezier(.23,1,.32,1)';
  const ink=$('.script em'),line=$('.script .line'),heart=$('.script .lovemark path');
  let pitch,index=-1,paused=reduce.matches,inView=true,blocked=false,hover=false;
  let cycle,progress,end,remaining=interval;
  const icon=(button,name)=>button.querySelector('use').setAttribute('href','#'+name);
  function control(button,state,label,shape){
    button.setAttribute('aria-pressed',String(state));
    button.setAttribute('aria-label',label);
    button.title=label;
    icon(button,shape);
  }
  function updateSound(){
    const on=!score.paused;
    control(sound,on,on?'Со звуком. Выключить музыку':'Без звука. Включить музыку',on?'volume-on':'volume-off');
    sound.querySelector('span').textContent=on?'Со звуком':'Без звука';
  }
  score.volume=.45;
  for(const event of ['play','pause','error','emptied'])score.addEventListener(event,updateSound);
  sound.onclick=()=>{if(score.paused)score.play().catch(updateSound);else score.pause()};

  // Keep one clock through menu navigation. Suspend both it and the visible progress.
  function resetClock(){
    clearTimeout(cycle);
    cycle=null;
    remaining=interval;
    progress?.cancel();
    progress=null;
  }
  function sync(){
    if(index<0)return;
    const visible=inView&&!blocked&&!document.hidden;
    const run=visible&&!paused&&!hover;
    if(!visible)score.pause();
    hero.classList.toggle('still',!run);
    window.BlizheAir?.setActive(run);
    control(pause,paused,paused?'Запустить смену обложек':'Остановить смену обложек',paused?'play':'pause');
    status.setAttribute('aria-live',run?'off':'polite');
    if(!run&&cycle){
      clearTimeout(cycle);
      cycle=null;
      remaining=Math.max(0,end-performance.now());
      progress?.pause();
    }
    if(run&&!cycle){
      end=performance.now()+remaining;
      cycle=setTimeout(()=>choose((index+1)%art.length,1,true),remaining);
      if(!progress&&!reduce.matches){
        progress=tiles[index].querySelector('i').animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:interval,fill:'forwards'});
      }else progress?.play();
    }
  }

  // Two cuts in register, like the two sides of a torn sheet of watercolour paper.
  function cut(fromRight,finish,paper){
    const points=[],anchor=fromRight?'0%':'100%';
    for(let n=0;n<=96;n++){
      const y=n/96;
      const tooth=Math.sin(n*13.77)*.36+Math.cos(n*8.25)*.28+Math.sin(n*2.17)*.12;
      const x=(finish?-13:113)+(y-.5)*18+tooth+(paper?1.05+.39*Math.cos(n*2.7):0);
      points.push((fromRight?x:100-x).toFixed(2)+'% '+(y*100).toFixed(2)+'%');
    }
    return 'polygon('+anchor+' 0%,'+points.join(',')+','+anchor+' 100%)';
  }
  const turns=[false,true].map(dir=>[false,true].map(paper=>[false,true].map(finish=>({
    clipPath:cut(dir,finish,paper),opacity:1,zIndex:paper?1:2
  }))));
  const cancel=el=>el.getAnimations().forEach(a=>a.cancel());
  function settle(){
    clearOutgoing();
    for(const el of [...skies,edge,ink,line,heart])cancel(el);
  }
  function peel(previous,dir,duration){
    const frames=turns[dir>0?1:0];
    const opts={duration,easing:'cubic-bezier(.55,.04,.23,1)'};
    edge.animate(frames[1],opts);
    return previous.animate(frames[0],opts);
  }
  function turn(previous,dir,auto){
    const duration=auto?900:610;
    peel(previous,dir,duration);
    ink.animate([{clipPath:'inset(-35% 112% -35% -14%)'},{clipPath:'inset(-35% -15% -35% -14%)'}],
      {duration:duration*.78,easing:'cubic-bezier(.4,0,.15,1)'});
    line.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{delay:duration*.48,duration:duration*.49,easing:ease,fill:'backwards'});
    heart.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{delay:duration*.58,duration:duration*.61,easing:ease,fill:'backwards'});
  }
  function choose(next,dir,automatic=false,instant=false){
    if(next===index)return;
    resetClock();
    const previous=skies[index];
    if(previous)settle();
    index=next;
    const {sample,track,word}=art[index];
    hero.dataset.scene=index;
    for(let i=0;i<art.length;i++){
      skies[i].classList.toggle('is-current',i===index);
      tiles[i].setAttribute('aria-pressed',String(i===index));
    }
    ink.textContent=word;
    hero.setAttribute('aria-label',pitch.lead+' '+word);
    status.textContent='Обложка '+(index+1)+' из '+art.length+'. Для '+word;
    $('.cover [data-watch]').dataset.watch=sample;
    if(previous&&!reduce.matches&&!paused&&!instant)turn(previous,dir,automatic);
    atmosphere();
    // Automatic changes never interrupt the track the visitor is listening to.
    if(!automatic||score.paused){
      const audible=!score.paused;
      score.src='/blizhe/demos/music-'+track+'.mp3';
      if(audible)score.play().catch(updateSound);
    }
    sync();
  }
  document.addEventListener('giftchange',({detail})=>{
    stopCard();
    pitch=detail.pitch;
    const lead=$('.cover .lead');
    lead.textContent=pitch.lead+' ';
    sound.hidden=!['home','photo'].includes(detail.page);
    const animate=detail.animate&&!reduce.matches&&!paused;
    loadCovers(pitch.covers.split(' '),animate);
    if(index<0)choose(Number(pitch.scene),1,false,true);
    else{
      hero.setAttribute('aria-label',pitch.lead+' '+art[index].word);
      atmosphere();
      resetClock();
      sync();
      if(animate){
        for(const el of [lead,$('.pitch:not([hidden])')]){
          cancel(el);
          el.animate([{opacity:.15,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:245,easing:ease});
        }
      }
    }
  });
  pause.onclick=()=>{paused=!paused;if(paused)settle();sync()};
  const step=(dir,key=false)=>choose((index+dir+art.length)%art.length,dir,false,key);
  $('#prev').onclick=e=>step(-1,e.detail===0);
  $('#next-scene').onclick=e=>step(1,e.detail===0);
  tiles.forEach((tile,i)=>tile.onclick=e=>choose(i,i>index?1:-1,false,e.detail===0));
  $('.frames').addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    const dir=e.key==='ArrowLeft'?-1:1;
    const next=e.key==='Home'?0:e.key==='End'?art.length-1:(index+dir+art.length)%art.length;
    choose(next,dir,false,true);
    tiles[index].focus({preventScroll:true});
  });
  hero.addEventListener('focusin',e=>{
    if(e.target!==pause&&e.target.matches('a:focus-visible,button:focus-visible')){
      paused=true;sync();
    }
  });
  const tray=$('.frames');
  tray.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;sync()}});
  tray.addEventListener('pointerleave',()=>{hover=false;sync()});
  let swipe;
  hero.addEventListener('touchstart',e=>{
    swipe=e.touches.length===1&&!e.target.closest('a,button,nav')?e.touches[0]:null;
  },{passive:true});
  hero.addEventListener('touchcancel',()=>{swipe=null},{passive:true});
  hero.addEventListener('touchend',e=>{
    if(!swipe)return;
    const p=e.changedTouches[0],dx=p.clientX-swipe.clientX,dy=p.clientY-swipe.clientY;
    if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.8)step(dx<0?1:-1);
    swipe=null;
  },{passive:true});
  reduce.addEventListener('change',e=>{paused=e.matches;settle();resetClock();sync();stopCard()});
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync()}).observe(hero);
  const modal=new MutationObserver(()=>{
    blocked=!!$('dialog[open]');
    if(blocked)stopCard();
    sync();
  });
  $$('dialog').forEach(d=>modal.observe(d,{attributes:true,attributeFilter:['open']}));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCard();sync()});
  updateSound();


  function menu(open){
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
    nav.classList.toggle('open',open);
    if(open)nav.querySelector('a').focus({preventScroll:true});
  }
  toggle.onclick=()=>menu(!nav.classList.contains('open'));
  document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu(false)});
  document.addEventListener('focusin',e=>{if(!e.target.closest('.mast'))menu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);toggle.focus()}
  });
  matchMedia('(max-width:780px)').addEventListener('change',()=>menu(false));

  // One silent preview at a time. The full movie only loads on request.
  const reel=$('.reels'),types=$$('.gallery-tabs button'),arrows=$$('.reel-controls button');
  const video=document.createElement('video');
  video.loop=true;video.muted=true;video.playsInline=true;video.preload='none';
  video.setAttribute('aria-hidden','true');
  let card=null,pendingCard=null,delay,cutoff;
  function stopCard(){
    clearTimeout(delay);clearTimeout(cutoff);pendingCard=null;
    if(!card)return;
    card.classList.remove('previewing');card=null;
    video.pause();video.removeAttribute('src');video.load();video.remove();
  }
  const seen=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.target===card&&!e.isIntersecting))stopCard();
  });
  function preview(button,source,theme=false){
    seen.observe(button);
    const leave=()=>{if(button===card||button===pendingCard)stopCard()};
    function start(){
      if(reduce.matches||blocked||document.hidden||navigator.connection?.saveData||(theme&&scene.open))return;
      stopCard();pendingCard=button;
      delay=setTimeout(()=>{
        pendingCard=null;
        if(!button.getClientRects().length)return;
        card=button;
        if(theme)button.querySelector('img').after(video);
        else button.querySelector('span').append(video);
        video.src='/blizhe/demos/previews/'+source+'.mp4';
        video.play().then(()=>{
          if(card===button){
            button.classList.add('previewing');
            cutoff=setTimeout(stopCard,4150);
          }
        }).catch(()=>{if(card===button)stopCard()});
      },150);
    }
    button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')start()});
    button.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&(!theme||!button.matches(':focus-within')))leave()});
    if(theme){
      button.addEventListener('change',start);
      button.addEventListener('focusout',leave);
    }else button.addEventListener('click',stopCard);
  }
  scene.addEventListener('toggle',stopCard);
  form.addEventListener('submit',stopCard);
  $$('#gifts [data-watch]').forEach(b=>preview(b,demos[Number(b.dataset.watch)][0]));
  function edges(){
    arrows[0].disabled=reel.scrollLeft<2;
    arrows[1].disabled=reel.scrollLeft+reel.clientWidth>=reel.scrollWidth-2;
  }
  arrows.forEach((b,i)=>b.onclick=()=>{
    const distance=reel.children[1].offsetLeft-reel.children[0].offsetLeft;
    reel.scrollBy({left:distance*(i?1:-1),behavior:reduce.matches?'instant':'smooth'});
  });
  new ResizeObserver(edges).observe(reel);
  reel.addEventListener('scroll',edges,{passive:true});
  configLoad.then(()=>{
    if(!config){types[1].disabled=true;return}
    for(const [key,title] of config.themes){
      if(key==='none')continue;
      preview(picker.querySelector('input[value="'+key+'"]').parentElement,'scene-'+key,true);
      const b=document.createElement('button');
      b.type='button';b.dataset.theme=key;
      b.innerHTML='<span><i><svg><use href="#play"/></svg></i><b>0:15</b></span><strong></strong>';
      const cover=new Image();
      cover.loading='lazy';cover.alt='';cover.src='/blizhe/demos/scene-'+key+'.webp';
      b.querySelector('span').prepend(cover);
      b.querySelector('strong').textContent=title;
      b.onclick=()=>watchExample(b);preview(b,'scene-'+key);reel.append(b);
    }
    edges();
  });
  types.forEach(b=>b.onclick=()=>Blizhe.open(document.body.dataset.page,b.getAttribute('aria-controls')));
  document.addEventListener('examplechange',({detail})=>{
    const b=types.find(item=>item.getAttribute('aria-controls')===detail);
    stopCard();
    types.forEach(item=>{
      item.setAttribute('aria-pressed',String(item===b));
      document.getElementById(item.getAttribute('aria-controls')).hidden=item!==b;
    });
    edges();
  });
  // The print on top moves to the back of the pile. One tap, one memory.
  const prints=$('.prints'),photos=$$('.prints .print');
  const captions=['Каждое лето мы ехали к морю.','И первым делом звонили маме.','А зимой все собирались у папы.'];
  let top=0;
  function stack(){
    photos.forEach((photo,i)=>{
      const place=(i-top+photos.length)%photos.length;
      photo.dataset.place=place;
      photo.setAttribute('aria-hidden',String(place!==0));
    });
    $('#snapshot').textContent=captions[top];
  }
  stack();
  prints.onclick=e=>{
    const outgoing=photos[top];
    photos.forEach(cancel);
    top=(top+1)%photos.length;
    stack();
    if(!e.detail||reduce.matches||paused)return;
    outgoing.animate([
      {zIndex:4,opacity:1,transform:'translateX(0) rotate(0)'},
      {zIndex:4,opacity:0,transform:'translateX(-12%) rotate(-7deg)'}
    ],{duration:260,easing:ease});
    photos[top].animate([{transform:'rotate(-6deg) translateY(3%)'},{transform:'none'}],{duration:370,easing:ease});
  };


  // Reveal once; form controls and all content remain visible when JS is disabled.
  const reveal=new IntersectionObserver(items=>{
    for(const item of items)if(item.isIntersecting){
      const el=item.target;
      if(!reduce.matches&&el.getBoundingClientRect().top>0){
        el.classList.add('entered');
        el.addEventListener('animationend',function end(e){
          if(e.target!==el||e.pseudoElement)return;
          el.classList.remove('entered');
          el.removeEventListener('animationend',end);
        });
      }
      reveal.unobserve(el);
    }
  },{rootMargin:'0px 0px -3%'});
  $$('.sectionhead,#gifts .cards button,.making,.pricing h2,.formats,#clip-form,#faq').forEach(el=>reveal.observe(el));
})();
