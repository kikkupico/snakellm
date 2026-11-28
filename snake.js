/* GenAI Park, the snake edition.
   A language model drawn as a snake crawling across a field.
   - The body is the text so far: one segment per token, laid at the front.
     Segments never move once laid (that is the KV cache, and the point of "no slithering").
   - Spots ahead are candidate next tokens; their size is the probability.
   - Attention heads are heads on necks that sprout from the front and reach back.
   Each chapter is a list of explicit scene states; the engine only tweens between them. */

const NS='http://www.w3.org/2000/svg';
const $=s=>document.querySelector(s);
function el(n,a,p){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
const W=x=>`<span class="w">${x}</span>`;

/* ---------- the route the snake lays its body along (fixed for every chapter) ---------- */
const CP=[[40,330],[170,372],[300,338],[420,388],[540,350],[650,392],[765,345],[842,255],[795,160],[665,128],[530,168],[400,128],[270,165],[150,128],[60,170]];
const R=[];
{const P=[CP[0],...CP,CP[CP.length-1]];
 for(let i=1;i<P.length-2;i++){const p0=P[i-1],p1=P[i],p2=P[i+1],p3=P[i+2];
  for(let k=0;k<40;k++){const t=k/40,t2=t*t,t3=t2*t;
   const f=(a,b,c,d)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);
   R.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])])}}
 R.push(CP[CP.length-1])}
const CUM=[0];for(let i=1;i<R.length;i++)CUM.push(CUM[i-1]+Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]));
const RLEN=CUM[CUM.length-1];
function at(s){
  if(s>=RLEN){const a=R[R.length-2],b=R[R.length-1],an=Math.atan2(b[1]-a[1],b[0]-a[0]),d=s-RLEN;return{x:b[0]+Math.cos(an)*d,y:b[1]+Math.sin(an)*d,a:an}}
  if(s<0)s=0;
  let lo=0,hi=CUM.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(CUM[m]<=s)lo=m;else hi=m}
  const a=R[lo],b=R[hi],f=(s-CUM[lo])/(CUM[hi]-CUM[lo]||1);
  return{x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,a:Math.atan2(b[1]-a[1],b[0]-a[0])}}
const CENTER=[450,255];
const S0=26;

/* ---------- chapters ---------- */
const H1={c:'h1'},H2={c:'h2'},H3={c:'h3'};
const S=['a','cat','sat','by','the','pond','and','then','it'];
const SD=['a','duck','sat','by','the','pond','and','then','it'];
const L=['a','cat','sat','by','the','pond','all','day','under','a','warm','sun','while','birds','sang','and','then','it'];
const LD=L.map(w=>w==='cat'?'duck':w);
const L2=[...L,'purred','and','then','it'];
const FAN0=[['purred',.34],['slept',.36],['swam',.14],['ran',.1],['quacked',.06]];
const QC=['^2','^bags','^of','^3','^cats','^plus','^1','^cat','^?'];
const WK=['~2','~×','~3','~=','~6','~,','~6','~+','~1','~=','~7'];
const QR=['^who','^won','^the','^2031','^cup','^?'];

