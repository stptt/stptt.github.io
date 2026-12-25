(() => {
  'use strict';
  const song = document.querySelector('#song');
  if (!song) return;
  const find = selector => song.querySelector(selector);
  const cards = [...song.querySelectorAll('.cuts button')];
  const stories = song.querySelectorAll('.liner p');
  const moods = song.querySelectorAll('.tone button');
  const recipient = find('#recipient');
  const memory = find('#memory');
  const status = find('#letter-status');
  const reference = find('.reference');
  const defaultPrompt = memory.placeholder;
  const ideas = cards.map(card => ({
    title: card.querySelector('strong').textContent,
    topic: card.querySelector('small').textContent,
    cover: card.querySelector('img').getAttribute('src'),
    prompt: card.dataset.prompt,
    disk: card.dataset.disk
  }));
  let active = ideas[0];
  let attached = null;
  let filledByAlbum = false;

  function select(group, current) {
    group.forEach(button => button.setAttribute('aria-pressed', String(button === current)));
  }

  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  cards.forEach((card, index) => card.addEventListener('click', event => {
    if(active===ideas[index])return;
    if(event.detail&&!motion.matches){
      const record=find('.vinyl'),artwork=find('#artwork');
      for(const el of [record,artwork])el.getAnimations().forEach(a=>a.cancel());
      record.animate([
        {transform:'translateX(0) rotate(0)'},
        {transform:'translateX(8%) rotate(37deg)',offset:.4},
        {transform:'translateX(0) rotate(80deg)'}
      ],{duration:550,easing:'cubic-bezier(.24,.65,.22,1)'});
      artwork.animate([{opacity:.4,transform:'translateY(2%)'},{opacity:1,transform:'none'}],
        {duration:280,easing:'ease-out'});
    }
    active = ideas[index];
    select(cards, card);
    find('#album').dataset.disk = active.disk;
    find('#dedication').textContent = active.title;
    find('#artwork').src = active.cover;
    stories.forEach((story, i) => { story.hidden = i !== index; });
  }));

  function showError(field, invalid) {
    const error = find('#' + field.id + '-error');
    error.hidden = !invalid;
    if (invalid) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', error.id);
    } else {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
  }

  function updateDedication() {
    find('#for-who').textContent = recipient.value.trim() || 'Вашему человеку';
  }

  // Browsing the album never changes the draft. Only an explicit choice attaches an idea.
  function attach(idea) {
    attached = idea;
    if (filledByAlbum || !recipient.value.trim()) {
      recipient.value = idea?.title || '';
      filledByAlbum = Boolean(idea);
    }
    updateDedication();
    showError(recipient, false);
    reference.hidden = !idea;
    reference.querySelector('span').textContent = idea ? 'Тема из альбома — «' + idea.topic + '»' : '';
    find('#postal').src = (idea || ideas[0]).cover;
    find('.keepsake').dataset.disk = (idea || ideas[0]).disk;
    memory.placeholder = idea?.prompt || defaultPrompt;
    status.textContent = '';
  }

  find('#tell').addEventListener('click', () => attach(active));
  find('#own-song').addEventListener('click', () => attach(null));
  find('#detach-song').addEventListener('click', () => {
    attach(null);
    recipient.focus();
  });
  find('.sheet').addEventListener('input', event => {
    const field = event.target;
    if (field === recipient) {
      filledByAlbum = false;
      updateDedication();
    }
    if (field.required && field.value.trim()) showError(field, false);
    status.textContent = '';
  });
  moods.forEach(mood => mood.addEventListener('click', () => {
    select(moods, mood);
    status.textContent = '';
  }));

  find('#clear-letter').addEventListener('click', () => {
    song.querySelectorAll('.sheet input, .sheet textarea').forEach(field => { field.value = ''; });
    find('.sheet details').open = false;
    select(moods, moods[0]);
    attach(null);
    showError(memory, false);
    status.textContent = 'Письмо очищено.';
  });

  find('#get-letter').addEventListener('click', () => {
    status.textContent = '';
    const missing = [recipient, memory].filter(field => !field.value.trim());
    if (missing.length) {
      missing.forEach(field => showError(field, true));
      missing[0].focus();
      return;
    }
    const sections = [
      ['Кому', recipient.value.trim()],
      ['Повод', find('#occasion').value.trim()],
      ['Тема из альбома', attached?.topic],
      ['История', memory.value.trim()],
      ['Настроение', find('.tone [aria-pressed="true"]').textContent],
      ['Пожелания', find('#notes').value.trim()]
    ];
    const parts = sections.filter(([, value]) => value).map(pair => pair.join('\n'));
    const text = ['Ближе · Письмо музыканту', ...parts].join('\n\n').replace(/\n/g, '\r\n');
    try {
      const link = document.createElement('a');
      const url = URL.createObjectURL(new Blob(['\uFEFF', text], {type: 'text/plain;charset=utf-8'}));
      link.href = url;
      link.download = 'Ближе — Письмо музыканту.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      status.textContent = 'Письмо подготовлено для скачивания. Музыканту ничего не отправлено.';
    } catch {
      status.textContent = 'Не удалось создать файл. Скопируйте текст письма в заметки на устройстве.';
    }
  });
})();
