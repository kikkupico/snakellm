/* Scent on the scales: a real key/value cache, and a count of the work done with and without it. */
const SIM={id:'scent',kick:'the KV cache',title:'Scent on the scales',sub:'Each word is tasted once, and its scent is kept',len:24,max:20,hydra:true,
 alt:'A snake whose scales carry dots of scent. Rings mark the words tasted on this move.',
 trim(C,n){C.n=n;for(const k of['K','U'])C[k]=C[k].map(x=>x.slice(0,n));return C},
 million:n=>(n/1e6).toFixed(1)+' million',
 tries:[
 {id:'move',label:'One more word',path:'a rabbit met a bird . the bird opened its',keep:true,
  say:`The path was laid by hand, so the snake has just crossed it in one go and tasted every word. Now press Next. Only the new word is tasted; for all the others the scent is enough. Without it, that move would take over seven times the work.`,
  ml:`Prefill, then decode. With a KV cache each step runs one token through the layers. Without one, every step runs the whole prefix again.`},
 {id:'without',label:'Without scent',path:'a rabbit met a bird . the bird opened its',keep:false,
  say:`Now the snake keeps nothing. Press Next a few times: every word under the body is tasted again for each new one, and the total runs away. The pulls come out exactly the same. The scent saves work and changes nothing else.`,
  ml:`The outputs are identical with and without the cache; it is purely an optimization. Total work grows with the square of the length without it.`},
 {id:'early',label:'Change an early word',path:'a rabbit met a bird . the bird opened its',keep:true,
  say:`Swap ${W('rabbit')}, near the burrow. Every word after it was tasted with a rabbit behind it, so all that scent is stale, and nine of the eleven marks have to be made again.`,
  ml:`A cached prefix is only good up to the first changed token. This is why prompt caching rewards keeping the fixed part of a prompt first.`},
 {id:'late',label:'Change a late word',path:'a rabbit met a bird . the bird opened its',keep:true,
  say:`Swap ${W('opened')}, close to the head. Only two words are tasted again: the new one, and the one after it.`,
  ml:`The same edit near the end of a prompt keeps nearly all of the cache.`}],
 main(){let S,C,now,hist=[];
  const pick=UI.tries(t=>{S={words:t.path.split(' '),keep:t.keep,tot:[0,0]};S.hand=S.words.length;C=MODEL.cache();hist=[];move(false)});
  const path=UI.path('tap an outlined word to swap it');
  const s1=UI.section('Work on this move','multiplications'),b1=UI.make('div');s1.append(b1);const f1=UI.fine(s1);
  const s2=UI.section('Work so far'),b2=UI.make('div');s2.append(b2);
  const s3=UI.section('Settings'),K=UI.choice(s3,'The snake',[[true,'Keeps its scent'],[false,'Keeps nothing']],v=>{S.keep=v;draw(false)});
  const s4=UI.section('The load it carries'),f4=UI.fine(s4);
  const s5=UI.section('Spots ahead','tap one to lay it'),b5=UI.make('div');s5.append(b5);
  UI.about('Both ways are really run on every move, and the work is counted as it is done. '+MODEL_NOTE,`The burrow counts as a word: it is the model’s mark for the start of a story, and it is tasted too.`,'The dots are only drawn. There are two on each scale because this model’s heads share scent: the four heads of a layer use two sets between them. The full load is that, times four layers.');
  const full=()=>S.words.length>=SIM.max;
  // run the path both ways. The cache works only on what is new; the plain run starts over.
  function move(animate=true,count=true){const ids=felt(S.words,99).ids,a=MODEL.run(ids,{cache:C}),b=MODEL.run(ids),p=MODEL.softmax(a.logits),q=MODEL.softmax(b.logits);
    if(count){S.tot=[S.tot[0]+a.work,S.tot[1]+b.work];S.last={a:[a.tasted,a.work],b:[b.tasted,b.work]}}
    now={top:strongest(p,20),same:p.every((v,i)=>v===q[i]),look:b.look};draw(animate)}
  function draw(animate=true){const n=S.words.length,[t,w]=S.last.a,[t2,w2]=S.last.b,fresh=S.words.map((_,i)=>i).filter(i=>i>=n-t);
    const heads=HOOD.map((h,j)=>{const[l,k]=h.id.split('.');return{c:'h'+(j+1),name:'',t:Object.fromEntries(looks(now.look[l][k],S.words,-1).slice(0,2).map(x=>[x.i,x.p]))}});
    UI.scene({path:S.words.map((w,i)=>(i<S.hand?'^':'')+UI.name(w)),heads,fan:S.ended?null:now.top.slice(0,5).map(x=>[UI.name(x.w),x.p]),...(S.keep?{marks:true,kv:MODEL.KV,fresh}:{retaste:true})},animate);
    path(S.words,{kinds:KINDS,swap});K(S.keep);
    const two=(x,y)=>[{w:'keeps scent',p:x,text:SIM.million(x),cut:!S.keep},{w:'keeps nothing',p:y,text:SIM.million(y),cut:S.keep}];
    UI.bars(b1,two(w,w2),null,{wide:true});UI.bars(b2,two(...S.tot),null,{wide:true});
    f1.textContent=`Words tasted, burrow included: ${t} with scent, ${t2} without.${now.same?' The pulls are exactly the same.':''}`;
    f4.textContent=S.keep?`${n+1} marks × ${(2*MODEL.L*MODEL.KV*32).toLocaleString('en')} numbers = ${Math.round((n+1)*2*MODEL.L*MODEL.KV*32*4/1024)} KB. If every head kept its own scent, it would be twice that.`:'Nothing. The price is paid in work instead.';
    UI.bars(b5,now.top.slice(0,5),full()||S.ended?null:r=>lay(r));
    UI.can(!full()&&!S.ended,hist.length>0,S.ended?'the story ends here':full()?'the field is full':'')}
  const keep=()=>hist.push(JSON.stringify({...S,keep:undefined}));
  function lay(x){keep();if(x.w==='[EOS]'){S.ended=true;draw();return}S.words.push(x.w);move();UI.say(`Laid: ${UI.name(x.w)}`)}
  function swap(i,b){keep();const was=S.words;S.words=swapped(was,was[i],b);SIM.trim(C,1+S.words.findIndex((w,j)=>w!==was[j]));move(false);UI.say(`Swapped in ${b}. ${S.last.a[0]} words tasted again.`)}
  UI.controls({next:()=>{let z=Math.random()*now.top.reduce((a,x)=>a+x.p,0);for(const x of now.top){z-=x.p;if(z<=0)return lay(x)}lay(now.top[0])},
    back:()=>{S={...JSON.parse(hist.pop()),keep:S.keep};C=MODEL.cache();move(true,false)}});
  pick(SIM.tries[0])}};
