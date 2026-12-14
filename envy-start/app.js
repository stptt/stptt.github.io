(() => {
  'use strict';
  const app = document.getElementById('app');
  const C = window.COURSE;
  if (C?.lessons?.length !== 10 || C.checks?.length !== 3 || C.lessons[0].id !== 'wiki') {
    app.innerHTML = '<main>Не удалось загрузить курс. Обновите страницу.</main>';
    return;
  }
  const { lessons, checks, links } = C;
  const key = 'ennera-envy-office-v4';
  const oldKey = 'ennera-envy-office-v3';
  const fresh = () => ({ page:-1, checks:{}, work:{}, migrated:false });
  const state = fresh();
  const ready = () => checks.every(item => state.checks[item.id]);
  const done = l => state.work[l.id]?.answer === l.answer;
  const limit = () => {
    if (!ready()) return -1;
    const i = lessons.findIndex(l => !done(l));
    return i < 0 ? lessons.length : i;
  };
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); }
    catch { document.getElementById('warning').hidden = false; }
  }
  function restore() {
    try {
      const current = localStorage.getItem(key);
      const data = JSON.parse(current ?? localStorage.getItem(oldKey) ?? 'null');
      if (!data) return;
      if (!current && (data.version !== '3' || data.routeVersion !== 'office-1')) return;
      const previous = current ? data.checks : data.preparation;
      for (const item of checks) state.checks[item.id] = previous?.[item.id] === true;
      if (!current) {
        state.migrated = Object.values(data.progress || {}).some(p => p?.practice || p?.correct);
        save();
        return;
      }
      state.migrated = data.migrated === true;
      for (const l of lessons) {
        const part = data.work?.[l.id];
        if (!part) continue;
        state.work[l.id] = {
          answer:Number.isInteger(part.answer) && l.options[part.answer] ? part.answer : null };
      }
      if (Number.isInteger(data.page)) state.page = Math.max(-1, Math.min(data.page, limit()));
    } catch { document.getElementById('warning').hidden = false; }
  }
  restore();

  const shapes = {
    check:'M5 12l4 4L19 6', next:'M4 12h16m-7-7 7 7-7 7', back:'M20 12H4m7-7-7 7 7 7',
    out:'M6 18 18 6M6 6h12v12', menu:'M3 5h18M3 12h18M3 19h18',
    copy:'M9 9h12v12H9zM15 5V3H3v12h2', down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
    clock:'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2', print:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6z',
    flag:'M5 21V4q4-3 8 0t7 0v10q-4 3-8 0t-7 0',
    home:'M20 12a8 8 0 1 1-4-7M8 11l4 4 9-10',
    list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1'
  };
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${shapes[name]}"/></svg>`;
  const link = (url, label, cls='') => `<a class="${cls}" target="_blank" rel="noopener noreferrer" href="${url}">${label}${icon('out')}</a>`;
  const open = (id, label, cls) => link(links[id][1], label || links[id][0], cls);
  const wikiUrl = (id,n) => `https://wiki.my-jarvis.ru/guide/${id}?audience=user#${id}--s${n}`;
  const count = () => lessons.filter(done).length;
  const brand = `<div class="brand"><b>E</b><div>ENVY AI<small>Курс для сотрудников</small></div></div>`;
  function navigation() {
    function item(i, name, complete) {
      const current = state.page === i;
      const mark = i < 0 ? icon('home') : i === lessons.length ? icon('flag') : i+1;
      return `<button class="navItem${complete?' passed':''}" data-go="${i}"
        ${current?'aria-current="page"':''} ${i>limit()?'disabled':''}>
        <span class="index">${mark}</span>${name}${complete?'<span class="tick" aria-label="Пройдено">'+icon('check')+'</span>':''}</button>`;
    }
    return `${brand}
      <div class="switch"><span>${icon('list')}Курс</span>${open('wiki','Вики')}</div>
      <div class="progress"><div>Пройдено уроков <b>${count()} из ${lessons.length}</b></div>
        <progress max="${lessons.length}" value="${count()}" aria-label="Пройдено уроков"></progress></div>
      <nav aria-label="Программа курса">
        ${item(-1,'Проверка доступа',ready())}
        ${lessons.map((l,i) => (l.group !== lessons[i-1]?.group ? `<h3>${l.group}</h3>` : '') + item(i,l.name,done(l))).join('')}
        ${item(lessons.length,'Итоги курса',count()===lessons.length)}
      </nav>`;
  }
  function toc(sections) {
    return `<aside><strong>${state.page<0?'Перед началом':'В этом уроке'}</strong>
      ${sections.map(([id,text])=>`<a href="#${id}">${text}</a>`).join('')}
      <div>${open('wiki','Вики ENVY AI')}${open('web','Чат ENVY AI')}</div></aside>`;
  }
  const forward = (page,text,disabled) => `<button class="primary" data-go="${page}" ${disabled?'disabled':''}>${text} ${icon('next')}</button>`;
  const confirmation = (id,label,checked) => `<label class="confirmation"><input type="checkbox" id="${id}" ${checked?'checked':''}><span>${label}</span></label>`;
  function preparation() {
    const n = checks.filter(c=>state.checks[c.id]).length;
    return `<article><h1>${C.title}</h1>
      <div class="meta">${icon('book')}10 уроков ${icon('clock')}35–40 минут</div>
      <p class="lead">Вы подготовите письмо поставщику, проверите заявку и составите повестку встречи. В каждом уроке есть статья из вики, задание и один вопрос.</p>
      ${state.migrated?'<p class="note">Мы сохранили ваши отметки о доступе. В обновлённом курсе новые задания и вопросы, поэтому начните с первого урока.</p>':''}
      <h2>Проверьте доступ</h2>
      <p>Нажмите на синюю ссылку в первом пункте. Она откроется в новой вкладке. После каждой проверки возвращайтесь на вкладку курса и ставьте галочку рядом с результатом.</p>
      <ol class="checks">${checks.map(c=>`<li id="${c.id}-step">
        ${c.id==='envy-chat' ? `<strong class="stepLink">${c.title}</strong>` : open(c.link,c.title,'stepLink')}
        <p>${c.text}${c.id==='envy-chat' ? ' '+open('web','Открыть ENVY AI ещё раз') : ''}</p>
        ${confirmation(c.id,c.label,state.checks[c.id])}
      </li>`).join('')}</ol>
      <p class="help">Если что-то не работает, обратитесь к администратору системы. Укажите, на каком шаге возникла проблема. ${link(wikiUrl('sign-in',2),'Помощь со входом')}</p>
      <footer><span role="status">Отмечено ${n} из 3</span>${forward(Math.max(0,limit()), count()===lessons.length?'К итогам':count()?'Продолжить курс':'Начать курс',!ready())}</footer>
      </article>${toc([['bitrix-login-step','Рабочий Битрикс24'],['envy-login-step','Вход в ENVY AI'],['envy-chat-step','Ответ помощника']])}`;
  }
  function lesson(l) {
    const i=state.page;
    const [slug,section,title,heading] = l.article;
    const p = state.work[l.id] ||= {answer:null};
    const correct = done(l);
    const feedback = p.answer == null ? '' : correct ? 'Верно. '+l.why : 'Попробуйте ещё раз. '+l.hint;
    const first = l.id === 'wiki';
    const reading = `<div class="reading">${icon('book')}<div>${link(wikiUrl(slug,section),title)}<small>Раздел «${heading}» · Вики откроется в новой вкладке</small></div></div>`;
    const steps = `<ol>${l.steps.map(s=>`<li>${s}</li>`).join('')}</ol>`;
    const sections = first
      ? [['exercise','Поиск статьи'],['read','Прямая ссылка']]
      : [['read','Статья в вики'],['exercise','Задание']];
    return `<article>
      <div class="meta">Урок ${i+1} из ${lessons.length} ${icon('clock')}${l.minutes} мин</div>
      <h1>${l.title}</h1><p class="lead">${l.intro}</p>
      ${first ? `
        <h2 id="exercise">Найдите статью в вики</h2>
        <div class="tools">${open('wiki','Открыть вики в новой вкладке')}</div>
        ${steps}
        <p id="read" class="help">${l.read}</p>${reading}
      ` : `
        <h2 id="read">Сначала прочитайте в вики</h2>
        ${reading}<p>${l.read}</p>
        <h2 id="exercise">Что сделать</h2>
        <div class="tools">${l.file?`<button data-action="download">${icon('down')}Скачать ТЕСТ-101.txt</button>`:''}${open(l.link)}</div>
        ${steps}
      `}
      ${l.prompt?`<div class="prompt"><div><b>Сообщение для агента</b><button data-action="copy" aria-live="polite">${icon('copy')}Копировать</button></div><p>${l.prompt}</p></div>`:''}
      <h2 id="result">Что должно получиться</h2><p>${l.result}</p>
      <h2 id="question">Проверьте себя</h2>
      ${first ? '<p>Выберите один ответ. Если он верный, вы сможете нажать «Следующий урок».</p>' : ''}
      <fieldset><legend>${l.question}</legend>${l.options.map((s,k)=>`<label class="answer ${p.answer===k?(correct?'right':'wrong'):''}">
        <input type="radio" name="answer" id="answer${k}" value="${k}" ${p.answer===k?'checked':''} ${correct?'disabled':''}><span>${s}</span></label>`).join('')}</fieldset>
      <div class="feedback ${correct?'right':'wrong'}" role="status">${feedback}</div>
      <footer><button data-go="${i-1}">${icon('back')}Назад</button>
        ${forward(i+1, i===lessons.length-1?'Завершить курс':'Следующий урок',!done(l))}</footer>
      </article>${toc([...sections,['result','Результат'],['question','Вопрос']])}`;
  }
  function finish() {
    return `<article><h1>Курс пройден</h1>
      <p class="lead">Вы прошли все десять уроков и правильно ответили на все вопросы.</p>
      <p>Теперь попробуйте подготовить черновик для своей задачи. Перед отправкой проверьте факты, даты и адресата.</p>
      <div class="tools">${open('web')}${open('wiki')}</div>
      <h2>Статьи из курса</h2><ol>${lessons.map(l=>`<li>${link(wikiUrl(...l.article),l.name)}<small>${l.article[2]} · ${l.article[3]}</small></li>`).join('')}</ol>
      <footer><button data-action="report">${icon('down')}Скачать итоги</button><button data-action="print">${icon('print')}Печать или PDF</button><button data-action="reset">Пройти заново</button></footer></article>`;
  }
  function render(focusId) {
    const l=lessons[state.page];
    const label = l?.name || (state.page<0?'Проверка доступа':'Итоги курса');
    document.title = label+' — '+C.title;
    const y = window.scrollY;
    const sidebarY = document.getElementById('sidebar')?.scrollTop || 0;
    app.innerHTML = `<div class="mobile"><button data-action="menu" aria-expanded="false" aria-controls="sidebar">${icon('menu')}Программа</button><b>${count()} из ${lessons.length}</b></div>
      <div id="sidebar">${navigation()}</div>
      <main id="main" tabindex="-1">
        <div class="crumbs">Курс ENVY AI <span>›</span> ${l?l.group+' <span>›</span> ':''}<strong>${label}</strong></div>
        <div class="columns">${state.page<0?preparation():l?lesson(l):finish()}</div>
        <div class="footnote">Прогресс сохраняется в этом браузере. Загружать ответы агента в курс не нужно.</div>
      </main>`;
    const sidebar = document.getElementById('sidebar');
    sidebar.scrollTop = sidebarY;
    if (focusId) {
      const el = document.getElementById(focusId);
      if (el?.disabled) {
        const question = document.getElementById('question');
        question.tabIndex=-1;
        question.focus({preventScroll:true});
      } else el?.focus({preventScroll:true});
      window.scrollTo(0,y);
    } else {
      window.scrollTo(0,0);
      sidebar.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
      document.getElementById('main').focus({preventScroll:true});
    }
  }
  function update(id) { save(); render(id); }
  document.addEventListener('change', e => {
    const t=e.target, l=lessons[state.page];
    if (state.page===-1 && checks.some(c=>c.id===t.id)) state.checks[t.id]=t.checked;
    else if (l && t.name==='answer' && l.options[t.value] && !done(l))
      state.work[l.id].answer=Number(t.value);
    else return;
    update(t.id);
  });
  document.addEventListener('click', async e => {
    const b=e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.go !== undefined) {
      const i=Number(b.dataset.go);
      if (!Number.isInteger(i) || i < -1 || i > limit()) return;
      state.page=i;
      state.migrated=false;
      history.replaceState(null,'',location.pathname+location.search);
      update();
      return;
    }
    switch(b.dataset.action) {
      case 'menu': {
        const visible=document.getElementById('sidebar').classList.toggle('visible');
        b.setAttribute('aria-expanded',String(visible));
        break;
      }
      case 'copy':
        try {
          await navigator.clipboard.writeText(lessons[state.page].prompt);
          b.innerHTML=icon('check')+'Скопировано';
          setTimeout(()=>{b.innerHTML=icon('copy')+'Копировать';},2000);
        } catch { b.textContent='Выделите текст и скопируйте вручную'; }
        break;
      case 'report':
      case 'download': {
        const report=b.dataset.action==='report';
        if (report && limit() !== lessons.length) return;
        const text=report ? [C.title,'Пройдено 10 из 10 уроков. На все вопросы даны правильные ответы.',
          ...lessons.map((l,i)=>`\n${i+1}. ${l.name}\n${wikiUrl(...l.article)}`)].join('\n') : C.sample;
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'}));
        a.download=report?'ENVY-AI-итоги.txt':'ТЕСТ-101.txt';
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        break;
      }
      case 'print': window.print(); break;
      case 'reset':
        if (window.confirm('Сбросить все отметки и начать курс заново?')) {
          Object.assign(state,fresh());
          update();
        }
        break;
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key==='Escape') document.querySelector('.mobile button[aria-expanded="true"]')?.click();
  });
  render();
})();
