'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));

const demos=[['station-voice','У третьего вагона','warm','jubilee',45,'train','natasha'],['animated','Последний трамвай','cinema','anniversary',63,'tram',''],['birthday-voice','Уже выхожу','pop','birthday',78,'cake','denis']];

const config={"themes": [["cake", "День рождения"], ["tram", "Ночной трамвай"], ["sky", "Бумажный самолёт"], ["coast", "Море и маяк"], ["party", "Праздничные огни"], ["love", "Письма о любви"], ["aurora", "Северное сияние"], ["train", "Поезд в горы"], ["sakura", "Весенний сад"], ["space", "Среди планет"], ["jazz", "Вечер джаза"], ["none", "Только фото"]], "caps": {"15": [3, 4], "30": [3, 8], "60": [8, 16]}};
// Public, in-browser demo. None of the user's selections are sent to a server.
const form=$('#order'),fields=form.elements,viewer=$('#viewer'),result=$('#result');
const picker=$('#themes'),scene=$('#scene-show'),clipPreview=scene.querySelector('video');
const player=$('#player'),recorded=$('#recordPlayer');
const configLoad=Promise.resolve(config);
const error=text=>$('#error').textContent=text;
const go=el=>el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
const caps=()=>config.caps[fields.seconds.value];
const recLimit=()=>Number(fields.seconds.value)-2;
const eventLabel=()=>fields.event.value==='other'?fields.custom.value.trim():fields.event.selectedOptions[0].text;
const resetChecks=()=>$$('#three input').forEach(c=>c.checked=false);
let step=0,files=[],chosenTheme=false,filename=null,tape=null,micBusy=false,stopTimer,previousPlay=null;
let cleanup=null;
function selectTier(tier,scroll=true){
  if(!['photo','film','clip'].includes(tier))return;
  tabs.forEach(tab=>{
    const node=document.getElementById(tab.getAttribute('aria-controls')),chosen=node.id===tier;
    tab.setAttribute('aria-selected',String(chosen));tab.tabIndex=chosen?0:-1;node.hidden=!chosen;
  });
  if(tier!=='photo')stopPreviews();
  if(scroll)go($('#plans'));
}
const tabs=$$('[role=tab]');
function openHash(scroll=true){
  const id=location.hash.slice(1);
  if(id==='make'){
    selectTier('photo',false);if(scroll)go($('#make'));
  }else selectTier(id||'photo',scroll&&!!id);
}
tabs.forEach((tab,i)=>{
  tab.onclick=()=>{
    const id=tab.getAttribute('aria-controls');
    if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
    selectTier(id);
  };
  tab.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    const next=tabs[e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3];
    next.focus({preventScroll:true});next.click();
  };
});
addEventListener('hashchange',()=>openHash());
openHash(false);
if(location.hash)addEventListener('load',()=>openHash());

