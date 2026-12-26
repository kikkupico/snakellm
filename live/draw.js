/* Choosing a spot: temperature, top-k and top-p on real pulls. */
const SIM={id:'draw',kick:'sampling',title:'Choosing a spot',sub:'The same pulls, chosen from in different ways',len:24,max:22,
 alt:'A snake on a field, with the spots ahead sized by their pull. Spots that have been cut are crossed out.',
 starts:['a little fox','the bear found a','the bird opened its','the sun','the rabbit shook its'],
 // the pulls at a temperature, strongest first, each marked if the cuts remove it. The strongest is always kept.
 choose(logits,{T,k,p}){const all=strongest(MODEL.softmax(logits,T),MODEL.V.length);let sum=0;
   for(let i=0;i<all.length;i++){all[i].cut=i>0&&(i>=k||p<1&&sum>=p);if(!all[i].cut)sum+=all[i].p}
   return{all,kept:all.filter(x=>!x.cut),sum}},
 pick({kept,sum}){let z=Math.random()*sum;for(const x of kept){z-=x.p;if(z<=0)return x}return kept[0]},
 tries:[
 {id:'plain',label:'No guard',path:'a little fox',T:1,k:Infinity,p:1,
  say:`Every word there is can be drawn, in proportion to its pull. ${W('sat')} is strongest, but look past it: about a quarter of the pull belongs to thousands of words outside the strongest 20. Draw 100 times and see how many land there.`,
  ml:`Sampling from the full distribution. Each unlikely token is rare, but there are so many that one is drawn quite often.`},
 {id:'greedy',label:'Always the strongest',path:'he was not just a frog ; he was a clever frog .',T:1,k:1,p:1,
  say:`No chance at all: only the strongest spot is kept. Press Next nine times, and the snake lays the very same words again.`,
  ml:`Greedy decoding. Once a phrase has been written, it makes itself more likely to be written again.`},
 {id:'hot',label:'Hot',path:'a little fox',T:2,k:Infinity,p:1,
  say:`At temperature 2 the pulls even out. ${W('sat')} drops from 22% to about 3%, and most of the pull now lies outside the strongest 20. Press Next a few times and see what kind of story that makes.`,
  ml:`Dividing the scores by T = 2 before the softmax flattens the distribution over all 4,019 tokens.`},
 {id:'cold',label:'Cold',path:'a little fox',T:.3,k:Infinity,p:1,
  say:`At temperature 0.3 the strong get stronger: ${W('sat')} takes about two thirds of the pull, and almost nothing is left outside the strongest few.`,
  ml:`T &lt; 1 sharpens the distribution. As T approaches 0 it becomes greedy decoding.`},
 {id:'topk',label:'Keep three',path:'a little fox',T:1,k:3,p:1,
  say:`Only the three strongest spots stay, however the pulls are spread. Here that throws away about half of the pull. Now start from ${W('the rabbit shook its')}: three are kept there too, though one word has nearly all of it.`,
  ml:`Top-k sampling with k = 3. The same k can be too strict in one place and too loose in another.`},
 {id:'topp',label:'Keep 90%',path:'the rabbit shook its',T:1,k:Infinity,p:.9,
  say:`Keep the strongest spots until they hold 90% of the pull. The snake is sure here, so one is enough. Start from ${W('a little fox')} instead and it keeps more than eighty.`,
  ml:`Top-p (nucleus) sampling. The number of tokens kept follows how sure the model is.`}],
 main(){let S,now,drawn=null;
  const pick=UI.tries(t=>{S={words:t.path.split(' '),T:t.T,k:t.k,p:t.p};S.hand=S.words.length;drawn=null;update(false)});
  const s0=UI.section('Start from'),starts=UI.row(s0);
  starts.append(...SIM.starts.map(x=>UI.btn('opt',x,()=>{S.words=x.split(' ');S.hand=S.words.length;drawn=null;update(false)})));
  const s1=UI.section('Spots ahead','pull, and how often drawn'),box=UI.make('div');s1.append(box);const left=UI.fine(s1),r1=UI.row(s1);
  r1.append(UI.btn('opt','Draw 100 times',()=>{drawn=new Map();for(let i=0;i<100;i++){const x=SIM.pick(now);drawn.set(x.i,(drawn.get(x.i)||0)+1)}panel();UI.say('Drew 100 times.')}));
  const s2=UI.section('How to choose');const set=(k,v)=>{S[k]=v;drawn=null;update()};
  const T=UI.slider(s2,'Temperature',{min:.1,max:2,step:.1,text:v=>v.toFixed(1)},v=>set('T',v));
  // the top-k slider: 1 to 40, then off
  const K=UI.slider(s2,'Top-k',{min:1,max:41,text:v=>v>40?'off':'keep '+v},v=>set('k',v>40?Infinity:v));
  const P=UI.slider(s2,'Top-p',{min:.1,max:1,step:.05,text:v=>v>=1?'off':'keep '+Math.round(v*100)+'%'},v=>set('p',v));
  UI.about('The pulls come from a real language model, and the draws are real draws. '+MODEL_NOTE,'The temperature is applied first, then top-k, then top-p. The strongest spot is always kept. The starting points were picked because some are sure and some are open.');
  function panel(){const row=now.all.slice(0,8).map(x=>({...x,text:pct(x.p),side:x.cut?'cut':drawn?'×'+(drawn.get(x.i)||0):''}));
    UI.bars(box,row,full()||S.ended?null:r=>lay(r));
    const in20=now.all.slice(0,20).reduce((a,x)=>a+x.p,0),n=now.kept.length;let t=n===now.all.length?`Nothing is cut. The strongest 20 hold ${pct(in20)}; ${(n-20).toLocaleString('en')} others share the rest.`:`${n.toLocaleString('en')} kept, holding ${pct(now.sum)} of the pull. A draw shares it out among them.`;
    if(drawn){const top=new Set(now.all.slice(0,20).map(x=>x.i));let o=0;drawn.forEach((c,i)=>{if(!top.has(i))o+=c});t+=` Of 100 draws, ${o} landed outside the strongest 20.`}
    left.textContent=t;T(S.T);K(Math.min(41,S.k));P(S.p);
    UI.can(!full()&&!S.ended,S.words.length>1,S.ended?'the story ends here':full()?'the field is full':'')}
  const full=()=>S.words.length>=SIM.max;
  function update(animate=true){now=SIM.choose(MODEL.run(felt(S.words,99).ids).logits,S);
    UI.scene({path:S.words.map((w,i)=>(i<S.hand?'^':'')+UI.name(w)),fan:S.ended?null:now.all.slice(0,5).map(x=>[UI.name(x.w),x.p,x.cut])},animate);panel()}
  function lay(x){drawn=null;if(x.w==='[EOS]')S.ended=true;else S.words.push(x.w);update();UI.say(`Laid: ${UI.name(x.w)}`)}
  UI.controls({next:()=>lay(SIM.pick(now)),back:()=>{if(S.ended)S.ended=false;else S.words.pop();S.hand=Math.min(S.hand,S.words.length);drawn=null;update()}});
  pick(SIM.tries[0])}};
