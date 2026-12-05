(() => {
  'use strict';
  const page=document.body.dataset.showcasePage, version=document.body.dataset.showcaseVersion;
  const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>Array.from(p.querySelectorAll(s));
  const make=(tag,text,cls)=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;};
  const link=(text,href)=>{const a=make('a',text,'showcase-local-link');a.href=href;return a;};
  const note=(form,text)=>{let n=$('.showcase-feedback',form);if(!n){n=make('p','','showcase-feedback');n.setAttribute('role','status');form.append(n);}n.textContent=text;};
  const key='academy-demo-practice-v1';let state={};
  try{state=JSON.parse(sessionStorage.getItem(key)||'{}')||{};}catch{}
  function save(){try{sessionStorage.setItem(key,JSON.stringify(state));}catch{}}
  document.addEventListener('submit',e=>e.preventDefault());
  if(version==='old'){
    if(page==='library')$$('button[aria-pressed]').forEach(b=>b.addEventListener('click',()=>{const active=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(active));b.style.outline=active?'2px solid currentColor':'';}));
    if(page==='coaches'){
      const form=$('#hero-preferences');if(form){const selector=$('#hero-search');if(selector)selector.addEventListener('input',()=>$$('[data-hero-name]').forEach(card=>card.hidden=!card.dataset.heroName.toLowerCase().includes(selector.value.toLowerCase())));form.addEventListener('submit',()=>note(form,'Hero preferences saved for this visit.'));}
    }
    return;
  }
  const drills={
    'laning':['Laning','Before trading in lane, check the next trooper you could secure or deny.'],
    'movement-mechanics':['Movement & mechanics','Pick an escape route before committing your last stamina bar.'],
    'aim':['Aim','Before peeking, hold your crosshair at head height where the enemy will appear.'],
    'farming-economy':['Farming & economy','Before starting a camp, check where the next friendly wave will meet.'],
    'rotations-objectives':['Rotations & objectives','Before leaving lane, name the objective and check which teammates can reach it.'],
    'teamfighting-positioning':['Teamfighting & positioning','Pause before entering a fight and identify nearby cover and an exit.'],
    'builds-itemization':['Builds & itemization','Before buying an item, name the threat or limitation you want it to address.']};
  if(page==='membership'){
    const confirm=$('#demo-confirm-tier');
    if(confirm){
      const render=()=>{if(state.tier){confirm.disabled=true;confirm.textContent='VIP scheduled for next renewal';}};
      confirm.addEventListener('click',()=>{state.tier='VIP';save();render();});render();
    }
  }
  const recordings = {
    'laning': [1, 'Sample Ivy replay review'],
    'movement-mechanics': [3, 'Movement review: finding an escape route'],
    'aim': [4, 'Aim review: crosshair placement'],
    'farming-economy': [5, 'Farming review: wave or camp?'],
    'rotations-objectives': [2, 'Rotation decisions (sample replay)'],
    'teamfighting-positioning': [6, 'Teamfight review: choosing cover'],
    'builds-itemization': [7, 'Item review: buying for the next fight'],
  };
  function showFindings(slugs) {
    const list = $('[data-review-findings]');
    if (!list) return;
    const savedReview = list.previousElementSibling;
    if (savedReview?.matches('.learning-muted')) savedReview.remove();
    list.replaceChildren();
    for (const slug of slugs.filter(slug => Object.hasOwn(drills, slug))) {
      const [topic, drill] = drills[slug];
      const [id, title] = recordings[slug];
      const finding = make('div', '', 'learning-finding');
      const base = 'library.html?topic=' + slug;
      const recommendation = make('div', '', 'learning-recommendations');
      const watch = link('', base + '&open=' + id);
      watch.append(make('small', 'Suggested recording'), make('span', title));
      recommendation.append(watch);
      const browse = make('p');
      browse.append(link('See all ' + topic.toLowerCase() + ' videos', base + '#recordings'));
      finding.append(make('h3', topic), make('p', drill), recommendation, browse,
        link('Set a goal for ' + topic.toLowerCase(), 'learning.html?focus=' + slug + '#new-goal'));
      list.append(finding);
    }
    if (!list.children.length) list.append(make('p', 'No repeated problem was flagged in this review.'));
  }
  if (Array.isArray(state.findings)) showFindings(state.findings);
  if (page === 'replay') {
    const form = $('.replay-checklist');
    form.addEventListener('submit', () => {
      const answers = new FormData(form);
      state.findings = Object.keys(drills).filter(key => answers.get(key) === 'inconsistent');
      save();
      showFindings(state.findings);
      $('#practice-focus').focus();
    });
  }
  if(page==='learning'){
    for(const form of $$('form').filter(f=>f.elements.step_key)) {
      const button=$('button',form),check=$('.learning-check',button);
      const id=form.elements.week.value+'-'+form.elements.step_key.value;
      const render=(done)=>{button.setAttribute('aria-pressed',String(done));if(check)check.textContent=done?'✓':'';};
      if(typeof state.steps?.[id]==='boolean')render(state.steps[id]);
      form.addEventListener('submit',()=>{const done=button.getAttribute('aria-pressed')!=='true';state.steps=state.steps||{};state.steps[id]=done;render(done);save();});
    }
    const form=$('#new-goal form');
    if(form){
      const focus = new URLSearchParams(location.search).get('focus');
      if (Object.hasOwn(drills, focus)) {
        form.elements.topic_slug.value = focus;
        form.elements.title.value = 'Practice ' + drills[focus][0];
        form.elements.action.value = drills[focus][1];
      }
      form.addEventListener('submit',()=>{const input=new FormData(form);state.goal={title:String(input.get('title')).slice(0,120),action:String(input.get('action')).slice(0,300),target:Math.max(1,Math.min(10000,Number(input.get('target_count'))||1))};state.entries=[];state.done=false;save();location.assign('journal.html');});
    }
  }
  if(page==='journal'){
    const goal=state.goal||null,form=$('form.learning-form'),entries=$('#entries'),completion=$$('form').find(f=>f!==form);
    if(goal){$('.learning-goal-hero h1').textContent=goal.title;$('.learning-goal-hero-text p').textContent=goal.action;}
    const fromText=$('.learning-goal-count span')?.textContent?.match(/\d+/);
    const target=goal?.target||Number(fromText?.[0])||1;
    const baseline=goal?0:Number($('.learning-goal-count strong')?.textContent)||0;
    function draw(){
      const data=state.entries||[],count=baseline+data.reduce((a,b)=>a+b.count,0);
      const top=$('.learning-goal-count');if(top){$('strong',top).textContent=count;$('span',top).textContent='/ '+target+' practices';}
      const pips=$('.learning-pips');if(pips){pips.setAttribute('aria-valuenow',count);pips.setAttribute('aria-valuemax',target);pips.replaceChildren(...Array.from({length:Math.min(target,24)},(_,i)=>make('li','',i<count?'is-filled':'')));}
      if(completion){const btn=$('button',completion);btn.disabled=Boolean(state.done)||!data.length||count<target;btn.textContent=state.done?'Goal complete':'Complete goal';}
      if(entries&&data.length){entries.replaceChildren(make('h2','Your entries'));const ol=make('ol','','learning-timeline');for(const row of data.slice().reverse()){const li=make('li','','learning-entry');li.append(make('h3','+'+row.count+' practices'),make('p',row.reflection),make('small','Match '+row.match+' · '+row.time));ol.append(li);}entries.append(ol);}
      if(state.done){const status=$('.learning-eyebrow');if(status)status.textContent='Goal complete';if(form)for(const c of form.elements)c.disabled=true;}
    }
    form?.addEventListener('submit',()=>{const v=new FormData(form),count=Number(v.get('practice_count')),match=String(v.get('match_id')),time=String(v.get('replay_timestamp'));
      if(!/^\d{1,20}$/.test(match)||!/(?:^\d{1,3}|^\d{1,2}:\d{1,2}):[0-5]\d$/.test(time)){note(form,'Use a numeric sample match ID and a timestamp such as 2:30.');return;}
      state.entries=state.entries||[];state.entries.push({match,time,count:Math.max(0,Math.min(1000,count||0)),reflection:String(v.get('reflection')).slice(0,4000)});save();form.reset();draw();note(form,'Practice entry saved on this browser.');});
    completion?.addEventListener('submit',()=>{if(!$('button',completion).disabled){state.done=true;save();draw();}});draw();
  }
  if(page==='profile'&&!$('a[href="plan.html"]'))document.querySelector('main')?.append(link('View sample coaching plan','plan.html'));
})();
