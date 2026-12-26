/* The two-word snake: no network at all, only a count of what followed what on the paths below. */
const SIM={id:'tracks',kick:'n-gram models',title:'The two-word snake',sub:'It counts the tracks others left, and nothing else',len:2,max:14,
 alt:'A very short snake on a field. Only the last words of the path are under its body.',
 paths:['a cat sat by the pond and then it purred .','a cat sat by the pond and then it slept .','a cat sat by the wall and then it purred .','a cat slept under the tree .',
  'a duck sat by the pond and then it swam .','a duck sat by the pond and then it quacked .','a duck swam on the pond all day .',
  'a dog sat by the wall and then it barked .','a dog ran to the tree and then it barked .','a dog ran to the pond and then it swam .','a dog slept by the wall all day .',
  'a rabbit sat under the tree and then it hopped .','a rabbit ran to the wall and then it slept .',
  'the cat saw the duck and then it ran .','the dog saw the cat and then it barked .','the dog saw the rabbit and then it ran .','the duck saw the dog and then it quacked .','the rabbit saw the dog and then it ran .'],
 kinds:{animal:['cat','duck','dog','rabbit','kitten'],place:['pond','wall','tree','river']},
 ctx:(words,n)=>['[start]',...words].slice(-n),
 // what followed these words on the paths, strongest first, and the paths they were found on
 follow(paths,ctx){const m=new Map(),on=[];paths.forEach((p,j)=>{const t=['[start]',...p.split(' ')];
   for(let i=0;i+ctx.length<t.length;i++)if(ctx.every((w,k)=>t[i+k]===w)){const w=t[i+ctx.length];m.set(w,(m.get(w)||0)+1);on.push([j,i-1])}});
   const n=[...m.values()].reduce((a,b)=>a+b,0);return{n,on,list:[...m].map(([w,c])=>({w,c,p:c/n})).sort((a,b)=>b.c-a.c)}},
 tries:[
 {id:'two',label:'Two words',path:'a cat sat by the pond and then it',n:2,
  say:`This snake's body covers two words, ${W('then it')}. It looks for every place where those two were laid before, and counts what came next. The cat is far behind its tail, so ${W('barked')} pulls harder than ${W('purred')}. Swap ${W('cat')} for ${W('duck')}: nothing changes.`,
  ml:`An n-gram model with n = 3: p(next | last two words) is a ratio of counts. Whatever is outside the window has no effect.`},
 {id:'long',label:'A longer body',path:'a cat sat by the pond and then it',n:8,
  say:`Stretch the body to eight words and it reaches the cat. Now only ${W('purred')} and ${W('slept')} pull, as they should. But look how few tracks are left to go by: two.`,
  ml:`A larger n sees more context, but each longer sequence has been seen far less often.`},
 {id:'none',label:'No tracks at all',path:'a cat sat by the river and then it',n:8,
  say:`Same long body, but the cat is by a ${W('river')}, and no path here has one. There is nothing to count, so the snake is stuck, though a pond would have told us plenty. To this snake two words are the same or different, never alike.`,
  ml:`Data sparsity. Real n-gram systems fall back to shorter contexts (backoff) or smooth the counts. Word vectors were the deeper fix.`},
 {id:'wear',label:'Wear in a track',path:'a kitten',n:2,
  say:`No path here has a kitten. Drop the body to one word and nothing helps, for ${W('kitten')} itself is unknown. So lay a path yourself: swap ${W('kitten')} for ${W('cat')}, press Next to the full stop, swap it back, and wear that path in. Now the snake knows a kitten.`,
  ml:`“Training” here is only adding to a table of counts. Nothing learned about cats carries over to kittens until kittens themselves are seen.`},
 {id:'mix',label:'Let it crawl',path:'a duck',n:2,
  say:`Press Next until the full stop. Every two steps follow a real track, but the whole may be a path nobody ever walked: a duck that barks, say. Go back and try again.`,
  ml:`Locally plausible, globally confused: the mark of a short context.`}],
 main(){let S,now,mine=[];const all=()=>[...SIM.paths,...mine];
  const pick=UI.tries(t=>{S={words:t.path.split(' '),n:t.n};S.hand=S.words.length;update(false)});
  const path=UI.path('tap an outlined word to swap it');
  const s1=UI.section('What came next','times counted'),box=UI.make('div');s1.append(box);const f1=UI.fine(s1);
  const s2=UI.section('Settings'),N=UI.slider(s2,'Body length',{min:1,max:9,text:v=>v+(v>1?' words':' word')},v=>{S.n=v;update(false)});
  const s3=UI.section('The tracks','every path this snake knows'),list=UI.make('div','tracks'),r3=UI.row(s3);
  const wear=UI.btn('opt','Wear this path in',()=>{mine.push(S.words.join(' '));update(false);UI.say('Path worn in.')}),wipe=UI.btn('opt','Forget mine',()=>{mine=[];update(false)});r3.append(wear,wipe);s3.append(list);const f3=UI.fine(s3);
  UI.about('Everything here is counted in front of you, from the paths listed above. There is no neural network on this page. The 18 paths were written for it.','Real n-gram models work the same way, on billions of words instead of a couple of hundred. Only the ground’s grain and the places of the words are just drawn.');
  const done=()=>S.words[S.words.length-1]==='.',full=()=>S.words.length>=SIM.max;
  function update(animate=true){const ctx=SIM.ctx(S.words,S.n);now=done()?{n:0,on:[],list:[]}:SIM.follow(all(),ctx);CH[0].len=S.n;
    const label=ctx.map(w=>w==='[start]'?'the burrow':w).join(' ');
    UI.scene({path:S.words.map((w,i)=>(i<S.hand?'^':'')+w),fan:now.n?now.list.slice(0,5).map(x=>[x.w,x.p]):null,note:now.n||done()?null:{h:'no tracks here',lines:['nothing to follow']}},animate);
    path(S.words,{from:S.words.length-S.n,kinds:SIM.kinds,swap:(i,b)=>{S.words[i]=b;update(false);UI.say(`Swapped in ${b}.`)}});
    UI.bars(box,now.list.map(x=>({...x,text:pct(x.p),side:'×'+x.c})),full()?null:r=>lay(r.w));
    f1.textContent=done()?'The path has ended.':now.n?`After “${label}”: ${now.n} ${now.n>1?'tracks':'track'}.`:`After “${label}”: no tracks.`;
    N(S.n);wear.disabled=!done()||all().includes(S.words.join(' '));wipe.hidden=!mine.length;
    f3.textContent=wear.disabled?(done()?'This path is already among them.':'A path can be worn in once it reaches its full stop.'):'';
    const hit=new Map(now.on);
    list.replaceChildren(...all().map((p,j)=>{const d=UI.make('p',hit.has(j)?'hit':''),t=p.split(' '),i=hit.get(j);
      if(i==null)d.textContent=p;else d.append(t.slice(0,Math.max(0,i)).join(' ')+' ',UI.make('b','',t.slice(Math.max(0,i),i+ctx.length).join(' ')),' ',UI.make('i','',t[i+ctx.length]),' '+t.slice(i+ctx.length+1).join(' '));
      if(j>=SIM.paths.length)d.append(UI.make('small','',' (yours)'));return d}));
    UI.can(now.n>0&&!full(),S.words.length>0,done()?'the path has ended':now.n?'':'nothing to follow')}
  function lay(w){S.words.push(w);update();UI.say(`Laid: ${w}`)}
  UI.controls({next:()=>{let z=Math.random();for(const x of now.list){z-=x.p;if(z<=0)return lay(x.w)}lay(now.list[0].w)},back:()=>{S.words.pop();S.hand=Math.min(S.hand,S.words.length);update()}});
  pick(SIM.tries[0])}};