function update(){
  illustrateCard();
  const [lo,hi]=caps(),n=files.length,own=fields.sound.value==='own';
  const tall=fields.frame.value==='tall',seconds=fields.seconds.value;
  $('#other').hidden=fields.event.value!=='other';
  fields.custom.required=!$('#other').hidden;
  const title=fields.event.selectedOptions[0].text,theme=themeTitle();
  $('#summary').textContent=[title,seconds+' сек',tall?'9:16':'16:9',theme!==title?theme:''].filter(Boolean).join(' · ');
  $('#count').textContent='Выбрано '+n+' из '+hi+(n<lo?' · Добавьте ещё '+(lo-n):n>hi?' · Уберите лишние снимки':' · Стрелки меняют порядок');
  $('#limits').textContent='От '+lo+' до '+hi+' фото. JPG, PNG или WebP до 8 МБ каждое, до 60 МБ вместе. Первый снимок откроет фильм.';
  $('#recordBox').hidden=!own;$('#allowVoice').hidden=!own;fields.voiceOK.required=own;
  $('#recordHint').textContent='Запишите до '+recLimit()+' секунд или выберите аудиофайл до 12 МБ.';
  scene.hidden=fields.theme.value==='none';
  if(scene.hidden)scene.open=false;
  $('#cutHint').textContent=scene.hidden?'В кадре только фотографии и титры.':'Нажмите на миниатюру, чтобы увидеть фрагмент сюжета.';
  $('#next span').textContent=['Далее','Проверить','Посмотреть открытку'][step];
}
function show(i){
  stopPreviews();step=i;error('');
  $$('.step').forEach((s,j)=>s.hidden=i!==j);
  $$('#steps li').forEach((s,j)=>s.classList.toggle('on',i===j));
  $('#back').hidden=!i;update();
  if(i===2){
    draft();
    $('#review').textContent=[
      eventLabel()+' · '+fields.name.value,files.length+' фото · '+fields.seconds.value+' сек · '+(fields.frame.value==='wide'?'16:9':'9:16'),
      themeTitle()+' · '+({warm:'Тепло',pop:'Вечеринка',cinema:'Кино'}[fields.style.value])+(fields.sound.value==='own'?' · Ваш голос':''),
      fields.phrase.value,fields.end.value,fields.sign.value
    ].filter(Boolean).join('\n');
  }
  go(innerWidth<=780?$('#make'):$('.surface'));
}
function watchExample(button){
  const key=button.dataset.theme,example=demos[Number(button.dataset.watch)];
  const [id,title]=key?['scene-'+key,new Map(config.themes).get(key)]:example;
  const film=viewer.querySelector('video');
  viewer.querySelector('h3').textContent=title;
  $('#choose').firstChild.nodeValue=key?'Выбрать сюжет ':'В этом стиле ';
  stopPreviews();film.poster='demos/'+id.replace('-voice','')+'.webp';
  film.src='demos/'+id+'.mp4';film.muted=!!key;film.loop=!!key;
  viewer.showModal();film.play().catch(()=>{});
  $('#choose').onclick=()=>{
    if(key)fields.theme.value=key;
    else {
      const [,,style,event,,theme,voice]=example;
      fields.style.value=style;fields.event.value=event;fields.theme.value=theme;
      fields.frame.value='wide';fields.seconds.value=voice?'15':'30';
    }
    chosenTheme=true;resetChecks();viewer.close();selectTier('photo',false);
    history.replaceState(null,'','#make');show(0);previewScene();
  };
}
$$('[data-watch]').forEach(b=>b.onclick=()=>watchExample(b));
viewer.onclose=()=>{const v=viewer.querySelector('video');v.pause();v.removeAttribute('src');v.load()};
$('#back').onclick=()=>show(step-1);
form.addEventListener('change',e=>{
  if(['sound','style'].includes(e.target.name)){stopPreviews();update()}
});
form.onsubmit=e=>{
  e.preventDefault();error('');
  if(!validStep())return;
  if(step===1&&files.some(f=>!f.aspect)){
    error('Не удалось открыть один из снимков. Проверьте их и замените повреждённый файл.');return;
  }
  if(step<2){show(step+1);return}
  stopPreviews();
  const opts={
    photos:files.map(f=>f.url),theme:fields.theme.value,seconds:Number(fields.seconds.value),frame:fields.frame.value,
    name:fields.name.value.trim(),eventLabel:eventLabel(),phrase:fields.phrase.value.trim(),
    end:fields.end.value.trim(),sign:fields.sign.value.trim(),style:fields.style.value,
    voiceUrl:fields.sound.value==='own'?recordUrl:''
  };
  result.showModal();
  try{cleanup=window.startCardPreview($('#screen'),opts)}
  catch{result.close();error('Не удалось открыть просмотр. Проверьте формат файлов и попробуйте ещё раз.')}
};
function stopResult(){
  cleanup?.();cleanup=null;$('#screen').replaceChildren();
}
result.onclose=stopResult;
$('#edit').onclick=()=>{result.close();show(1)};
function clearDraft(){
  stopResult();stopPreviews();
  for(const f of files)URL.revokeObjectURL(f.url);
  files=[];attachAudio(null);recorded.load();form.reset();chosenTheme=false;
  $('#storyboard').replaceChildren();$('#review').textContent='';$('#extract div').replaceChildren();
  $('#extract').hidden=true;scene.open=false;refresh();
}
$('#clear').onclick=()=>{result.close();clearDraft();show(0)};
window.addEventListener('pagehide',()=>{result.close();viewer.close();clearDraft()});
window.addEventListener('pageshow',e=>{if(e.persisted)show(0)});

