/* The page around a sim, and the parts its panel is made of. A sim's file defines SIM before this is loaded:
   {id, title, sub, kick, len, max, hydra, tries, main}.  main runs last, once snake.js is there to draw. */
Object.assign(PARTS[0].chapters[0],{id:SIM.id,yr:SIM.kick,title:SIM.title,sub:SIM.sub,len:SIM.len,max:SIM.max,hydra:!!SIM.hydra});
document.body.insertAdjacentHTML('afterbegin',`<div class="app">
  <header class="top"><a class="brand" href="../index.html">SnakeLLM</a><span class="tag">a live snake, steered by you</span>
    <label class="pick"><span>Play with</span><select id="pages" aria-label="Live page"></select></label>
    <button type="button" class="tbtn" id="theme" aria-label="Toggle theme"></button></header>
  <div class="stagewrap"><svg id="stage" viewBox="0 0 900 560" role="img" aria-label="${SIM.alt}"></svg></div>
  <aside class="panel"><div class="ehead" id="ehead"></div><div class="scroll" id="scroll"></div>
    <p class="sr" id="live" aria-live="polite"></p>
    <div class="ctl"><button type="button" class="pb" id="prev" aria-label="Back">←</button><span class="pos" id="pos"></span>
      <button type="button" class="pb main" id="next"><span id="nextlab">Next</span> →</button></div></aside></div>
  <div hidden><select id="chap"></select><ol id="steps"></ol><p id="refs"></p></div>`);

const UI={
  make(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e},
  btn(cls,text,fn){const b=UI.make('button',cls,text);b.type='button';b.onclick=fn;return b},
  // a word as it is shown: ## marks a piece that continues the word before it
  name:w=>w==='[EOS]'?'(the end)':w.startsWith('##')?'-'+w.slice(2):w,
  section(title,small){const s=UI.make('section');if(title){const h=UI.make('h3','',title+' ');if(small)h.append(UI.make('small','',small));s.append(h)}$('#scroll').append(s);return s},
  row(sec,cls=''){const r=UI.make('div','row '+cls);sec.append(r);return r},
  fine(sec){const p=UI.make('p','fine');sec.append(p);return p},
  // the things to try: buttons, and the caption of the one chosen
  tries(fn){const s=UI.section('Things to try'),r=UI.row(s),say=UI.make('p','say'),ml=UI.make('p','mlnote');s.append(say,ml);
    const pick=t=>{[...r.children].forEach((b,i)=>b.setAttribute('aria-pressed',SIM.tries[i]===t));say.innerHTML=t.say;ml.innerHTML=t.ml;fn(t)};
    r.append(...SIM.tries.map(t=>UI.btn('opt',t.label,()=>pick(t))));return pick},
  // the path as buttons. `kinds` lists the words that can be swapped for one another; `from` is the first word under the body
  path(small){const s=UI.section('The path',small),r=UI.row(s,'path'),q=UI.row(s,'swaps');let open=-1;q.hidden=true;
    const draw=(words,{from=0,kinds={},swap})=>{const kind=w=>Object.values(kinds).find(k=>k.includes(w));if(open>=words.length||open>=0&&!kind(words[open]))open=-1;
      r.replaceChildren(...words.map((w,i)=>{const k=kind(w),b=UI.btn('word'+(i<from?' out':''),UI.name(w),()=>{open=open===i?-1:i;draw(words,{from,kinds,swap});r.children[i].focus()});
        if(k)b.setAttribute('aria-expanded',open===i);else b.disabled=true;return b}));
      q.hidden=open<0;const i=open;q.replaceChildren(...(i<0?[]:kind(words[i]).filter(x=>x!==words[i]).map(x=>UI.btn('opt',x,()=>{open=-1;swap(i,x);r.children[i]?.focus()}))))};
    draw.sec=s;return draw},
  // bars: {w, p, was, side, cut}; `was` is drawn as an upright line. `most` is what a full bar stands for (default: the largest here)
  bars(box,rows,lay,{wide,most=Math.max(1e-9,...rows.map(r=>Math.max(r.p,r.was||0)))}={}){
    box.replaceChildren(...rows.map(r=>{const b=UI.btn('spot'+(r.cut?' cut':'')+(r.side!=null?' more':'')+(wide?' wide':''),'',()=>lay(r)),bar=UI.make('span','bar'),i=UI.make('i');
      i.style.width=r.p/most*100+'%';bar.append(i);if(r.was!=null){const q=UI.make('b');q.style.left=r.was/most*100+'%';bar.append(q)}
      b.append(UI.make('span','n',UI.name(r.w)),bar,UI.make('span','v',r.text??pct(r.p)));if(r.side!=null)b.append(UI.make('span','v',r.side));b.disabled=!lay||!!r.cut;return b}))},
  slider(sec,label,{min,max,step=1,text},fn){const l=UI.make('label','set'),i=UI.make('input'),o=UI.make('output');Object.assign(i,{type:'range',min,max,step});
    l.append(UI.make('span','',label),i,o);sec.append(l);i.oninput=()=>{o.textContent=text(+i.value);fn(+i.value)};
    i.addEventListener('keydown',e=>e.stopPropagation());                       // the arrow keys belong to the slider here
    return v=>{i.value=v;o.textContent=text(v)}},
  // a choice between a few named settings: [[value, name]]
  choice(sec,label,opts,fn){const d=UI.make('div','set'),r=UI.make('span','row');d.append(UI.make('span','',label),r);sec.append(d);
    r.append(...opts.map(([v,n])=>UI.btn('opt',n,()=>fn(v))));return v=>[...r.children].forEach((b,i)=>b.setAttribute('aria-pressed',opts[i][0]===v))},
  about(...ps){const s=UI.section(),d=UI.make('details');d.append(UI.make('summary','','What is real here'));ps.forEach(t=>{const p=UI.make('p');p.innerHTML=t;d.append(p)});s.append(d)},
  scene(st,animate=true){CH[0].steps.push({cap:'',ml:'',...st});si=CH[0].steps.length-1;show(0,si,animate)},
  say(t){$('#live').textContent=t},
  controls({next,back,label='Next'}){$('#next').onclick=next;$('#prev').onclick=back;$('#nextlab').textContent=label},
  can(next,back,pos=''){$('#next').disabled=!next;$('#prev').disabled=!back;$('#pos').textContent=pos},
  start(){document.title=`${SIM.title} · SnakeLLM`;SIM.main()}};
const MODEL_NOTE='The model is <a href="https://huggingface.co/SimpleStories/SimpleStories-V2-1.25M" target="_blank" rel="noopener">SimpleStories-V2-1.25M</a> by <a href="https://arxiv.org/abs/2504.09184" target="_blank" rel="noopener">Finke et al.</a> (MIT licence), a tiny model trained on simple stories. It runs in this page, and nothing is sent anywhere.';