const CH=[
{id:'snake',yr:'Start here',title:'The snake',sub:'Text as a body that grows at the front',max:10,steps:[
 {body:['a'],cap:`This is a snake on a field. Its body is the text so far, one segment per word. Right now it is one word long: ${W('a')}.`,
  ml:`A sequence of tokens <b>x₁ … xₜ</b>, here with t = 1. Where a segment lies on the field is only where the snake crawled; what matters is the order.`},
 {body:S.slice(0,5),cap:`It grows only at the front. Each new segment is laid ahead of the last, and every earlier segment stays exactly where it was laid. It crawls, but nothing behind the front ever moves.`,
  ml:`Generation is autoregressive: append one token at a time. Earlier tokens are never revised.`},
 {body:S,fan:FAN0,cap:`Before each move, the front tastes the spots ahead. Each spot is a word it could lay next, and the size of its glow is how strongly that word pulls.`,
  ml:`The model outputs a probability for every token in its vocabulary: <b>p(xₜ₊₁ | x₁ … xₜ)</b>. Only the top five are drawn.`},
 {body:[...S,'purred'],cap:`One spot is drawn by chance, in proportion to its pull. This time it was ${W('purred')}, though ${W('slept')} pulled slightly harder. The body extends onto it, and the next move starts from there.`,
  ml:`Sampling: draw the next token from the distribution, append it, repeat.`},
 {body:S,fan:[['purred',.22],['slept',.24],['swam',.2],['ran',.18],['quacked',.16]],cap:`Temperature sets how much the weak pulls count. Turn it up and the glows even out: the snake wanders into odd words.`,
  ml:`Temperature <b>T</b> divides the scores before the softmax. T &gt; 1 flattens the distribution.`},
 {body:S,fan:[['purred',.12],['slept',.83],['swam',.03],['ran',.01],['quacked',.01]],cap:`Turn it down and the strongest pull wins almost every time: safe, and soon repetitive.`,
  ml:`T &lt; 1 sharpens it. As T → 0 the model always takes the top token (greedy decoding).`},
 {body:S,fan:FAN0,cap:`Every chapter after this answers one question: <em>how does the front decide the pulls?</em> First by counting the last segment or two, then by swallowing the body, then by growing many heads.`,
  ml:`The chapters differ in how <b>p(xₜ₊₁ | x₁ … xₜ)</b> is computed from the context. This edition covers the language-model line; images, diffusion and the rest are in the graph view.`},
]},

{id:'1948',yr:'1948',title:'The short-sighted snake',sub:'n-gram models: count what followed the neck',max:10,steps:[
 {body:S,sight:2,cap:`This snake can see only its neck: the last two segments. Everything further back is out of sight, so it is drawn faded.`,
  ml:`An n-gram model (here n = 3) conditions only on the previous n − 1 tokens.`},
 {body:S,sight:2,note:{h:'tracks after “then it”',lines:['slept 31 · purred 20 · swam 18','ran 17 · quacked 14']},fan:[['purred',.2],['slept',.31],['swam',.18],['ran',.17],['quacked',.14]],
  cap:`Millions of snakes crossed this field before it. The model counted where they went after ${W('then it')}, and each spot pulls in proportion to its count.`,
  ml:`<b>p(xₜ₊₁ | xₜ₋₁, xₜ) = count(xₜ₋₁ xₜ xₜ₊₁) / count(xₜ₋₁ xₜ)</b>. Shannon, 1948.`},
 {body:SD,sight:2,note:{h:'tracks after “then it”',lines:['slept 31 · purred 20 · swam 18','ran 17 · quacked 14']},fan:[['purred',.2],['slept',.31],['swam',.18],['ran',.17],['quacked',.14]],
  cap:`Swap the cat for a duck. The neck is the same, so the pulls are the same: a duck that purrs is as likely as a cat that swims. The rest of the body might as well not be there.`,
  ml:`Anything outside the window has no effect on the prediction.`},
 {body:['a','duck','sat','by','the','pond','quietly'],sight:2,note:{h:'tracks after “pond quietly”',lines:['none']},
  cap:`Worse, if the neck was never seen in the tracks, there is nothing to follow. A longer neck sees more of the body, but is seen less often.`,
  ml:`Unseen n-grams have zero counts (sparsity), and a larger n makes it worse, so counts have to be smoothed. <b>Left open:</b> use the whole body, not just the neck.`},
]},

{id:'1990',yr:'1990 · 1997',title:'The snake that swallows',sub:'Recurrent networks and LSTM: carry the past in one lump',max:18,steps:[
 {body:['a','cat'],lump:[['a',.6],['cat',1]],dim:true,cap:`This snake swallows each word as it lays it. Everything swallowed is mixed into a single lump, carried just behind the front.`,
  ml:`A recurrent network keeps one hidden state, updated once per token: <b>hₜ = f(hₜ₋₁, xₜ)</b>.`},
 {body:S,lump:[['cat',.6],['pond',.5],['and',.4],['then',.8],['it',1]],dim:true,fan:[['purred',.36],['slept',.3],['swam',.14],['ran',.12],['quacked',.08]],
  cap:`It never looks back. The body behind is only a trail; the pulls come from the lump alone. The cat is still in there, so ${W('purred')} pulls.`,
  ml:`The prediction depends on <b>hₜ</b> only: <b>p(xₜ₊₁ | hₜ)</b>.`},
 {body:SD,lump:[['duck',.6],['pond',.5],['and',.4],['then',.8],['it',1]],dim:true,fan:[['purred',.1],['swam',.34],['quacked',.26],['slept',.2],['ran',.1]],
  cap:`With a duck at the start the lump tastes of duck, and ${W('swam')} pulls instead. Unlike the short-sighted snake, the start of the body still counts.`,
  ml:`Information from the first token reaches the prediction through the chain of hidden states.`},
 {body:L,lump:[['cat',.12],['sun',.35],['birds',.5],['sang',.6],['then',.8],['it',1]],dim:true,fan:[['purred',.22],['slept',.24],['swam',.2],['ran',.18],['quacked',.16]],
  cap:`But the lump never gets bigger. Each word swallowed crowds the older ones, and after a long stretch the cat has nearly dissolved: the pulls are almost even again.`,
  ml:`A fixed-size <b>hₜ</b> must compress the whole prefix, and the training signal fades over many steps (vanishing gradients), so plain RNNs lose long-range information.`},
 {body:L,lump:[['cat',.95],['sun',.2],['birds',.3],['sang',.3],['then',.7],['it',1]],dim:true,fan:[['purred',.4],['slept',.3],['swam',.12],['ran',.1],['quacked',.08]],
  cap:`The LSTM gives the stomach gates. It learns to keep ${W('cat')} whole and let the filler pass through, so the cat still pulls a long way on.`,
  ml:`An LSTM (1997) adds a cell state with learned input, forget and output gates, so information can be carried across many steps.`},
 {body:L,lump:[['cat',.95],['sun',.2],['birds',.3],['sang',.3],['then',.7],['it',1]],dim:true,
  cap:`Still, everything must squeeze through one lump, and each word has to wait for the one before it to be swallowed. The next snake stops swallowing.`,
  ml:`Step t can't be computed before step t − 1, so training can't run in parallel across positions. <b>Left open:</b> a memory that doesn't have to compress.`},
]},

{id:'2017',yr:'2017',title:'The many-headed snake',sub:'The transformer: no lump, reach back to the whole body',max:18,hydra:true,steps:[
 {body:S,cap:`No lump and no swallowing. This snake keeps its whole body in view, and its front grows several heads on long necks.`,
  ml:`A transformer keeps every earlier token's representation; there is no single running state. Three heads are drawn; real models have dozens per layer.`},
 {body:S,heads:[{...H1,name:'who is “it”?',t:{1:.78,5:.12,0:.1}}],
  cap:`Each head can reach back to any segment. This one is looking for what ${W('it')} refers to, and it bites on ${W('cat')}, seven segments back. Its dashed threads are the segments it glances at too.`,
  ml:`A head scores every earlier position by how well its query matches that position's key, then takes a softmax: weights <b>αₜⱼ</b>.`},
 {body:S,heads:[{...H1,name:'who is “it”?',t:{1:.78,5:.12,0:.1}},{...H2,name:'just before',t:{7:.65,6:.35}},{...H3,name:'where?',t:{5:.7,3:.3}}],
  cap:`The other heads look for other things: one at the words just before, one at where the scene is. They all reach at once, and none has to pass through another.`,
  ml:`Multi-head attention: several heads, each with its own query, key and value projections, computed in parallel.`},
 {body:S,heads:[{...H1,name:'who is “it”?',t:{1:.78,5:.12,0:.1}},{...H2,name:'just before',t:{7:.65,6:.35}},{...H3,name:'where?',t:{5:.7,3:.3}}],fan:[['purred',.62],['slept',.24],['swam',.07],['ran',.04],['quacked',.03]],
  cap:`What the heads bring back is mixed at the front, and that sets the pulls. Distance doesn't weaken a bite: the cat counts as much as if it were the last word.`,
  ml:`Each head returns a weighted average of value vectors. The heads' outputs are concatenated and projected, then the result goes on to the output distribution.`},
 {body:[...S,'purred'],heads:[{...H1,name:'who is “it”?',t:{1:.6,8:.3,0:.1}},{...H2,name:'just before',t:{9:.75,8:.25}},{...H3,name:'where?',t:{5:.6,3:.4}}],
  cap:`After each move, every head re-aims from the new front. The old segments haven't moved, so what each one offers a head was worked out once and is simply read again.`,
  ml:`Attention weights are recomputed at every step, but earlier tokens' keys and values never change, so they are cached (the KV cache).`},
 {body:SD,heads:[{...H1,name:'who is “it”?',t:{1:.8,5:.12,0:.08}},{...H2,name:'just before',t:{7:.65,6:.35}},{...H3,name:'where?',t:{5:.7,3:.3}}],fan:[['purred',.04],['swam',.58],['quacked',.22],['slept',.12],['ran',.04]],
  cap:`With a duck, the first head bites on ${W('duck')} and the pulls swing to ${W('swam')}.`,
  ml:`The same weights, a different context, a different distribution.`},
 {body:L,reachAll:true,heads:[{...H1,name:'who is “it”?',t:{1:.7,13:.18,17:.12}},{...H2,name:'just before',t:{16:.7,15:.3}},{...H3,name:'where?',t:{5:.6,11:.4}}],fan:[['purred',.55],['slept',.25],['sang',.1],['ran',.06],['swam',.04]],
  cap:`On a long body the cat is still one bite away. The price is that every new front can reach every segment, so a body of n segments costs about n² reaches in all.`,
  ml:`Attention costs <b>O(n²)</b> in sequence length, which is why long contexts are expensive.`},
 {body:L,terrain:true,heads:[{...H1,name:'who is “it”?',t:{1:.7,13:.18,17:.12}},{...H2,name:'just before',t:{16:.7,15:.3}},{...H3,name:'where?',t:{5:.6,11:.4}}],fan:[['purred',.55],['slept',.25],['sang',.1],['ran',.06],['swam',.04]],
  cap:`Between bites, the ground under the front nudges it too. The lie of the land is the same everywhere on the field and was shaped in training; it doesn't look at the body at all.`,
  ml:`Each layer is attention (mixing across positions) followed by an MLP applied to each position on its own. Real models stack dozens of these layers, each reading the one below.`},
]},

{id:'window',yr:'2017 on',title:'How long it can grow',sub:'The context window: the tail crumbles away',max:23,hydra:true,steps:[
 {body:L,window:20,cap:`Every snake of this kind has a maximum length, its context window. This one holds 20 segments, and for now the whole body fits.`,
  ml:`The model attends to at most <b>N</b> tokens, its context length.`},
 {body:L2,window:20,cap:`Grow past that, and the tail crumbles away from the back: here ${W('a')} and ${W('cat')} are gone. The segments that are left haven't moved; the oldest ones are simply gone, and no head can reach them.`,
  ml:`Tokens beyond the window have no influence at all.`},
 {body:L2,window:20,heads:[{...H1,name:'who is “it”?',t:{13:.6,11:.25,17:.15}},{...H2,name:'just before',t:{20:.7,19:.3}}],fan:[['sang',.32],['flew',.28],['slept',.2],['purred',.12],['swam',.08]],
  cap:`Now when a head asks who ${W('it')} is, the cat is gone. The nearest candidate left is ${W('birds')}, and the snake carries on as if the birds were the subject.`,
  ml:`With the referent out of the window, the model resolves the reference to whatever remains, fluently and wrongly.`},
]},

{id:'2018',yr:'2018–20',title:'Lay the body by hand',sub:'Pretraining and prompting: the task goes in the body',max:10,hydra:true,steps:[
 {body:['^cat','^purrs','^;','^duck','^quacks','^;','^dog'],cap:`The snake doesn't have to start from a single segment. A prompt is body you lay down by hand, marked in blue, and the snake grows on from its end.`,
  ml:`A prompt is a prefix x₁ … xₖ written by the user; generation continues it.`},
 {body:['^cat','^purrs','^;','^duck','^quacks','^;','^dog'],heads:[{...H1,name:'what came after?',t:{4:.55,1:.45}}],
  cap:`One head has learned a trick: find the earlier segments that played the same part as this one, and look at what came after them. Here, after each animal came its sound.`,
  ml:`An induction head attends to the tokens that followed earlier occurrences of a similar pattern, so the model can continue the pattern.`},
 {body:['^cat','^purrs','^;','^duck','^quacks','^;','^dog'],heads:[{...H1,name:'what came after?',t:{4:.55,1:.45}}],fan:[['barks',.82],['purrs',.06],['quacks',.06],['sat',.06]],
  cap:`So ${W('barks')} pulls hardest, though nobody trained this snake on this task. The task was in the body.`,
  ml:`In-context learning: a few examples in the prompt change the output distribution, with no change to the weights.`},
 {body:['^cat','^purrs','^;','^duck','^quacks','^;','^dog','barks'],
  cap:`Train one snake on everything, then point it at a task by what you lay down first. That replaced training a separate snake for every task.`,
  ml:`Pretraining on a broad corpus, then prompting (GPT-2, 2019; GPT-3, 2020), replaced one model per task.`},
]},

{id:'2022',yr:'2022',title:'Lay the working first',sub:'Chain of thought: the answer is easier with more body',max:22,hydra:true,steps:[
 {body:QC,heads:[{...H1,name:'numbers',t:{0:.4,3:.4,6:.2}}],fan:[['6',.3],['7',.28],['5',.22],['8',.2]],
  cap:`Asked straight out, the front must find the answer in one move, with only what its heads can mix in one go. The pulls are spread: ${W('6')}, ${W('7')}, ${W('5')} and ${W('8')} all look plausible.`,
  ml:`With no intermediate tokens, the model has to compute the answer within a single forward pass.`},
 {body:[...QC,...WK.slice(0,5)],heads:[{...H1,name:'numbers',t:{9:.5,11:.5}}],
  cap:`Chain of thought: instead of answering, the snake lays its working first, marked in amber. Each small move is easy. To lay ${W('6')}, the heads only need to find ${W('2')} and ${W('3')}.`,
  ml:`Prompting or training the model to write intermediate steps before the answer.`},
 {body:[...QC,...WK,'~so'],heads:[{...H1,name:'the result',t:{19:.8,13:.2}}],fan:[['7',.92],['6',.04],['8',.04]],
  cap:`By the time it reaches the answer, the answer is already in its body. A head bites on the ${W('7')} it wrote, and ${W('7')} pulls almost alone.`,
  ml:`Later positions attend to the intermediate tokens, so a hard computation is split across many forward passes.`},
 {body:[...QC,...WK,'~so','7'],
  cap:`The working isn't decoration. It is extra body, and the body is the only memory this snake has.`,
  ml:`The generated text is the model's only scratch space between steps.`},
]},

{id:'2023',yr:'2023',title:'Grafted segments',sub:'Retrieval and tools: other systems lay segments too',max:16,hydra:true,steps:[
 {body:QR,fan:[['Reds',.34],['Blues',.33],['Greens',.33]],
  cap:`Ask about something that never crossed the field, and no spot pulls harder than the rest. The snake will still pick one, and lay it just as smoothly.`,
  ml:`Facts absent from the training data can't be recalled, and sampling still produces a fluent answer (hallucination).`},
 {body:[...QR,'search','2031','cup'],
  cap:`So it is taught to lay a request instead: a few segments that a search tool will read.`,
  ml:`Tool use: the model emits a structured call, and generation pauses while the tool runs.`},
 {body:[...QR,'search','2031','cup','+Blues','+beat','+Reds','+2–1'],
  cap:`The tool grafts its answer onto the front, marked in red. The snake didn't make these segments, but they sit in its body like any others.`,
  ml:`Retrieved text or tool output is inserted into the context.`},
 {body:[...QR,'search','2031','cup','+Blues','+beat','+Reds','+2–1','so'],heads:[{...H1,name:'who won?',t:{9:.82,1:.18}}],fan:[['Blues',.94],['Reds',.04],['Greens',.02]],
  cap:`Now a head bites on ${W('Blues')}, and ${W('Blues')} pulls almost alone. Change what the tool grafts on, and you change the answer.`,
  ml:`The fact now lives in the context, not the weights, and the answer is only as good as what was retrieved.`},
]},
];