fields.event.addEventListener('change',()=>{
  if(chosenTheme||!fields.theme)return;
  fields.theme.value=({birthday:'cake',jubilee:'train',anniversary:'tram',wedding:'love',newyear:'aurora',thanks:'sakura',other:'sky'})[fields.event.value];
  previewScene();update();
});
picker.addEventListener('change',()=>chosenTheme=true);
fields.note.addEventListener('input',()=>{
  const parent=$('#extract'),list=parent.querySelector('div');
  list.replaceChildren();
  const parts=fields.note.value.split(/[.!?\n]+|\s+—\s+|,\s+/).map(s=>s.trim()).filter(s=>s.length>=6&&s.length<=54&&!/[@{}\\]|https?:|\d{5}/i.test(s));
  for(const line of [...new Set(parts)].slice(0,3)){
    const b=document.createElement('button');b.type='button';b.textContent='«'+line+'»';
    b.onclick=()=>{fields.phrase.value=line;fields.phrase.dispatchEvent(new Event('input',{bubbles:true}));fields.phrase.focus()};
    list.append(b)
  }
  parent.hidden=!list.children.length
});
function draft(){
  const box=$('#storyboard');box.replaceChildren();box.classList.toggle('tall',fields.frame.value==='tall');
  const size=files.length,slots=fields.theme.value==='none'?Number(fields.seconds.value)/3.75:Math.max(size,({15:3,30:5,60:12})[fields.seconds.value]);
  for(const [ix,line] of [[0,fields.name.value],[(slots-1)%size,fields.end.value]]){
    const fig=document.createElement('figure'),caption=document.createElement('span');
    for(let n=0;n<2;n++){const img=new Image();img.src=files[ix].url;img.alt='';fig.append(img)}
    caption.textContent=line;caption.classList.toggle('long',line.length>24);fig.append(caption);box.append(fig)
  }
}
function configure(data){
 for(const [id,name] of data.themes){
   const label=document.createElement('label'),radio=document.createElement('input'),caption=document.createElement('span');
   radio.type='radio';radio.name='theme';radio.value=id;radio.defaultChecked=id==='cake';
   const thumb=document.createElement('img');
   thumb.loading='lazy';thumb.alt='';thumb.src='demos/'+(id==='none'?'station':'scene-'+id)+'.webp';
   caption.textContent=name;label.append(radio,thumb,caption);picker.append(label);
   radio.onchange=previewScene;
 }
}
function previewScene(){
 clipPreview.pause();
 if(!scene.open||fields.theme.value==='none')return;
 clipPreview.src='demos/scene-'+fields.theme.value+'.mp4';
 clipPreview.play().catch(()=>{});
}
function illustrateCard(){
  const picture=$('.draft-print img'),caption=$('.draft-print figcaption');
  const selected=picker.querySelector('input:checked');
  if(!selected)return;
  const url=files[0]?.url || (selected.value==='none'?'art/summer.webp':selected.nextElementSibling.src);
  if(picture.getAttribute('src')!==url)picture.src=url;
  const occasion=fields.event.value==='other'?fields.custom.value.trim():fields.event.selectedOptions[0].text;
  const greetings={birthday:'С днём рождения',jubilee:'С юбилеем',anniversary:'С годовщиной',wedding:'С днём свадьбы',newyear:'С Новым годом',thanks:'Спасибо'};
  const greeting=greetings[fields.event.value]||occasion||'Для тебя';
  const name=fields.name.value.trim();
  caption.textContent=greeting+(name?', '+name:'')+'!';
  const tall=fields.frame.value==='tall';
  const fit=$('#fit');
  fit.hidden=files.filter(f=>tall?f.aspect>1.32:f.aspect<.76).length<=files.length/2;
  if(!fit.hidden){
    fit.querySelector('span').textContent=tall?'На широком экране эти фото займут больше места.':'В вертикальной открытке эти фото будут крупнее.';
    fit.querySelector('button').textContent=tall?'Сменить на 16:9':'Сменить на 9:16';
  }
  const list=[...picker.children],more=$('#more-stories');
  const compact=matchMedia('(max-width:780px)').matches&&list.length>4;
  const expanded=more.getAttribute('aria-expanded')==='true';
  more.hidden=!compact;
  more.textContent=expanded?'Свернуть список':'Ещё '+(list.length-4)+' сюжетов';
  const first=list.slice(0,4);
  if(!first.includes(selected.parentElement))first[3]=selected.parentElement;
  list.forEach(label=>label.hidden=compact&&!expanded&&!first.includes(label));
}
$('#more-stories').onclick=e=>{
  const button=e.currentTarget,open=button.getAttribute('aria-expanded')==='true';
  button.setAttribute('aria-expanded',String(!open));
  illustrateCard();
  if(open)go($('#stories'));
};
matchMedia('(max-width:780px)').addEventListener('change',illustrateCard);
$('#fit button').onclick=()=>{
  fields.frame.value=fields.frame.value==='tall'?'wide':'tall';
  resetChecks();update();
};
scene.ontoggle=previewScene;
const themeTitle=()=>fields.theme?.value?new Map(config.themes).get(fields.theme.value):'';

