/* The live page: turns what the reader does into one scene, and lets snake.js draw it. */
{
const fresh=()=>({words:[],hand:0,len:BODY,temp:1,closed:new Set(),view:'above',ended:false});
let S=fresh(),before=null,now=null,open=-1,tryId='';
const shownAs=w=>w==='[EOS]'?'(the end)':w.startsWith('##')?'-'+w.slice(2):w;          // ## marks a piece that continues a word
const btn=(cls,text,fn)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.onclick=fn;return b};
const full=()=>S.words.length>=MOST;

// eyes closed: the engine draws each head of the hood in order, so count them as they go by
let nth=0;const hood0=hood,head0=hoodHead;
hood=function(...a){nth=0;hood0(...a)};
hoodHead=function(g,p,o){head0(g,p,o);if(!S.closed.has(HOOD[nth++]?.id))return;
  g.lastChild.querySelectorAll('.eye').forEach(e=>{const y=+e.getAttribute('cy');e.remove();el('line',{x1:1.5,x2:7,y1:y,y2:y,class:'lid'},g.lastChild)})};

function think(){const{ids,from}=felt(S.words,S.len),r=MODEL.run(ids,{closed:S.closed}),p=MODEL.softmax(r.logits,S.temp);
  const see=id=>{const[l,h]=id.split('.');return looks(r.look[l][h],S.words,from)};
  return{p,top:strongest(p,TOP),from,see,lens:r.lens.map(x=>strongest(MODEL.softmax(x),1)[0])}}

function scene(){const n=S.words.length,path=S.words.map((w,i)=>(i<S.hand?'^':'')+shownAs(w)),fan=now.top.slice(0,5).map(t=>[shownAs(t.w),t.p]);
  const st={path,at:n-1,cap:'',ml:''};
  if(S.view==='strata'&&n){
    const arcs=HOOD.flatMap((h,j)=>S.closed.has(h.id)?[]:[{l:+h.id[0]+1,c:'h'+(j+1),to:n-1,from:Object.fromEntries(now.see(h.id).filter(x=>x.p>.1).slice(0,2).map(x=>[x.i,x.p]))}]);
    return{...st,fan:S.ended?null:fan,strata:{nl:MODEL.L,depth:MODEL.L,cols:'last',arcs,labels:now.lens.map((t,l)=>({l:l+1,i:n-1,t:`${shownAs(t.w)} ${pct(t.p)}`}))}}}
  const named=new Set();                              // two heads on one word: name only the first, or the names overlap
  const heads=HOOD.flatMap((h,j)=>{if(S.closed.has(h.id))return[];const s=now.see(h.id),name=h.job(s[0],n)&&!named.has(s[0].i)?h.name:'';if(name)named.add(s[0].i);
    return[{c:'h'+(j+1),name,t:Object.fromEntries(s.filter((x,k)=>!k||x.p>.12).slice(0,3).map(x=>[x.i,x.p]))}]});
  return{...st,fan:S.ended?null:fan,heads}}

/* compare: keep the pulls from before this change, to show as ticks. Laying a word asks a new question, so nothing is kept. */
function update({compare=false,animate=true,say}={}){
  before=compare&&now?now.p:null;now=think();
  const ch=CH[0];ch.len=S.len;ch.steps.push(scene());si=ch.steps.length-1;show(0,si,animate);
  panel();if(say)$('#live').textContent=say}

function lay(w,hand){if(full()||S.ended)return;
  if(w==='[EOS]'){S.ended=true;update({say:'The story ends here.'});return}
  if(hand&&S.hand===S.words.length)S.hand++;
  S.words.push(w);open=-1;update({say:`Laid: ${shownAs(w)}`})}
function draw1(){let z=Math.random()*now.top.reduce((a,t)=>a+t.p,0);for(const t of now.top){z-=t.p;if(z<=0)return lay(t.w,false)}lay(now.top[0].w,false)}
function back(){if(S.ended){S.ended=false;update();return}
  if(!S.words.length)return;S.words.pop();S.hand=Math.min(S.hand,S.words.length);open=-1;update({say:'Took the last word away.'})}
function swap(i,b){const a=S.words[i];S.words=swapped(S.words,a,b);open=-1;S.ended=false;update({compare:true,say:`Swapped ${a} for ${b}.`});$('#path').children[i]?.focus()}
function shut(id){S.closed.has(id)?S.closed.delete(id):S.closed.add(id);update({compare:true})}
function start(t){S=fresh();S.words=t.path.split(' ');S.hand=S.words.length;S.view=t.view||'above';tryId=t.id;open=-1;update({animate:false});$('#say').innerHTML=t.say;$('#mlnote').innerHTML=t.ml}

