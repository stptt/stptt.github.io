'use strict';
// Иллюстрации не получают ни фотографий, ни данных заказа.
(() => {
  const hero=$('.hero'),nav=$('#nav'),toggle=$('.burger');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const skies=$$('.sky'), pause=$('#pause-art'), score=$('#score'), sound=$('#music-toggle');
  const art=[
    {word:'любимых', sample:1, track:'warm'},
    {word:'друзей', sample:2, track:'pop'},
    {word:'родных', sample:0, track:'cinema'},
    {word:'двоих', sample:1, track:'warm'}
  ];
  const interval=7000, bars=$$('.bars i');
  let count=4,pitch=$('.pitch').dataset,index=0,paused=reduce.matches,inView=true,blocked=false,cycle,progress;
  const icon=(button,name)=>button.querySelector('use').setAttribute('href','#'+name);
  const control=(button,state,label,shape)=>{
    button.setAttribute('aria-pressed',String(state));
    button.setAttribute('aria-label',label);
    button.title=label;icon(button,shape);
  };
  function updateSound(){
    const on=!score.paused;
    control(sound,on,on?'Со звуком. Выключить музыку':'Без звука. Включить музыку',on?'volume-on':'volume-off');
    sound.querySelector('span').textContent=on?'Со звуком':'Без звука';
  }
  score.volume=.45;
  for (const event of ['play','pause','error','emptied']) score.addEventListener(event,updateSound);
  sound.onclick=()=>{if(score.paused)score.play().catch(updateSound);else score.pause()};
  function sync(){
    const visible=inView&&!blocked&&!document.hidden;
    const run=visible&&!paused;
    if(!visible)score.pause();
    hero.classList.toggle('still',!run);
    window.BlizheAir?.setActive(run);
    const label=pause.querySelector('span');
    label.hidden=count!==1;
    label.textContent=paused?'Включить анимацию':'Остановить анимацию';
    const what=count===1?'анимацию':'смену обложек';
    control(pause,paused,count===1?label.textContent:(paused?'Запустить ':'Остановить ')+what,paused?'play':'pause');
    clearTimeout(cycle);
    progress?.cancel();
    bars.forEach((bar,i)=>bar.classList.toggle('filled',i<index||(!run&&i===index)));
    $('#count-art').setAttribute('aria-live',run?'off':'polite');
    if(run&&count>1){
      progress=bars[index].animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:interval,fill:'forwards'});
      cycle=setTimeout(()=>switchArt(1,true),interval);
    }
  }
  function switchArt(direction,automatic=false,reset=false){
    if(!reset&&count===1)return;
    const audible=!score.paused;
    const previous=skies[index];
    index=reset?Number(pitch.scene):(index+direction+count)%count;
    const {sample,track}=art[index],word=count===1?pitch.word:art[index].word;
    hero.dataset.scene=index;
    skies.forEach((sky,i)=>sky.classList.toggle('is-current',index===i));
    // A circular opening starts at the lens, keeping the copy and controls still.
    for(const layer of skies) for(const a of layer.getAnimations())a.cancel();
    if(!reset&&!reduce.matches&&!paused){
      const origin=hero.clientWidth<=780?'45% 42%':'64% 46%';
      previous.animate([{opacity:1},{opacity:1}],{duration:850});
      skies[index].animate([
        {clipPath:'circle(0% at '+origin+')',opacity:.88,zIndex:1},
        {clipPath:'circle(108% at '+origin+')',opacity:1,zIndex:1}
      ],{duration:880,easing:'cubic-bezier(.48,.04,.22,1)'});
    }
    window.BlizheAir?.setScene(index===3?1:index);
    $('#count-art').textContent=String(index+1).padStart(2,'0');
    $('.cover [data-watch]').dataset.watch=sample;
    const ink=$('.script em');
    ink.textContent=word;
    hero.setAttribute('aria-label',pitch.lead+' '+word);
    if(!reset&&!reduce.matches&&!paused) ink.animate([
      {opacity:0,transform:'translateY(12px) rotate(2deg)'},
      {opacity:1,transform:'translateY(0)'}
    ],{duration:550,easing:'cubic-bezier(.21,.75,.23,1)'});
    // Do not cut off a track after seven seconds while someone is listening.
    if(!automatic||!audible){
      score.src='/blizhe/demos/music-'+track+'.mp3';
      if(audible)score.play().catch(updateSound);
    }
    sync();
  }
  document.addEventListener('giftchange',({detail})=>{
    stopCard();
    pitch=detail.pitch;
    count=detail.page==='home'?4:detail.page==='photo'?3:1;
    $('.cover h1').firstChild.nodeValue=pitch.lead+' ';
    $('.frames').hidden=count===1;
    sound.hidden=count===1;
    bars.forEach((bar,i)=>bar.hidden=i>=count);
    $('.bars').style.setProperty('--frames',count);
    $('.bars + span').textContent=String(count).padStart(2,'0');
    switchArt(0,false,true);
    if(!reduce.matches&&!paused&&detail.animate){
      $('.pitch:not([hidden])').animate([{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'ease-out'});
    }
  });
  pause.onclick=()=>{paused=!paused;sync()};
  $('#prev').onclick=()=>switchArt(-1);
  $('#next-scene').onclick=()=>switchArt(1);
  let swipe;
  hero.addEventListener('touchstart',e=>{
    swipe=e.touches.length===1 && !e.target.closest('a,button,nav') ? e.touches[0] : null;
  },{passive:true});
  hero.addEventListener('touchend',e=>{
    if(!swipe)return;
    const p=e.changedTouches[0],dx=p.clientX-swipe.clientX,dy=p.clientY-swipe.clientY;
    if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.8)switchArt(dx<0?1:-1);
    swipe=null;
  },{passive:true});
  reduce.addEventListener('change',e=>{paused=e.matches;sync();stopCard()});
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync()}).observe(hero);
  const modal=new MutationObserver(()=>{
    blocked=!!$('dialog[open]');
    if(blocked)stopCard();
    sync();
  });
  $$('dialog').forEach(d=>modal.observe(d,{attributes:true,attributeFilter:['open']}));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCard();sync()});
  updateSound();sync();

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
  // Reveal once; form controls and all content remain visible when JS is disabled.
  const reveal=new IntersectionObserver(items=>{
    for(const item of items)if(item.isIntersecting){
      const el=item.target;
      if(!reduce.matches&&el.getBoundingClientRect().top>0){
        el.classList.add('entered');
        el.addEventListener('animationend',e=>{if(e.target===el)el.classList.remove('entered')},{once:true});
      }
      reveal.unobserve(el);
    }
  },{rootMargin:'0px 0px -3%'});
  $$('.sectionhead,#gifts .cards button,.making,.pricing h2,.formats,#faq').forEach(el=>reveal.observe(el));
})();