/* ---------- static field ---------- */
const svg=$('#stage');
let rnd=7;const rand=()=>(rnd=(rnd*16807)%2147483647)/2147483647;
el('clipPath',{id:'fclip'},el('defs',{},svg)).appendChild(document.createElementNS(NS,'rect'));
const gField=el('g',{'clip-path':'url(#fclip)'},svg);
{const r=svg.querySelector('#fclip rect');r.setAttribute('width',900);r.setAttribute('height',560);r.setAttribute('rx',14)}
el('rect',{x:0,y:0,width:900,height:560,rx:14,class:'fieldbg'},gField);
for(let i=0;i<9;i++)el('ellipse',{cx:rand()*900,cy:rand()*560,rx:60+rand()*120,ry:30+rand()*60,class:'blot'},gField);
const HILLS=[[700,470,90],[230,470,70],[560,245,80],[300,250,60],[820,60,70],[120,40,60]];
const gCont=el('g',{},gField);
const contours=HILLS.map(([cx,cy,r])=>{const rings=[];for(let k=1;k<=3;k++){const rr=r*k/3;let d='';for(let j=0;j<=36;j++){const a=j/36*Math.PI*2,w=1+.12*Math.sin(a*3+cx)+.08*Math.cos(a*5+cy);const x=cx+Math.cos(a)*rr*1.5*w,y=cy+Math.sin(a)*rr*.8*w;d+=(j?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}rings.push(el('path',{d:d+'Z',class:'contour'},gCont))}return{cx,cy,rings}});
for(let i=0;i<70;i++){const x=rand()*900,y=rand()*560;el('path',{d:`M${x} ${y}l-2 -6M${x} ${y}l1 -7M${x} ${y}l4 -5`,class:'tuft'},gField)}
const gScene=el('g',{},svg);

/* ---------- drawing ---------- */
const parse=t=>{const c=t[0],m={'^':'prompt','~':'work','+':'tool'}[c];return m?{w:t.slice(1),src:m}:{w:t,src:''}};
const spacing=ch=>Math.min(86,(RLEN-60)/(ch.max+2));
const unit=(x,y)=>{const l=Math.hypot(x,y)||1;return[x/l,y/l]};
function towardC(p){return unit(CENTER[0]-p.x,CENTER[1]-p.y)}
function chipW(t){return 14+t.length*7.6}

function headIdle(i,F){const u=towardC(F);const base=Math.atan2(u[1],u[0]);const a=base+(i-1)*.62;return{x:F.x+Math.cos(a)*42,y:F.y+Math.sin(a)*42}}

function draw(ch,st,k){
  gScene.replaceChildren();
  const sp=spacing(ch),segs=st.body.map(parse),n=segs.length;
  const sOf=i=>S0+i*sp;
  const sLast=k.sLast, sEnd=sLast+12;
  const live=st.window?Math.max(0,n-st.window):0;
  const sStart=live?sOf(live)-sp*.5:S0-16;
  const reached=i=>sOf(i)<=sLast+.5;
  const lumpS=sLast-sp*.55;
  // width depends only on distance from the tail, so laying new segments never reshapes old ones
  const wAt=(s,bare)=>{const f=Math.max(0,Math.min(1,(s-(S0-16))/150));let w=3+15*Math.pow(f,.55);if(st.lump&&!bare)w+=17*Math.exp(-(((s-lumpS)/24)**2));return w};
  const g=el('g',{},gScene);

  // crumbled tail
  if(live)el('path',{d:pathAlong(S0-16,sStart),class:'ghost'},g);
  // sight halo (n-gram)
  if(st.sight)el('path',{d:pathAlong(sOf(n-st.sight)-sp*.5,sEnd+20),class:'sight','stroke-width':54},g);
  // terrain lit near the front
  const F=at(sEnd);
  contours.forEach(h=>h.rings.forEach(r=>r.setAttribute('class','contour')));
  if(st.terrain){let best=null,bd=1e9;contours.forEach(h=>{const d=Math.hypot(h.cx-F.x,h.cy-F.y);if(d<bd){bd=d;best=h}});best.rings.forEach(r=>r.setAttribute('class','contour lit'))}

  // body outline
  const L=[],Rr=[];
  for(let s=sStart;s<=sEnd;s+=3){const p=at(s),w=wAt(s)/2,nx=-Math.sin(p.a),ny=Math.cos(p.a);L.push([p.x+nx*w,p.y+ny*w]);Rr.push([p.x-nx*w,p.y-ny*w])}
  const pts=[...L,...Rr.reverse()];
  el('path',{d:'M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z',class:'body'},g);
  // stripes for segments not written by the snake
  segs.forEach((sg,i)=>{if(!sg.src||i<live||!reached(i))return;const a=Math.max(sStart+4,sOf(i)-sp*.5),b=Math.min(sEnd-4,sOf(i)+sp*.5);if(b>a)el('path',{d:pathAlong(a,b),class:'stripe '+sg.src,'stroke-width':Math.max(3,wAt(sOf(i))*.42)},g)});
  el('path',{d:pathAlong(sStart+8,sEnd-4),class:'spine'},g);
  // faded parts: out of sight, or left behind by the swallowing snake
  const fadeTo=st.sight?sOf(n-st.sight)-sp*.5:st.dim?lumpS-sp*.4:null;
  if(fadeTo!==null&&fadeTo>sStart)el('path',{d:pathAlong(sStart,fadeTo),class:'fade','stroke-width':26},g);
  // scales at each segment
  segs.forEach((sg,i)=>{if(i<live||!reached(i))return;const p=at(sOf(i)),r=Math.max(2.5,wAt(sOf(i),1)*.24);el('rect',{x:-r,y:-r,width:2*r,height:2*r,transform:`translate(${p.x} ${p.y}) rotate(${p.a*180/Math.PI+45})`,class:'scale '+sg.src},g)});

  // head or crown
  const Fh=at(sEnd+6),deg=Fh.a*180/Math.PI;
  if(ch.hydra){
    el('ellipse',{cx:0,cy:0,rx:13,ry:12,transform:`translate(${Fh.x} ${Fh.y}) rotate(${deg})`,class:'crown'},g);
  }else{
    const hg=el('g',{transform:`translate(${Fh.x} ${Fh.y}) rotate(${deg})`},g);
    if(st.fan&&k.a>.3)el('path',{d:'M14 0L26 0M26 0L31 -4M26 0L31 4',class:'tongue',opacity:k.a},hg);
    el('path',{d:'M-8 -11C6 -12 18 -6 18 0C18 6 6 12 -8 11Z',class:'headshape'},hg);
    el('circle',{cx:6,cy:-5.5,r:2.2,class:'eye'},hg);el('circle',{cx:6,cy:5.5,r:2.2,class:'eye'},hg);
  }

  // word chips, on the side away from the field centre
  const gc=el('g',{},gScene);
  segs.forEach((sg,i)=>{if(!reached(i))return;const s=sOf(i),p=at(s),u=towardC(p),off=26;
    const x=p.x-u[0]*off,y=p.y-u[1]*off,w=chipW(sg.w);
    const cls='chip '+sg.src+(i<live?' gone':'')+((st.sight&&i<n-st.sight)||(st.dim&&i<n-1&&s<lumpS-sp*.4)?' dim':'');
    const cg=el('g',{class:cls},gc);el('rect',{x:x-w/2,y:y-11,width:w,height:22,rx:6},cg);el('text',{x,y:y+5,'text-anchor':'middle'},cg).textContent=sg.w});

  // heads on necks (attention)
  const Fn=at(sEnd);
  if(ch.hydra){
    const gn=el('g',{},gScene);
    if(st.reachAll)for(let i=live;i<n;i++){const p=at(sOf(i));el('line',{x1:Fn.x,y1:Fn.y,x2:p.x,y2:p.y,class:'allthread'},gn)}
    k.necks.forEach((nk,hi)=>{
      const cls='h'+(hi+1),E=nk.E,w=nk.w;
      const mx=(Fn.x+E.x)/2,my=(Fn.y+E.y)/2,d=Math.hypot(E.x-Fn.x,E.y-Fn.y),u=unit(CENTER[0]-mx,CENTER[1]-my);
      const bow=nk.idle?.2:Math.min(.55,90/(d+1)+.25);
      let ux=u[0],uy=u[1];if(Math.hypot(CENTER[0]-mx,CENTER[1]-my)<40){ux=0;uy=-1}
      const C={x:mx+ux*d*bow,y:my+uy*d*bow};
      const dd=`M${Fn.x} ${Fn.y}Q${C.x} ${C.y} ${E.x} ${E.y}`;
      el('path',{d:dd,class:'neckout','stroke-width':w+2.6},gn);
      el('path',{d:dd,class:'neck '+cls,'stroke-width':w},gn);
      (nk.threads||[]).forEach(t=>el('line',{x1:E.x,y1:E.y,x2:t.x,y2:t.y,class:'thread '+cls,'stroke-width':1+4*t.w,opacity:(.35+.6*t.w)*k.a},gn));
      const ang=Math.atan2(E.y-C.y,E.x-C.x)*180/Math.PI;
      const hg=el('g',{transform:`translate(${E.x} ${E.y}) rotate(${ang})`},gn);
      el('path',{d:'M-9 -9C4 -10 14 -5 14 0C14 5 4 10 -9 9Z',class:'nhead '+cls},hg);
      el('circle',{cx:6,cy:-4,r:1.8,class:'eye'},hg);
      if(nk.name&&!nk.idle){const lu=towardC(E);el('text',{x:E.x+lu[0]*30,y:E.y+lu[1]*30+4,'text-anchor':'middle',class:'nlab l'+(hi+1),opacity:k.a},gn).textContent=nk.name}
    });
  }

  // lump contents
  if(st.lump&&k.a>0){const p=at(lumpS),u=towardC(p),bx=p.x+u[0]*150-60,by=p.y+u[1]*150;
    note(['swallowed',...st.lump.map(l=>l[0])],bx,by,k.a,st.lump.map(l=>l[1]))}
  if(st.note&&k.a>0){const u=towardC(Fn);note([st.note.h,...st.note.lines],Fn.x+u[0]*120-60,Fn.y+u[1]*120,k.a)}

  // spots ahead
  if(st.fan&&k.a>0){const gf=el('g',{opacity:k.a},gScene);
    const P0=at(sLast+Math.max(sp*1.25,95)),O=Fh,v=[P0.x-O.x,P0.y-O.y];
    const angs=[0,.62,-.62,1.24,-1.24,1.8];
    st.fan.forEach(([w,p],i)=>{const a=angs[i],x=O.x+v[0]*Math.cos(a)-v[1]*Math.sin(a),y=O.y+v[0]*Math.sin(a)+v[1]*Math.cos(a);
      const r=8+22*Math.sqrt(p),u=unit(x-O.x,y-O.y);
      el('line',{x1:O.x,y1:O.y,x2:x-u[0]*r,y2:y-u[1]*r,class:'feeler'},gf);
      el('circle',{cx:x,cy:y,r,class:'spotc'},gf);
      const lx=x+u[0]*(r+6),ly=y+u[1]*(r+6)+5,anc=Math.abs(u[0])<.35?'middle':u[0]>0?'start':'end';
      el('text',{x:lx,y:ly+(anc==='middle'?(u[1]>0?8:-4):0),'text-anchor':anc,class:'spotl'},gf).textContent=w;
      el('text',{x,y:y+4,'text-anchor':'middle',class:'spotp'},gf).textContent=Math.round(p*100)+'%'})}
}
function pathAlong(a,b){let d='';for(let s=a;s<=b;s+=4){const p=at(s);d+=(d?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)}const p=at(b);return d+'L'+p.x.toFixed(1)+' '+p.y.toFixed(1)}
function note(lines,x,y,a,alph){const w=Math.max(...lines.map(l=>l.length))*7+22,h=lines.length*17+10;
  x=Math.max(8,Math.min(892-w,x-w/2));y=Math.max(8,Math.min(552-h,y-h/2));
  const g=el('g',{class:'note',opacity:a},gScene);el('rect',{x,y,width:w,height:h,rx:8},g);
  lines.forEach((l,i)=>{const t=el('text',{x:x+11,y:y+20+i*17,class:i?'':'h'},g);t.textContent=l;if(i&&alph)t.setAttribute('opacity',.25+.75*alph[i-1])})}

/* neck targets for a step */
function neckSpec(ch,st,sLast){
  if(!ch.hydra)return[];
  const sp=spacing(ch),F=at(sLast+12),hs=st.heads||[];
  return[0,1,2].map(hi=>{const h=hs.find(x=>x.c==='h'+(hi+1));
    if(!h)return{E:headIdle(hi,F),w:3,idle:true};
    const ent=Object.entries(h.t).map(([i,w])=>[+i,w]).sort((a,b)=>b[1]-a[1]);
    const seg=i=>{const p=at(S0+i*sp),u=towardC(p);return{x:p.x+u[0]*18,y:p.y+u[1]*18}};
    const top=seg(ent[0][0]);
    return{E:top,w:3+6*ent[0][1],name:h.name,threads:ent.slice(1).map(([i,w])=>({...seg(i),w}))}})}

/* ---------- state and animation ---------- */
let ci=0,si=0,shown=null,raf=0;
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
function show(c,s,animate=true){
  const ch=CH[c],st=ch.steps[s],sp=spacing(ch);
  const sTo=S0+(st.body.length-1)*sp;
  const necksTo=neckSpec(ch,st,sTo);
  const prev=shown&&shown.c===c?shown:null;
  let sFrom=sTo,grow=false;
  if(prev&&animate){const pb=CH[c].steps[prev.s].body;
    if(st.body.length>pb.length&&pb.every((w,i)=>st.body[i]===w)){sFrom=prev.sLast;grow=true}}
  const necksFrom=prev&&animate?prev.necks:null;
  cancelAnimationFrame(raf);
  const dur=grow?Math.min(1600,450+260*(st.body.length-CH[c].steps[prev.s].body.length)):necksFrom?550:380;
  const t0=performance.now();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame=now=>{let t=reduce?1:Math.min(1,(now-t0)/dur);const e=ease(t);
    const sL=sFrom+(sTo-sFrom)*e;
    const nk=necksTo.map((n,i)=>{const f=necksFrom&&necksFrom[i];if(!f)return n;
      return{...n,E:{x:f.E.x+(n.E.x-f.E.x)*e,y:f.E.y+(n.E.y-f.E.y)*e},w:f.w+(n.w-f.w)*e,threads:e>.6?n.threads:[]}});
    const a=grow?Math.max(0,(t-.65)/.35):Math.min(1,t*1.6);
    draw(ch,st,{sLast:sL,necks:grow?nk.map((n,i)=>n.idle?{...n,E:headIdle(i,at(sL+12))}:n):nk,a});
    if(t<1)raf=requestAnimationFrame(frame)};
  raf=requestAnimationFrame(frame);
  shown={c,s,sLast:sTo,necks:necksTo};
}

/* ---------- panel ---------- */
const sel=$('#chap'),stepsEl=$('#steps');
CH.forEach((ch,i)=>{const o=document.createElement('option');o.value=i;o.textContent=`${ch.yr} · ${ch.title}`;sel.appendChild(o)});
sel.onchange=()=>go(+sel.value,0);
function renderPanel(){
  const ch=CH[ci];sel.value=ci;
  $('#ehead').innerHTML=`<p class="kick">${ch.yr}</p><h2>${ch.title}</h2><p class="esub">${ch.sub}</p>`;
  stepsEl.innerHTML='';
  ch.steps.forEach((st,i)=>{const li=document.createElement('li');li.className=i<si?'past':i===si?'cur':'';
    li.innerHTML=`<p class="cap">${st.cap}</p>${st.ml?`<p class="ml">${st.ml}</p>`:''}`;li.onclick=()=>go(ci,i);stepsEl.appendChild(li)});
  const cur=stepsEl.children[si];if(cur)cur.scrollIntoView({block:'nearest'});
  $('#pos').textContent=`${si+1} / ${ch.steps.length}`;
  $('#prev').disabled=ci===0&&si===0;
  const last=si===ch.steps.length-1;
  $('#nextlab').textContent=last?(ci<CH.length-1?'Next chapter':'Done'):'Next';
  $('#next').disabled=last&&ci===CH.length-1;
}
function go(c,s){const fwd=c===ci&&s===si+1;ci=c;si=s;renderPanel();show(c,s,fwd);try{history.replaceState(null,'',`#${CH[c].id}/${s+1}`)}catch(e){}}
$('#next').onclick=()=>{const ch=CH[ci];if(si<ch.steps.length-1)go(ci,si+1);else if(ci<CH.length-1)go(ci+1,0)};
$('#prev').onclick=()=>{if(si>0)go(ci,si-1);else if(ci>0)go(ci-1,CH[ci-1].steps.length-1)};
addEventListener('keydown',e=>{if(e.target.closest('select'))return;if(e.key==='ArrowRight')$('#next').click();if(e.key==='ArrowLeft')$('#prev').click()});

/* theme */
const THMK='genai-park-theme',tb=$('#theme');
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
const syncT=()=>{tb.textContent=isDark()?'☀':'☾';tb.title=isDark()?'Light theme':'Dark theme'};
tb.onclick=()=>{const t=isDark()?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem(THMK,t)}catch(e){}syncT()};syncT();

{const m=location.hash.slice(1).split('/'),c=CH.findIndex(x=>x.id===m[0]);
 if(c>=0){ci=c;si=Math.max(0,Math.min(CH[c].steps.length-1,(+m[1]||1)-1))}}
renderPanel();show(ci,si,false);