const wishes={
 birthday:['Хочу, чтобы этот год запомнился надолго!','Пусть на всё любимое хватает времени!','Загадывай смелее, я рядом!'],
 anniversary:['Снова выбираю тебя','Хочу ещё тысячу таких вечеров','Хорошо, что тогда мы встретились'],
 jubilee:['Спасибо за всё, чему ты меня научил','Сколько прекрасного ещё впереди!','Пусть чаще собираются самые близкие'],
 wedding:['Счастья вам в каждой мелочи','Пусть дома всегда смеются','Берегите друг друга каждый день'],
 newyear:['Пусть в новом году мы чаще видимся','Пусть всё задуманное получится!'],
 thanks:['Спасибо, что ты рядом!','Для меня это очень много значит'],
 other:['Хочу разделить этот день с тобой','Пусть всё получится!','Обнимаю крепко']
};
$('#sayIdea').onclick=()=>{
 const list=wishes[fields.event.value];fields.end.value=list[(list.indexOf(fields.end.value)+1)%list.length];
 fields.end.dispatchEvent(new Event('input',{bubbles:true}));
};

function pauseSample(){
 player.pause();
 if(previousPlay){previousPlay.querySelector('span').textContent=previousPlay.dataset.title;previousPlay=null}
}
for(const [selector,key,field] of [['#musicSample','music','style']]){
 const b=$(selector),span=document.createElement('span');b.dataset.title=b.lastChild.textContent;b.lastChild.remove();span.textContent=b.dataset.title;b.append(span);
 b.onclick=()=>{
   const same=previousPlay===b;pauseSample();if(same)return;
   recorded.pause();previousPlay=b;player.src='demos/'+key+'-'+fields[field].value+'.mp3';
   span.textContent=' Остановить';player.play().catch(()=>{pauseSample();error('Не удалось проиграть пример.')});
 };
}
player.onended=pauseSample;recorded.onplay=pauseSample;
function stopPreviews(){$('#score').pause();pauseSample();recorded.pause();clipPreview.pause();if(tape?.state==='recording')tape.stop()}
let recordUrl;
function attachAudio(file){
 if(recordUrl)URL.revokeObjectURL(recordUrl);
 recorded.pause();recorded.removeAttribute('src');filename=null;recorded.hidden=true;
 $('#micState').textContent='';
 if(file&&file.size>12*1024*1024){error('Запись больше 12 МБ.');return}
 if(file){recorded.src=recordUrl=URL.createObjectURL(file);filename=file;recorded.hidden=false}
 resetChecks();
}
$('#recording').onchange=e=>attachAudio(e.target.files[0]);
const mic=$('#recordMic');
mic.hidden=!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia;
mic.onclick=async()=>{
 if(micBusy){if(tape?.state==='recording')tape.stop();return}
 micBusy=true;mic.disabled=true;stopPreviews();error('');
 let stream;
 const done=()=>{
   stream?.getTracks().forEach(t=>t.stop());clearInterval(stopTimer);
   tape=null;micBusy=false;mic.disabled=false;mic.textContent='Записать с микрофона';
 };
 try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(step!==1||fields.sound.value!=='own'||$('#photo').hidden){done();return}
   const chunks=[],start=Date.now(),limit=recLimit();tape=new MediaRecorder(stream);
   tape.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   tape.onstop=()=>{
     const type=tape.mimeType,ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';
     $('#recording').value='';done();
     if(chunks.length)attachAudio(new File(chunks,['record.'+ext],{type}));
     $('#micState').textContent=chunks.length?'Запись готова':'Запись не получилась';
   };
   tape.start();mic.disabled=false;mic.textContent='Закончить запись';
   $('#micState').textContent='Идёт запись';
   stopTimer=setInterval(()=>{
     const elapsed=(Date.now()-start)/1000;
     $('#micState').textContent='Идёт запись · '+Math.floor(elapsed)+' с из '+limit;
     if(elapsed>=limit&&tape?.state==='recording')tape.stop()
   },150)
 }catch{done();error('Микрофон недоступен. Можно загрузить запись из файла.')}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreviews()});