function headRow(id,j){const s=now.see(id),shutNow=S.closed.has(id),n=S.words.length,h=HOOD[j],[l,k]=id.split('.');
  const d=document.createElement('div');d.className='head'+(shutNow?' shut':'');if(h)d.style.setProperty('--c',`var(--h${j+1})`);
  const t=document.createElement('div');t.className='t';const where=`layer ${+l+1}, head ${+k+1}`,named=h&&!shutNow&&h.job(s[0],n);
  t.append(named?h.name+' ':'');const sm=document.createElement('small');sm.textContent=where;t.append(sm);
  const o=document.createElement('div');o.className='l';
  o.textContent=shutNow?'eyes closed':'looks at '+s.filter((x,i)=>!i||x.p>.1).slice(0,3).map(x=>`${shownAs(x.w)} ${pct(x.p)}`).join(', ');
  const b=btn('opt',shutNow?'Open eyes':'Close eyes',()=>{shut(id);document.querySelector(`[data-head="${id}"]`)?.focus()});
  b.dataset.head=id;b.setAttribute('aria-label',`${b.textContent}: ${where}`);d.append(t,o,b);return d}

function panel(){
  [...$('#tries').children].forEach((b,i)=>b.setAttribute('aria-pressed',TRIES[i].id===tryId));
  // the path
  $('#path').replaceChildren(...S.words.map((w,i)=>{const k=kindOf(w),b=btn('word'+(i<now.from?' out':''),shownAs(w),()=>{open=open===i?-1:i;panel();$('#path').children[i].focus()});
    if(k)b.setAttribute('aria-expanded',open===i);else b.disabled=true;return b}));
  if(!S.words.length)$('#path').textContent='The snake is still in its burrow.';
  const sw=$('#swaps'),w=S.words[open];sw.hidden=open<0;
  sw.replaceChildren(...(open<0?[]:KINDS[kindOf(w)].filter(x=>x!==w).map(x=>btn('opt',x,()=>swap(open,x)))));
  // the spots
  const most=Math.max(...now.top.slice(0,6).map(t=>Math.max(t.p,before?before[t.i]:0)));
  $('#spots').replaceChildren(...now.top.slice(0,6).map(t=>{const b=btn('spot','',()=>lay(t.w,true)),n=document.createElement('span'),bar=document.createElement('span'),v=document.createElement('span');
    n.className='n';n.textContent=shownAs(t.w);bar.className='bar';v.className='v';v.textContent=pct(t.p);
    const i=document.createElement('i');i.style.width=t.p/most*100+'%';bar.append(i);
    if(before){const q=document.createElement('b');q.style.left=before[t.i]/most*100+'%';bar.append(q);b.title=`was ${pct(before[t.i])}`}
    b.disabled=full()||S.ended;b.append(n,bar,v);return b}));
  const share=now.top.reduce((a,t)=>a+t.p,0);
  $('#rest').textContent=(before?'The upright line marks each pull before your last change. ':'')+`Next draws from the strongest ${TOP}, which hold ${pct(share)} of the pull.`;
  // the heads
  $('#heads').replaceChildren(...HOOD.map((h,j)=>headRow(h.id,j)));
  const all=[];for(let l=0;l<MODEL.L;l++)for(let h=0;h<MODEL.H;h++)if(!HOOD.some(x=>x.id===l+'.'+h))all.push(l+'.'+h);
  $('#more').replaceChildren(...all.map(id=>headRow(id,-1)));
  // settings
  $('#temp').value=S.temp;$('#tempo').textContent=S.temp.toFixed(1);
  $('#len').value=S.len;$('#leno').textContent=S.len+' words';
  $('#above').setAttribute('aria-pressed',S.view==='above');$('#under').setAttribute('aria-pressed',S.view==='strata');$('#nine').hidden=S.view!=='strata';
  $('#prev').disabled=!S.words.length;$('#next').disabled=full()||S.ended;
  $('#pos').textContent=S.ended?'the story ends here':full()?'the field is full':'';
}

$('#tries').append(...TRIES.map(t=>btn('opt',t.label,()=>start(t))));
$('#next').onclick=draw1;$('#prev').onclick=back;$('#nextlab').textContent='Next';
$('#temp').oninput=e=>{S.temp=+e.target.value;update({compare:true})};
$('#len').oninput=e=>{S.len=+e.target.value;update({compare:true,animate:false})};
for(const id of['temp','len'])$('#'+id).addEventListener('keydown',e=>e.stopPropagation());     // the arrow keys belong to the slider here
$('#above').onclick=()=>{S.view='above';update({animate:false})};
$('#under').onclick=()=>{S.view='strata';update({animate:false})};
document.title='Steer the snake · SnakeLLM';
start(TRIES[0]);
}
