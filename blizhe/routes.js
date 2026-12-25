'use strict';
// Same paths for the local studio and the GitHub Pages subdirectory.
(() => {
  const base = new URL('./',document.currentScript.src);
  const names = $$('.pitch').map(p=>p.dataset.view);
  const urlFor = (page,anchor='') => new URL((page==='home'?'':page+'/')+(anchor?'#'+anchor:''),base);
  const matches = url => url.origin===base.origin && names.some(n=>url.pathname.replace(/index\.html$/,'')===urlFor(n).pathname);
  const legacy = {photo:['photo'],song:['song'],songs:['song','album'],clip:['clip'],film:['film']};
  const segments = {make:'photo',album:'song',letter:'song','clip-form':'clip','film-form':'film',plans:'home'};
  let current, rendered='';
  function parse(url){
    let page=names.find(n=>urlFor(n).pathname===url.pathname.replace(/index\.html$/,''))||'home';
    let id=url.hash.slice(1);
    if(page==='home' && Object.hasOwn(legacy,id)) [page,id='']=legacy[id];
    if(Object.hasOwn(segments,id))page=segments[id];
    if(['examples','gifts','animations'].includes(id)&&!['home','photo'].includes(page))page='photo';
    if(id==='how'&&!['photo','home'].includes(page))page='home';
    if(id==='home'){page='home';id=''}
    return {page,id};
  }
  function refresh(page,id,targetFocus=false,restore=null){
    const changed=current!==page, first=!current;
    if(changed){
      if(!first){
        stopPreviews();
        for(const media of $$('audio,video'))media.pause();
      }
      current=page;
      document.body.dataset.page=page;
      $$('[data-view]').forEach(el=>el.hidden=!el.dataset.view.split(' ').includes(page));
      $$('#nav a').forEach(a=>{
        if(a.pathname===urlFor(page).pathname&&!a.hash)a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      });
      const pitch=$('.pitch:not([hidden])').dataset;
      document.title='Ближе · '+pitch.title;
      const skip=$('.skip');
      skip.href='#'+({home:'plans',photo:'make',clip:'clip-form',film:'film',song:'album'})[page];
      skip.textContent=page==='home'?'К выбору подарка':'К содержанию';
      document.dispatchEvent(new CustomEvent('giftchange',{detail:{page,pitch,animate:!first&&!document.activeElement.matches(':focus-visible')}}));
    }
    if(['home','photo'].includes(page)&&(changed||!id||['examples','animations','gifts'].includes(id))){
      document.dispatchEvent(new CustomEvent('examplechange',{detail:id==='animations'?'animations':'gifts'}));
    }
    if(changed&&!first) for(const modal of $$('dialog[open]'))modal.close();
    const anchor=['gifts','animations'].includes(id)?'examples':id;
    let node=document.getElementById(anchor);
    if(!node||node.closest('[hidden]'))node=$('#home');
    const usingGallery=!changed&&['animations','gifts'].includes(id)&&document.activeElement?.closest('.gallery-tabs');
    if(targetFocus&&!usingGallery){
      if(!node.hasAttribute('tabindex'))node.tabIndex=-1;
      node.focus({preventScroll:true});
    }
    if(restore!==null)window.scrollTo({top:restore,behavior:'instant'});
    else if(!usingGallery&&(!first||id))node.scrollIntoView({block:'start',behavior:changed||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
    rendered=location.href;
  }
  function navigate(page,id=''){
    const url=urlFor(page,id);
    if(url.href!==location.href){
      history.replaceState({...history.state,scrollY:scrollY},'',location.href);
      history.pushState(null,'',url);
    }
    refresh(page,id,true);
  }
  function fromLocation(event){
    if(event?.type==='hashchange'&&rendered===location.href)return;
    const {page,id}=parse(new URL(location.href));
    const normalized=urlFor(page,id);
    normalized.search=location.search;
    if(location.href!==normalized.href)history.replaceState(history.state,'',normalized);
    refresh(page,id,!!event,event?.type==='popstate'?history.state?.scrollY??null:null);
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href]');
    if(!link||link.target||link.hasAttribute('download')||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
    const url=new URL(link.href);
    if(!matches(url))return;
    e.preventDefault();
    const {page,id}=parse(url);navigate(page,id);
  });
  window.Blizhe={open:navigate};
  history.scrollRestoration='manual';
  window.addEventListener('popstate',fromLocation);
  window.addEventListener('hashchange',fromLocation);
  fromLocation();
})();