$$('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close();
  d.addEventListener('click',e=>{if(e.target===d)d.close()})
});
$$('[data-legal]').forEach(b=>b.onclick=e=>{
  e.preventDefault();
  $$('#legal section').forEach(s=>s.hidden=s.id!==b.dataset.legal);
  $('#legal').showModal();
});

function refresh(){
  const holder=$('#thumbs');
  holder.replaceChildren();
  files.forEach(({url,file},ix)=>{
    const box=document.createElement('div'),img=new Image(),row=document.createElement('span');
    img.onload=()=>{if(files[ix]?.url===url){files[ix].aspect=img.naturalWidth/img.naturalHeight;update()}};
    img.alt='Фотография '+(ix+1);img.src=url;img.title=file.name;
    for(const [label,text,change] of [['Раньше','←',-1],['Убрать','×',0],['Позже','→',1]]){
      const button=document.createElement('button');button.type='button';button.textContent=text;button.setAttribute('aria-label',label+' · '+(ix+1));
      button.disabled=ix+change<0||ix+change>=files.length;
      button.onclick=()=>{
        if(change===0)URL.revokeObjectURL(files.splice(ix,1)[0].url);
        else [files[ix],files[ix+change]]=[files[ix+change],files[ix]];
        error('');resetChecks();refresh()
      };
      row.append(button)
    }
    box.append(img,row);holder.append(box)
  });
  update()
}
function addFiles(selected){
  error('');let issue='';
  for(const file of selected){
    if(files.some(({file:f})=>f.name===file.name&&f.size===file.size&&f.lastModified===file.lastModified)){issue='Эта фотография уже выбрана. Повтор пропущен.';continue}
    if(files.length>=caps()[1]){issue='Добавили максимум для этой длительности. Выберите более длинное видео, чтобы добавить больше фотографий.';break}
    if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>8*1024**2){issue='Некоторые файлы пропущены. Используйте JPG, PNG или WebP до 8 МБ.';continue}
    if(files.reduce((s,f)=>s+f.file.size,0)+file.size>60*1024**2){issue='Общий лимит 60 МБ. Уменьшите размер файлов.';continue}
    files.push({file,url:URL.createObjectURL(file)})
  }
  $('#files').value='';resetChecks();refresh();error(issue)
}
$('#files').onchange=e=>addFiles([...e.target.files]);
const drop=$('#drop');
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
drop.ondragleave=()=>drop.classList.remove('over');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');addFiles([...e.dataTransfer.files])};
form.oninput=e=>{
  if(step<2){resetChecks();error('');update()}
};

function fieldError(el){
  const text=({name:'Как зовут получателя?',custom:'Напишите повод для поздравления.',end:'Напишите пожелание или нажмите «Подобрать пожелание».'})[el.name]||'Заполните обязательное поле.';
  const hint=document.createElement('span');
  hint.className='field-error';hint.id='field-error';hint.setAttribute('role','alert');
  hint.textContent=text;
  el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby',hint.id);
  el.after(hint);el.focus();el.scrollIntoView({block:'center',behavior:'instant'});
}
function removeFieldError(){
  const el=form.querySelector('[aria-describedby="field-error"]');
  if(el){el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby');$('#field-error')?.remove()}
}
form.addEventListener('input',removeFieldError);
form.addEventListener('reset',removeFieldError);
function validStep(){
  removeFieldError();
  for(const el of $$('.step')[step].querySelectorAll('input,textarea,select')){
    if(el.disabled)continue;
    if(el.required&&el.type!=='checkbox'&&!el.value.trim()){fieldError(el);return false}
    if(!el.checkValidity()){
      if(el.closest('details'))el.closest('details').open=true;
      el.reportValidity();error(step===2?'Подтвердите все обязательные пункты.':'Проверьте заполнение полей.');return false
    }
  }
  if(step===1){
    if(micBusy){error('Закончите запись голоса и дождитесь сохранения.');return false}
    if(fields.sound.value==='own'&&(!filename||recorded.error||recorded.duration>recLimit()+.6&&Number.isFinite(recorded.duration))){error('Проверьте запись голоса. Максимум '+recLimit()+' с.');go($('#recordBox'));return false}

    const [lo,hi]=caps();
    if(files.length<lo||files.length>hi){error('Нужно от '+lo+' до '+hi+' фото.');go($('#two'));return false}

  }
  return true;
}
configure(config);update();
