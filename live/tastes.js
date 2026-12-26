/* What a stone tastes like: the model's own word vectors, and the pieces it cuts words into. */
const SIM={id:'tastes',kick:'tokens and embeddings',title:'What a stone tastes like',sub:'Words used alike taste alike',len:12,max:10,
 alt:'A snake lying over three words, each with a drop opened to show some of the numbers in its taste.',
 lists:{animals:['cat','kitten','dog','bird','butterfly','fish','fox','bear'],places:['pond','lake','river','forest','garden','cave','house'],feelings:['happy','joyful','sad','proud','brave','scared'],colours:['red','blue','green','yellow'],people:['king','queen','boy','girl','teacher'],deeds:['ran','walked','sang','danced','swam']},
 cuts:['pond','ponds','purring','sleepily','unhappy','strawberry','dragonfly','snake'],
 unit(w){const v=MODEL.taste(MODEL.ID.get(w)),n=Math.hypot(...v);return Array.from(v,x=>x/n)},
 alike(a,b){const x=SIM.unit(a),y=SIM.unit(b);return x.reduce((s,v,i)=>s+v*y[i],0)},
 near(w,n){const u=SIM.unit(w);return MODEL.V.filter(x=>x!==w&&/^[a-z]{2,}$/.test(x)).map(x=>({w:x,p:u.reduce((s,v,i)=>s+v*SIM.table(x)[i],0)})).sort((a,b)=>b.p-a.p).slice(0,n)},
 table(w){const t=SIM.units||(SIM.units=new Map());if(!t.has(w))t.set(w,SIM.unit(w));return t.get(w)},
 // the longest stone that fits, again and again: how this model's tokenizer cuts a word
 cut(w){const out=[];let i=0;while(i<w.length){let j=w.length;while(!MODEL.ID.has((i?'##':'')+w.slice(i,j)))j--;out.push((i?'##':'')+w.slice(i,j));i=j}return out},
 tries:[
 {id:'alike',label:'Two alike, one not',words:['cat','kitten','pond'],on:1,
  say:`Nobody told the model that a ${W('kitten')} is a young ${W('cat')}. It only ever saw which words turn up in the same kinds of places, and that was enough: their tastes are far closer to each other than either is to ${W('pond')}.`,
  ml:`Each word is a learned vector of 128 numbers. Likeness is the cosine of the angle between two of them: 1 is the same direction, 0 is unrelated.`},
 {id:'hop',label:'Hop to a neighbour',words:['pond','river','king'],on:0,
  say:`The words that taste most like ${W('pond')} are other waters: ${W('lake')} comes first. Tap one to put it on the path, then tap one of its neighbours, and wander.`,
  ml:`Nearest neighbours in embedding space, among the model's whole words.`},
 {id:'sad',label:'Opposites',words:['happy','joyful','sad'],on:0,
  say:`${W('joyful')} is nearest to ${W('happy')}, as you'd hope. But ${W('sad')} is close too. Opposites turn up in the same places, so they taste alike: the taste holds how a word is used, not quite what it means.`,
  ml:`A known limit of vectors learned from context: antonyms share contexts, so they end up near each other.`},
 {id:'cut',label:'Cut into stones',cut:'snake',
  say:`Not every word has a stone of its own. ${W('snake')} is missing from this snake's set, so it takes two: ${W('sn')} and ${W('ake')}. Neither means anything alone; the strata below have to put them together.`,
  ml:`Tokenization: this model has 4,019 tokens. A word outside that list is covered by the longest pieces that fit.`}],
 main(){let S,hist=[];
  const pick=UI.tries(t=>{S=t.cut?{cut:t.cut}:{words:[...t.words],on:t.on};hist=[];update(false)});
  const s1=UI.section('Three words','tap one to work on it'),slots=UI.row(s1),like=UI.make('div');s1.append(like);
  const s2=UI.section('Tastes most like it','tap one to lay it'),box=UI.make('div');s2.append(box);
  const s4=UI.section('Cut a word into stones'),cuts=UI.row(s4);cuts.append(...SIM.cuts.map(w=>UI.btn('opt',w,()=>{keep();S={cut:w};update(false)})));const pieces=UI.fine(s4);
  const s3=UI.section('Lay another word'),lists=UI.make('div');s3.append(lists);
  UI.about('The tastes, the likenesses and the pieces are the real model’s own. '+MODEL_NOTE,'A taste has 128 numbers. The drops show eight of them, the eight that differ most among the words offered here, and the middle of a drop stands for zero. The likeness is worked out from all 128.');
  const offered=Object.values(SIM.lists).flat(),cols=(()=>{const U=offered.map(SIM.table),sd=U[0].map((_,j)=>{const m=U.reduce((a,u)=>a+u[j],0)/U.length;return Math.sqrt(U.reduce((a,u)=>a+(u[j]-m)**2,0)/U.length)});
    return{pick:sd.map((v,j)=>[v,j]).sort((a,b)=>b[0]-a[0]).slice(0,8).map(x=>x[1]),sd}})();
  const bars=w=>cols.pick.map(j=>.55+.25*SIM.table(w)[j]/cols.sd[j]);
  const keep=()=>hist.push(JSON.stringify(S)),lay=w=>{if(!S.words)S={words:['cat','kitten','pond'],on:0};else keep();S.words[S.on]=w;update();UI.say(`Laid: ${w}`)};
  function update(animate=true){
    if(S.cut){const p=SIM.cut(S.cut);UI.scene({path:p.map(UI.name),note:{h:S.cut,lines:[p.length===1?'one stone':p.length+' stones']}},animate);
      pieces.textContent=`${S.cut}: ${p.map(UI.name).join('  ')}`}
    else{const[a,b,c]=S.words,L=(x,y)=>`${x} · ${y}  ${SIM.alike(x,y).toFixed(2)}`;pieces.textContent='';
      UI.scene({path:[a,'and',b,'and',c],tastes:S.words.map((w,j)=>({i:j*2,v:bars(w),name:w})),tx:170,gap:170,note:{xy:[700,215],h:'how alike (1 = the same)',lines:[L(a,b),L(b,c),L(a,c)]}},animate)}
    s1.hidden=s2.hidden=!!S.cut;[...cuts.children].forEach(b=>b.setAttribute('aria-pressed',b.textContent===S.cut));
    if(S.words){slots.replaceChildren(...S.words.map((w,i)=>{const b=UI.btn('opt',w,()=>{S.on=i;update()});b.setAttribute('aria-pressed',i===S.on);return b}));
      UI.bars(box,SIM.near(S.words[S.on],8).map(x=>({...x,text:x.p.toFixed(2)})),r=>lay(r.w))}
    lists.replaceChildren(...Object.entries(SIM.lists).map(([k,ws])=>{const r=UI.make('div','row lists');r.append(UI.make('span','fine',k),...ws.map(w=>UI.btn('word',w,()=>lay(w))));return r}));
    UI.can(!!S.words,hist.length>0)}
  // Next hops to the nearest word that isn't on the path yet
  UI.controls({label:'Hop to the nearest',next:()=>lay(SIM.near(S.words[S.on],12).find(x=>!S.words.includes(x.w)&&!hist.some(h=>h.includes(`"${x.w}"`))).w),back:()=>{S=JSON.parse(hist.pop());update()}});
  pick(SIM.tries[0])}};
