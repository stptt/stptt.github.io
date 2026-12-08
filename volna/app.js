'use strict';
(() => {
  const main = document.querySelector('main');
  const homeMarkup = main.innerHTML;
  const symbols = {
    home:'<path d="m3 11 9-7 9 7M5 10v10h14V10M10 20v-6h4v6"/>',
    street:'<path d="M7 21l3-17m4 0 3 17m-5-3v2m0-7v2m0-7v2"/>',
    passenger:'<rect x="4" y="4" width="16" height="14" rx="3"/><path d="M4 10h16M8 18l-2 3m10-3 2 3M8 14h1m6 0h1"/>',
    driver:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="m4.5 10 5.5 2m4 0 5.5-2M12 14v6"/>',
    eye:'<path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
    breath:'<path d="M2 8h11c4 0 4-5.8.4-5.8M3 12h15c4.7 0 4.7 6.4.4 6.4M2 16h8c3.5 0 3.5 5.2.3 5.2"/>',
    back:'<path d="m14 5-7 7 7 7"/>', pause:'<path d="M9 5v14m6-14v14"/>', exit:'<path d="M9 5H5v14h4m2-7h9m-4-4 4 4-4 4"/>'
  };
  const svg = name => '<svg viewBox="0 0 24 24" aria-hidden="true">'+symbols[name]+'</svg>';
  const escape = value => String(value).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const arrow = '<span class="arrow" aria-hidden="true">→</span>';
  const btn = (label, action, type='soft-button') => '<button type="button" class="'+type+'" data-action="'+action+'">'+escape(label)+(type==='main-button'?arrow:'')+'</button>';
  const option = (label,action,icon='',hint='') => '<button type="button" class="option" data-action="'+action+'">'+(icon?'<span class="option-icon">'+svg(icon)+'</span>':'')+'<span class="option-block">'+escape(label)+(hint?'<span class="sub">'+escape(hint)+'</span>':'')+'</span><span class="direction" aria-hidden="true">›</span></button>';
  const tool = (label,action,icon) => '<button type="button" class="text-button" data-action="'+action+'">'+svg(icon)+escape(label)+'</button>';
  const actions=(buttons,cls='')=>'<div class="actions '+cls+'">'+buttons.join('')+'</div>';
  let token, sequence, index, state;
  const hashFor = page => ['home','help','about'].includes(page)?'#'+page:'#demo';
  const initialPage = () => ({'#help':'help','#about':'about','#demo':'place','#start':'place'}[location.hash]||'home');
  function reset(page) {
    token=Math.random().toString(36).slice(2);
    state={page,place:'',exercise:'',streetSafe:false};
    sequence=[state];index=0;
    history.replaceState({key:token,idx:0},'',hashFor(page));
    render();
  }
  function forward(page,changes={}) {
    if(page===state.page&&!Object.keys(changes).length)return;
    state={...state,...changes,page};sequence=sequence.slice(0,index+1);sequence.push(state);index++;
    history.pushState({key:token,idx:index},'',hashFor(page));render();
  }
  function back(){
    if(index>0){history.back();return}
    reset('home');
  }
  window.addEventListener('popstate',event=>{
    const h=event.state;
    if(h&&h.key===token&&sequence[h.idx]){index=h.idx;state=sequence[index];render()}
    else {reset(h?.key?'home':initialPage())}
  });
  const phase = page => {
    if(['place','driving'].includes(page))return [1,'Обстановка'];
    if(['concern','health'].includes(page))return [2,'Самочувствие'];
    if(['choices','street','objects','objectsMore','breath','check','better','same','worse'].includes(page))return [3,'Твой шаг'];
    return null;
  };
  function progress(page){
    const p=phase(page);if(!p)return '';
    return '<div class="stage-progress"><span class="marks" aria-hidden="true">'+[1,2,3].map(n=>'<i class="'+(n<=p[0]?'current':'')+'"></i>').join('')+'</span>'+p[1]+'</div>';
  }
  function present(page){
    const c=COPY[page];
    let panelActions='',extra='',secondary='';
    switch(page){
      case 'place':
        panelActions=actions(c.choices.slice(0,4).map((text,i)=>option(text,['home-place','street-place','passenger-place','driver-place'][i],['home','street','passenger','driver'][i])),'options')+actions([btn(c.choices[4],'skip-place','text-button')]);break;
      case 'driving':panelActions=actions([btn(c.primary,'parked','main-button')]);break;
      case 'concern':panelActions=actions(c.choices.map((t,i)=>option(t,['health','familiar','unclear'][i])));break;
      case 'health':panelActions=actions([btn(c.choices[0],'choices','main-button'),btn(c.choices[1],'help','text-button')]);break;
      case 'choices':{
        const opts=[option(c.options[0],'objects','eye',c.objectsHint),option(c.options[1],'breath','breath',c.breathHint)];
        if(['street','passenger','parked'].includes(state.place))opts.reverse();
        panelActions=actions(opts,'options choices');break;
      }
      case 'street':panelActions=actions([btn(c.primary,'safe','main-button')]);break;
      case 'objects':case 'objectsMore':case 'breath':
        if(page==='breath'&&state.place==='passenger')extra='<p class="small-note">'+c.passenger+'</p>';
        panelActions=actions([btn(c.primary,page==='objects'?'more':'check','main-button')]);
        secondary='<div class="divider-actions">'+btn('Сменить упражнение','switch','text-button')+'</div>';break;
      case 'check':panelActions=actions(c.choices.map((t,i)=>option(t,['better','same','worse'][i])));break;
      case 'better':panelActions=actions([btn(c.choices[0],'finish','main-button'),btn(c.choices[1],'pause','text-button')]);break;
      case 'same':panelActions=actions([btn(c.choices[0],'switch','main-button'),btn(c.choices[1],'pause'),btn(c.choices[2],'finish','text-button')]);break;
      case 'worse':panelActions=actions([btn(c.choices[0],'switch','main-button'),btn(c.choices[1],'pause'),btn(c.choices[2],'help','text-button')]);break;
      case 'pause':
        extra='<div class="pause-img"><img src="wave.webp" alt=""></div>';
        panelActions=actions([btn(c.choices[0],'back','main-button'),btn(c.choices[1],'finish','text-button')]);break;
      case 'done':panelActions=actions([btn(c.primary,'home','main-button')]);break;
      case 'help':
        extra='<div class="numbers"><a href="tel:112"><b>112</b><span>Экстренные службы</span></a><a href="tel:103"><b>103</b><span>Скорая медицинская помощь</span></a></div>'+
        '<h2 class="contact-title">'+c.support+'</h2><p class="contact-sub">'+c.line+'</p><a class="hotline" href="tel:+74959895050">'+c.supportPhone+'</a><p class="hours">'+c.hours+'</p>'+
        '<a class="source" href="'+c.source+'" target="_blank" rel="noopener noreferrer">Источник: МЧС России ↗</a>';
        panelActions=actions([btn('Вернуться','back','text-button')]);break;
      case 'about':
        extra='<p class="desc">«Волна» предлагает короткие упражнения для самостоятельной поддержки. Здесь нет дежурного специалиста: реплики заранее написаны.</p><p class="desc">Попробовать можно бесплатно, без регистрации. Ответы в упражнении остаются в этой вкладке и очищаются при завершении.</p>';
        panelActions=actions([btn('Вернуться','back','main-button')]);break;
    }
    return '<article class="panel">'+progress(page)+'<h1 tabindex="-1">'+escape(c?.title||'О проекте')+'</h1>'+
      (c?.text||c?.emergency?'<p class="desc">'+escape(c.text||c.emergency)+'</p>':'')+extra+panelActions+secondary+'</article>';
  }
  function render(){
    const page=state.page;
    document.title=page==='home'?'Волна · когда тревожно':((COPY[page]?.title||'О проекте')+' · Волна');
    if(page==='home')main.innerHTML=homeMarkup;
    else{
      const noBack=['driving','done','help','about','pause'].includes(page);
      const canPause=['place','concern','health','choices','street','objects','objectsMore','breath','check'].includes(page);
      const canFinish=phase(page)&&page!=='driving'&&page!=='same'&&page!=='better';
      const left=noBack?'':tool('Назад','back','back');
      const right=(canPause?tool('Пауза','pause','pause'):'')+(canFinish?tool('Завершить','finish','exit'):'');
      const row=left||right?'<div class="toolrow">'+left+'<div class="tools">'+right+'</div></div>':'';
      main.innerHTML='<section class="work">'+row+present(page)+'</section>';
    }
    window.scrollTo(0,0);
    if(page!=='home')main.querySelector('h1')?.focus({preventScroll:true});
  }
  function chooseExercise(name){
    const needStop=state.place==='street'&&!state.streetSafe;
    forward(needStop?'street':name,{exercise:name});
  }
  function act(id){
    switch(id){
      case 'home':reset('home');break;
      case 'start':forward('place',{place:'',exercise:'',streetSafe:false});break;
      case 'home-place':case 'street-place':case 'passenger-place':case 'skip-place':
        forward('concern',{place:id.split('-')[0],streetSafe:false});break;
      case 'driver-place':forward('driving',{place:'driver'});break;
      case 'parked':forward('concern',{place:'parked'});break;
      case 'familiar':case 'unclear':forward('choices');break;
      case 'objects':case 'breath':chooseExercise(id);break;
      case 'more':forward('objectsMore');break;
      case 'safe':forward(state.exercise,{streetSafe:true});break;
      case 'switch':chooseExercise(state.exercise==='objects'?'breath':'objects');break;
      case 'finish':reset('done');break;
      case 'back':back();break;
      case 'about':case 'help':case 'health':case 'choices':case 'check':case 'better':case 'same':case 'worse':case 'pause':forward(id);break;
    }
  }
  document.addEventListener('click',event=>{
    if(event.target.closest('a.skip')){event.preventDefault();main.focus({preventScroll:true});main.scrollIntoView({block:'start'});return}
    const el=event.target.closest('[data-action]');if(!el)return;
    event.preventDefault();act(el.dataset.action);
  });
  reset(initialPage());
})();
