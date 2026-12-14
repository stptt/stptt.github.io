(() => {
  'use strict';
  const C = window.COURSE;
  const app = document.getElementById('app');
  if (!C || C.version !== '3' || C.routeVersion !== 'office-1' || !Array.isArray(C.lessons) || C.lessons[0]?.id !== 'wiki') {
    app.innerHTML = '<main id="main" class="intro"><h1>Не удалось загрузить материал</h1><p>Обновите страницу. Если это не помогло, попробуйте открыть сайт позже.</p></main>';
    return;
  }
  const KEY = 'ennera-envy-office-v3';
  const ROUTE_VERSION = 'office-1';
  const PREP = C.preparation || {};
  const prepItems = Array.isArray(PREP.items) ? PREP.items : [];
  const prepConfigured = prepItems.length === 3 && prepItems.every(item => typeof item.id === 'string' && item.id.length > 0) && new Set(prepItems.map(item => item.id)).size === 3;
  const BITRIX_URL = 'https://office.pik-barier.ru/online/';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fresh = () => ({version:C.version,routeVersion:ROUTE_VERSION,view:'preparation',current:0,progress:{},preparation:{},finalPractice:false});
  let state = fresh();
  let storageOK = true;

  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && data.version === C.version && data.routeVersion === ROUTE_VERSION && typeof data.progress === 'object' && data.progress !== null && !Array.isArray(data.progress)) {
        state.view = ['preparation','lesson','finish'].includes(data.view) ? data.view : 'preparation';
        state.current = Number.isInteger(data.current) && data.current >= 0 && data.current < C.lessons.length ? data.current : 0;
        state.finalPractice = data.finalPractice === true;
        for (const item of prepItems) state.preparation[item.id] = data.preparation?.[item.id] === true;
        for (const lesson of C.lessons) {
          const p = data.progress[lesson.id];
          if (!p || typeof p !== 'object') continue;
          const selected = Number.isInteger(p.selected) && p.selected >= 0 && p.selected < lesson.question.options.length ? p.selected : null;
          const attempts = Number.isSafeInteger(p.attempts) && p.attempts >= 0 ? p.attempts : 0;
          state.progress[lesson.id] = {
            practice:p.practice === true, correct:p.correct === true && selected === lesson.question.correct && attempts > 0,
            selected, attempts, firstTry:p.firstTry === true && attempts === 1 && p.correct === true && selected === lesson.question.correct,
            feedbackShown:p.feedbackShown === true && selected !== null && attempts > 0
          };
        }

      }
    }
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (error) {
    if (error instanceof SyntaxError) {
      state = fresh();
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { storageOK = false; }
    } else storageOK = false;
  }
  function progress(lesson) {
    if (!state.progress[lesson.id]) state.progress[lesson.id] = {practice:false,correct:false,selected:null,attempts:0,firstTry:false,feedbackShown:false};
    return state.progress[lesson.id];
  }
  const wikiDone = () => {
    const wiki = C.lessons[0];
    return wiki.id === 'wiki' && progress(wiki).practice && progress(wiki).correct;
  };
  const prepCount = () => prepItems.filter(item => state.preparation[item.id] === true).length;
  const prepDone = () => prepConfigured && prepCount() === prepItems.length;
  const canOpenLesson = index => prepDone() && Number.isInteger(index) && index >= 0 && index < C.lessons.length && (index === 0 || wikiDone());
  const completed = () => wikiDone() ? C.lessons.filter(l => progress(l).practice && progress(l).correct).length : 0;
  const lessonsDone = () => wikiDone() && completed() === C.lessons.length;
  const allDone = () => prepDone() && lessonsDone();
  function enforceRoute() {
    if (!allDone()) state.finalPractice = false;

    if (!prepDone()) {
      state.view = 'preparation';
      return;
    }
    if (state.view === 'preparation') return;
    if (!wikiDone()) {
      state.current = 0;
      state.view = 'lesson';
      return;
    }
    if (!canOpenLesson(state.current)) state.current = 0;
    if (state.view === 'finish' && !lessonsDone()) {
      state.view = 'lesson';
      state.current = C.lessons.findIndex(l => !(progress(l).practice && progress(l).correct));
    }
  }
  enforceRoute();
  function save() {
    if (!storageOK) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { storageOK = false; document.getElementById('storage-warning').hidden = false; }
  }
  document.getElementById('storage-warning').hidden = storageOK;
  function announce(message) { document.getElementById('announcer').textContent = message; }
  const promptBox = (prompt, label = 'Запрос для агента', id = 'lesson-prompt') => prompt ? `<div class="prompt-box"><div class="prompt-head"><span>${esc(label)}</span><button class="copy-button" data-copy="${id}">Скопировать</button></div><pre id="${id}" tabindex="0">${esc(prompt)}</pre></div>` : '';
  const checkList = items => `<ul class="checklist">${(items || []).map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
  const linksHTML = links => (links || []).filter(link => /^https:\/\//.test(link.url)).map(link => `<a class="external-link" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.label)} ↗<span class="sr-only"> в новой вкладке</span></a>`).join('');
  const attachmentHTML = lesson => lesson.attachment ? `<div class="attachment"><button class="button secondary" data-action="attachment">Скачать учебный файл ↓</button><span class="small muted">${esc(lesson.attachment.name)} · TXT</span></div>` : '';
  function downloadText(text, name) {
    const url = URL.createObjectURL(new Blob(['\ufeff' + text], {type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = name.replace(/[\\/]/g, '_');
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function sidebar() {
    const n = completed();
    return `<aside class="sidebar" aria-label="Программа практикума"><div class="sidebar-title">Ваш маршрут</div><button class="prep-nav" data-action="preparation" ${state.view==='preparation'?'aria-current="step"':''}><span>Подготовка к работе</span><span class="prep-nav-count">${prepDone()?'✓':`${prepCount()}/${prepItems.length}`}</span></button><div class="progress-label"><span id="progress-text">Пройдено ${n} из ${C.lessons.length} шагов</span><span id="progress-percent">${Math.round(n/C.lessons.length*100)}%</span></div><div class="progress" role="progressbar" aria-label="Пройденные шаги" aria-valuemin="0" aria-valuemax="${C.lessons.length}" aria-valuenow="${n}"><span style="width:${n/C.lessons.length*100}%"></span></div><ol class="roadmap">${C.lessons.map((l,i) => {
      const p=progress(l); const allowed=canOpenLesson(i); const done=p.practice&&p.correct;
      return `<li><button class="nav-step ${done?'complete':''}" data-lesson="${i}" ${allowed?'':'disabled'} ${state.view==='lesson'&&state.current===i?'aria-current="step"':''} aria-label="Шаг ${i+1}. ${esc(l.shortTitle || l.title)}${done?'. Пройден':''}${allowed?'':(!prepDone()?'. Сначала завершите подготовку':'. Сначала завершите шаг о вики')}"><span class="nav-number" aria-hidden="true">${done?'✓':String(i+1).padStart(2,'0')}</span><span class="nav-name">${esc(l.shortTitle || l.title)}</span></button></li>`;
    }).join('')}<li><button class="nav-step" data-action="finish" ${state.view==='finish'?'aria-current="step"':''} ${allDone()?'':'disabled'} aria-label="Финал в Битрикс24${allDone()?'':'. Откроется после подготовки и пяти шагов'}"><span class="nav-number" aria-hidden="true">↗</span><span class="nav-name">Финал в Битрикс24</span></button></li></ol><p class="route-note">${!prepDone()?'Отметьте три пункта подготовки. Затем откроется первый учебный шаг — вики.':!wikiDone()?'Первый учебный шаг — вики. После него откроются задания в веб-платформе.':'Поручения шагов 2–5 выполняйте в веб-чате ENVY AI. В финале откройте приложение и бота в Битрикс24.'}</p><div class="sidebar-bottom"><p>${storageOK?'Прогресс сохранится в этом браузере.':'Сохранение в браузере отключено.'}</p><button class="text-button" data-action="home">К началу курса</button></div></aside>`;
  }
  function preparationHTML() {
    return `<article class="lesson preparation"><div class="lesson-meta"><span>Вводный курс · 20–25 минут</span><span class="pill">3 проверки</span></div><h1 tabindex="-1">${esc(PREP.title)}</h1><p class="lesson-lead">${esc(PREP.lead)}</p>${PREP.note?`<div class="key-note"><p>${esc(PREP.note)}</p></div>`:''}${prepConfigured?`<ol class="preparation-list">${prepItems.map((item,i)=>`<li class="preparation-card"><div class="preparation-heading"><span class="prep-number" aria-hidden="true">${i+1}</span><h2>${esc(item.title)}</h2></div><p>${esc(item.text)}</p>${item.link?`<div class="resource-links">${linksHTML([item.link])}</div>`:''}<label class="done-label"><input type="checkbox" data-prep="${esc(item.id)}" id="prep-${esc(item.id)}" ${state.preparation[item.id]===true?'checked':''}><span>${esc(item.checkLabel)}</span></label></li>`).join('')}</ol>`:'<p class="key-note">Не удалось загрузить пункты подготовки. Обновите страницу или обратитесь к администратору системы.</p>'}<div class="preparation-finish"><p id="prep-status" class="prep-status" role="status">${prepDone()?'Подготовка завершена. Можно переходить к вики.':`Отмечено ${prepCount()} из ${prepItems.length} пунктов`}</p><button class="button primary" id="prep-continue" data-action="prep-next" ${prepDone()?'':'disabled'}>Перейти к шагу 1: вики <span aria-hidden="true">→</span></button><p class="small muted">Галочки — ваша отметка о выполнении. Этот сайт не проверяет вход и ответы агента автоматически.</p></div><div class="preparation-help"><strong>Если что-то не работает</strong><p>${esc(PREP.helpText)}</p></div></article>`;
  }
  function updatePreparationControls() {
    document.getElementById('prep-continue').disabled = !prepDone();
    document.getElementById('prep-status').textContent = prepDone() ? 'Подготовка завершена. Можно переходить к вики.' : `Отмечено ${prepCount()} из ${prepItems.length} пунктов`;
    const sidebarElement = app.querySelector('.sidebar');
    if (sidebarElement) sidebarElement.outerHTML = sidebar();
  }
  const nextLabel = () => state.current === C.lessons.length - 1 ? (allDone() ? 'Финал в Битрикс24' : 'К непройденному шагу') : 'Следующий шаг';
  function lessonHTML() {
    const l=C.lessons[state.current]; const p=progress(l);
    return `<article class="lesson"><div class="lesson-meta"><span>Шаг ${state.current+1} из ${C.lessons.length}</span><span class="pill">${esc(l.minutes)} мин</span></div><div class="eyebrow">${esc(l.kicker)}</div><h1 tabindex="-1">${esc(l.title)}</h1><p class="lesson-lead">${esc(l.lead)}</p>${l.resources?.length?`<aside class="lesson-resources" aria-label="Материалы вики"><div class="section-label">Вики к этому шагу</div><div class="resource-links">${linksHTML(l.resources)}</div></aside>`:''}<div class="lesson-body">${l.paragraphs.map(t=>`<p>${esc(t)}</p>`).join('')}</div><section class="practice" aria-labelledby="practice-heading"><div class="section-label">Теперь попробуйте</div><h2 id="practice-heading">${esc(l.practiceTitle || 'Практика в ENVY AI')}</h2><ol>${l.practice.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>${attachmentHTML(l)}${promptBox(l.prompt, l.promptLabel)}${l.practiceNote?`<p class="practice-note">${esc(l.practiceNote)}</p>`:''}${l.practiceLinks?.length?`<div class="resource-links">${linksHTML(l.practiceLinks)}</div>`:''}<p class="checklist-title">Проверьте свой результат</p>${checkList(l.checklist)}<label class="done-label"><input type="checkbox" id="practice-done" ${p.practice?'checked':''}><span>Я выполнил(а) упражнение и проверил(а) результат<small>Отметьте после самостоятельного действия. Сайт не видит вашу работу в вики или чате.</small></span></label></section><section class="quiz" aria-labelledby="quiz-heading"><div class="section-label">Закрепим на примере</div><h2 id="quiz-heading">Один вопрос по ситуации</h2><form id="quiz-form"><fieldset><legend>${esc(l.question.text)}</legend><div class="answers">${l.question.options.map((o,i)=>`<label class="answer"><input type="radio" name="answer" value="${i}" ${p.selected===i?'checked':''} ${p.correct?'disabled':''}><span><span class="answer-letter">${['А','Б','В','Г'][i]}.</span> ${esc(o.text)}</span></label>`).join('')}</div></fieldset><div class="quiz-actions"><button class="button secondary" id="check-answer" type="submit" ${p.selected===null||p.correct||p.feedbackShown?'disabled':''}>${p.correct?'Ответ верный ✓':'Проверить ответ'}</button><span class="quiz-hint">Один правильный ответ. Попытки не ограничены.</span></div></form><div id="quiz-feedback" ${p.feedbackShown?'':'hidden'}>${p.feedbackShown?feedback(l,p):''}</div></section><div class="lesson-bottom"><p class="next-help" id="next-help">${nextHelp(p)}</p><div class="button-row">${state.current>0?'<button class="back-button" data-action="previous">← Назад</button>':''}<button class="button primary" id="next-lesson" data-action="next" ${p.practice&&p.correct?'':'disabled'}>${nextLabel()} <span aria-hidden="true">→</span></button></div></div></article>`;
  }
  const nextHelp = p => p.practice&&p.correct?'Шаг пройден. Можно двигаться дальше.':!p.practice&&!p.correct?'Чтобы продолжить, выполните практику и ответьте на вопрос.':!p.practice?'Осталось выполнить практику и отметить результат.':'Осталось выбрать верный ответ. Разбор поможет разобраться.';
  const feedback = (l,p) => `<div class="feedback ${p.correct?'':'wrong'}" role="status"><strong>${p.correct?'Верно. Вот почему':'Давайте разберёмся'}</strong><p>${esc(l.question.options[p.selected].feedback)}</p>${p.correct?'':'<p class="small" style="margin-top:10px">Выберите другой вариант и снова нажмите «Проверить ответ».</p>'}</div>`;
  function finishHTML() {
    const first=C.lessons.filter(l=>progress(l).firstTry).length;
    const f=C.finalTask;
    return `<article class="lesson"><div class="completion-banner"><div class="eyebrow">${state.finalPractice?'Практикум завершён':'Последнее небольшое задание'}</div><h1 tabindex="-1">${state.finalPractice?'Курс пройден':'Пять шагов пройдены'}</h1><p>${state.finalPractice?'Вы научились искать помощь в вики, попробовали веб-платформу ENVY AI, познакомились с навыками и дали поручение боту в Битрикс24.':'Осталось применить эти приёмы на рабочем портале.'}</p></div><div class="result-stats"><div><strong>${C.lessons.length}/${C.lessons.length}</strong><span>шагов с практикой</span></div><div><strong>${first}/${C.lessons.length}</strong><span>ответов с первой попытки</span></div><div><strong>${state.finalPractice?'✓':'→'}</strong><span>${state.finalPractice?'итоговая практика выполнена':'итоговая практика впереди'}</span></div></div><section class="practice final-task" aria-labelledby="final-title"><div class="section-label">Финальный шаг · Битрикс24</div><h2 id="final-title">${esc(f.title)}</h2><p>${esc(f.text)}</p>${f.steps?.length?`<ol>${f.steps.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`:''}${promptBox(f.prompt,'Задание для личного чата с ботом','final-prompt')}
    <div class="resource-links">${linksHTML([
      {label:'Открыть виджет ENVY AI',url:'https://office.pik-barier.ru/marketplace/app/82/'},
      {label:'Открыть мессенджер',url:BITRIX_URL},
      {label:'Вики · Встроенное приложение',url:'https://wiki.my-jarvis.ru/guide/bitrix-app?audience=user'},
      {label:'Вики · Личный диалог с ботом',url:'https://wiki.my-jarvis.ru/guide/first-message?audience=user'}
    ])}</div><p class="checklist-title">Проверьте себя</p>${checkList(f.checklist)}<label class="done-label"><input type="checkbox" id="final-done" ${state.finalPractice?'checked':''}><span>Я открыл(а) виджет и проверил(а) ответ бота в мессенджере<small>Отметьте только после поручения в Битрикс24. Ответ в веб-чате эту практику не заменяет.</small></span></label></section><section><h2>Что вы уже попробовали</h2><ul class="result-list">${C.lessons.map(l=>`<li><span aria-hidden="true">✓</span>${esc(l.shortTitle||l.title)}</li>`).join('')}</ul><p class="result-note">Ошибки в вопросах — часть обучения. Важнее разобраться в объяснениях и попробовать действие самостоятельно. Результат — памятка о прохождении, а не аттестация. Файл можно передать тренеру вручную; автоматически результаты никому не отправляются.</p><div class="button-row report-actions"><button class="button primary" data-action="download" ${state.finalPractice?'':'disabled'}>Скачать результат ↓</button><button class="button secondary" data-action="print" ${state.finalPractice?'':'disabled'}>Распечатать</button></div>${!state.finalPractice?'<p class="small muted" style="margin-top:12px">Результат можно сохранить после итоговой практики.</p>':''}</section><div class="next-stage"><h3>Сохраните вики под рукой</h3><p>Когда появится новая задача, сначала сверьтесь с инструкцией. Возможности агента зависят от подключений и ваших прав. Работу с реальными данными и дополнительные функции согласуйте с организатором.</p></div><div class="print-only"><h2>Памятка</h2><p>Подготовка → вики → веб-платформа (задача, уточнение, файл, проверка, знакомство с навыком) → приложение и бот Битрикс24. Сверяйте ответ агента с исходными данными.</p><p>Практика отмечена самим участником. Результат не является сертификатом или подтверждением квалификации.</p></div><button class="text-button" data-lesson="0">Вернуться к первому шагу</button><button class="reset-link" data-action="reset">Сбросить прогресс и пройти заново</button></article>`;
  }
  function render(focus=false) {
    enforceRoute();
    app.innerHTML = `<div class="learning-layout">${sidebar()}<main id="main">${state.view==='preparation'?preparationHTML():state.view==='finish'?finishHTML():lessonHTML()}</main></div>`;
    if(focus) { window.scrollTo({top:0,behavior:'instant'}); app.querySelector('h1')?.focus({preventScroll:true}); }
    save();
  }
  function updateLessonControls() {
    const p=progress(C.lessons[state.current]);
    document.getElementById('next-lesson').disabled = !(p.practice&&p.correct);
    document.getElementById('next-lesson').innerHTML = `${nextLabel()} <span aria-hidden="true">→</span>`;
    document.getElementById('next-help').textContent=nextHelp(p);
    const old=app.querySelector('.sidebar');
    old.outerHTML=sidebar();
  }
  function report() {
    return ['ЭННЕРА — Первые шаги с ENVY AI','Самостоятельный вводный практикум','',`Дата сохранения: ${new Date().toLocaleDateString('ru-RU')}`,'Подготовка: вход в Битрикс24 на этом компьютере, вход в ENVY через Битрикс24 и ответ своего агента в веб-чате отмечены участником',`Пройдено шагов: ${completed()} из ${C.lessons.length}`,`Верно с первой попытки: ${C.lessons.filter(l=>progress(l).firstTry).length} из ${C.lessons.length}`,'Финал: виджет ENVY AI, поручение боту Битрикс24 и проверка результата отмечены участником','',...C.lessons.map((l,i)=>`${i+1}. ${l.title} — практика отмечена, вопрос разобран (попыток: ${progress(l).attempts})`),'','Памятка: подготовка → вики → веб-платформа (задача, уточнение, файл, проверка, знакомство с навыком) → приложение и бот Битрикс24. Сверяйте ответ агента с исходными данными.','','Результат основан на ответах в тестах и самостоятельных отметках участника. Сайт не читает и не проверяет диалоги в ENVY AI или Битрикс24. Это не аттестация и не сертификат.','Справочник системы: https://wiki.my-jarvis.ru/'].join('\n');
  }
  document.addEventListener('click',async event=>{
    const target=event.target.closest('button,a[data-action]');
    if(!target || target.disabled) return;
    if(target.dataset.copy) {
      const el=document.getElementById(target.dataset.copy);
      try { await navigator.clipboard.writeText(el.textContent); target.textContent='Скопировано ✓'; announce('Текст скопирован. Вставьте его в поле сообщения, указанное в задании.'); }
      catch { const range=document.createRange(); range.selectNodeContents(el); const selection=window.getSelection(); selection.removeAllRanges(); selection.addRange(range); target.textContent='Нажмите Ctrl+C'; announce('Не удалось скопировать автоматически. Текст выделен: нажмите Ctrl+C или используйте меню копирования.'); }
      return;
    }
    if(target.dataset.lesson !== undefined) { const index=Number(target.dataset.lesson); if(!Number.isInteger(index)||index<0||index>=C.lessons.length)return; if(!canOpenLesson(index)) {if(!prepDone()){state.view='preparation';render(true);announce('Сначала завершите три пункта подготовки.');}else{state.current=0;state.view='lesson';render(true);announce('Сначала завершите шаг о вики.');}return;}  state.current=index; state.view='lesson'; render(true); return; }
    switch(target.dataset.action) {
      case 'home': event.preventDefault(); state.view='preparation'; render(true); break;
      case 'preparation': state.view='preparation';render(true);break;
      case 'prep-next': if(prepDone()){state.current=0;state.view='lesson';render(true);}break;
      case 'previous': state.current=Math.max(0,state.current-1); render(true); break;
      case 'next': { if(!canOpenLesson(state.current)){enforceRoute();render(true);return;}const p=progress(C.lessons[state.current]); if(!(p.practice&&p.correct)) return; if(state.current<C.lessons.length-1) state.current++; else if(allDone()) state.view='finish'; else state.current=C.lessons.findIndex(l=>!(progress(l).practice&&progress(l).correct)); render(true); break; }
      case 'finish': if(allDone()){state.view='finish';render(true);}else if(!prepDone()){state.view='preparation';render(true);}break;
      case 'attachment': {const lesson=C.lessons[state.current];if(state.view==='lesson'&&canOpenLesson(state.current)&&lesson.attachment){downloadText(lesson.attachment.text,lesson.attachment.name);announce('Учебный файл скачан. Прикрепите его в чат по инструкции шага.');}break;}
      case 'download': if(allDone()&&state.finalPractice) {downloadText(report(),'envy-practice-result.txt');announce('Результат сохранён в текстовый файл.');} break;
      case 'print': if(allDone()&&state.finalPractice) window.print(); break;
      case 'reset': if(window.confirm('Сбросить только прогресс этого практикума в этом браузере? Ответы и отметки придётся заполнить заново.')) { state=fresh(); render(true); announce('Прогресс практикума сброшен.'); } break;
    }
  });
  document.addEventListener('change',event=>{
    const target=event.target;
    if(target.dataset?.prep!==undefined){const id=target.dataset.prep;if(state.view!=='preparation'||!prepItems.some(item=>item.id===id))return;state.preparation[id]=target.checked===true;if(!prepDone())state.finalPractice=false;save();updatePreparationControls();return;}
    if(target.id==='practice-done' && state.view==='lesson' && canOpenLesson(state.current)) { const p=progress(C.lessons[state.current]);p.practice=target.checked;if(!allDone())state.finalPractice=false;save();updateLessonControls();announce(p.practice?'Практика отмечена как выполненная.':'Отметка о практике снята.'); }
    if(target.name==='answer' && state.view==='lesson' && canOpenLesson(state.current)) { const p=progress(C.lessons[state.current]);if(p.correct)return;p.selected=Number(target.value);p.feedbackShown=false;save();document.getElementById('quiz-feedback').hidden=true;document.getElementById('check-answer').disabled=false; }
    if(target.id==='final-done' && state.view==='finish' && allDone()) { state.finalPractice=target.checked;save();render(false);document.getElementById('final-done')?.focus({preventScroll:true});announce(state.finalPractice?'Итоговая практика отмечена. Можно сохранить результат.':'Отметка итоговой практики снята.'); }
  });
  document.addEventListener('submit',event=>{
    if(event.target.id!=='quiz-form'||state.view!=='lesson'||!canOpenLesson(state.current))return;event.preventDefault();const l=C.lessons[state.current];const p=progress(l);if(p.selected===null||p.correct||p.feedbackShown)return;p.attempts++;p.correct=p.selected===l.question.correct;p.firstTry=p.correct&&p.attempts===1;p.feedbackShown=true;save();const region=document.getElementById('quiz-feedback');region.hidden=false;region.innerHTML=feedback(l,p);const button=document.getElementById('check-answer');button.disabled=true;if(p.correct){button.textContent='Ответ верный ✓';event.target.querySelectorAll('input').forEach(el=>el.disabled=true);}updateLessonControls();
  });
  render();
})();
