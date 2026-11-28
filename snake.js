/* GenAI Park, the snake edition.
   A language model drawn as a snake crawling out of its burrow across a field.
   - The path the snake leaves is the text. Words are laid on the ground and never move.
   - The body lies over the most recent stretch of path: that stretch is the context.
     The snake has a fixed length (the context window); at first part of it is still in the burrow.
     Once it is fully out, the tail slides off the start of the path and those words drop out of context.
   - Spots ahead are candidate next words; their size is the probability.
   - Attention heads rise on necks from parts of the body and look ahead at where to go next.
   Each chapter is a list of explicit scene states; the engine only tweens between them. */

const NS='http://www.w3.org/2000/svg';
const $=s=>document.querySelector(s);
function el(n,a,p){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
const W=x=>`<span class="w">${x}</span>`;

/* ---------- the route the path follows (fixed for every chapter) ---------- */
const CP=[[58,330],[170,372],[300,338],[420,388],[540,350],[650,392],[765,345],[842,255],[795,160],[665,128],[530,168],[400,128],[270,165],[150,128],[60,170]];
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
const S0=18; // the burrow

/* ---------- chapters ----------
   path: every word on the ground, in order. Prefixes: ^ laid by hand (prompt), ~ working, + laid by a tool.
   at:   index of the word under the snake's head (default: the last one; -1 = still in the burrow).
   len:  (chapter) the snake's length in words: its context window.
   heads: attention heads, [{c, name, t:{wordIndex:weight}}]; the head rises from its strongest word. */
const H1={c:'h1'},H2={c:'h2'},H3={c:'h3'};
const S=['a','cat','sat','by','the','pond','and','then','it'];
const SD=['a','duck','sat','by','the','pond','and','then','it'];
const L=['a','cat','sat','by','the','pond','all','day','under','a','warm','sun','while','birds','sang','and','then','it'];
const L2=[...L,'purred','and','then','it'];
const FAN0=[['purred',.34],['slept',.36],['swam',.14],['ran',.1],['quacked',.06]];
const P=['^cat','^purrs','^;','^duck','^quacks','^;','^dog'];
const QC=['^2','^bags','^of','^3','^cats','^plus','^1','^cat','^?'];
const WK=['~2','~×','~3','~=','~6','~,','~6','~+','~1','~=','~7'];
const QR=['^who','^won','^the','^2031','^cup','^?'];
const TOOL=['+Blues','+beat','+Reds','+2–1'];
const HWHO={...H1,name:'who is “it”?'},HBEF={...H2,name:'just before'},HWHERE={...H3,name:'where?'};

const CH=[
{id:'snake',yr:'Start here',title:'The snake',sub:'The path is the text; the body is the context',len:12,max:11,steps:[
 {path:[],at:-1,cap:`A snake is coming out of its burrow onto an empty field. Where its head goes, it leaves a path, and the path is the text.`,
  ml:`Generation starts from an empty (or nearly empty) context. Where words sit on the field is schematic; only their order matters.`},
 {path:S.slice(0,5),cap:`It crawls forward one word at a time, and more of it comes out of the burrow. The words stay exactly where they were laid; the snake slides over them along its own path, without slithering.`,
  ml:`Generation is autoregressive: each new token is appended, and earlier tokens never change.`},
 {path:S,cap:`Its body lies over the most recent stretch of path, and the body is all it can feel when it decides where to go. That stretch is its context. Its length is fixed, and part of it is still in the burrow.`,
  ml:`The context is the tokens the model conditions on. Its maximum length, the context window, is fixed by the model.`},
 {path:S,fan:FAN0,cap:`Before each move, its head tastes the spots ahead. Each spot is a word it could lay next, and the size of its glow is how strongly that word pulls.`,
  ml:`The model outputs a probability for every token in its vocabulary: <b>p(xₜ₊₁ | context)</b>. Only the top five are drawn.`},
 {path:[...S,'purred'],cap:`One spot is drawn by chance, in proportion to its pull. This time it was ${W('purred')}, though ${W('slept')} pulled slightly harder. The snake crawls onto it, and the path is one word longer.`,
  ml:`Sampling: draw the next token from the distribution, append it, repeat.`},
 {path:S,fan:[['purred',.22],['slept',.24],['swam',.2],['ran',.18],['quacked',.16]],cap:`Temperature sets how much the weak pulls count. Turn it up and the glows even out: the snake wanders into odd words.`,
  ml:`Temperature <b>T</b> divides the scores before the softmax. T &gt; 1 flattens the distribution.`},
 {path:S,fan:[['purred',.12],['slept',.83],['swam',.03],['ran',.01],['quacked',.01]],cap:`Turn it down and the strongest pull wins almost every time: safe, and soon repetitive.`,
  ml:`T &lt; 1 sharpens it. As T → 0 the model always takes the top token (greedy decoding).`},
 {path:S,fan:FAN0,cap:`Every chapter after this answers one question: <em>how does the body decide the pulls?</em> First a snake only two words long, then a snake that is mostly stomach, then a long snake whose body grows heads.`,
  ml:`The chapters differ in what the context is and how <b>p(xₜ₊₁ | context)</b> is computed from it. This edition covers the language-model line; images, diffusion and the rest are in the graph view.`},
]},

{id:'1948',yr:'1948',title:'The two-word snake',sub:'n-gram models: count what followed the last two words',len:2,max:18,steps:[
 {path:S,cap:`This snake is tiny: its body covers only the last two words. The path behind it is written, but it can't feel any of it.`,
  ml:`An n-gram model (here n = 3) conditions only on the previous two tokens.`},
 {path:S,note:{h:'tracks after “then it”',lines:['slept 31 · purred 20 · swam 18','ran 17 · quacked 14']},fan:[['purred',.2],['slept',.31],['swam',.18],['ran',.17],['quacked',.14]],
  cap:`Millions of snakes crossed this field before it. The model counted where they went after ${W('then it')}, and each spot pulls in proportion to its count.`,
  ml:`<b>p(xₜ₊₁ | xₜ₋₁, xₜ) = count(xₜ₋₁ xₜ xₜ₊₁) / count(xₜ₋₁ xₜ)</b>. Shannon, 1948.`},
 {path:SD,note:{h:'tracks after “then it”',lines:['slept 31 · purred 20 · swam 18','ran 17 · quacked 14']},fan:[['purred',.2],['slept',.31],['swam',.18],['ran',.17],['quacked',.14]],
  cap:`Swap the cat for a duck. The two words under the body are the same, so the pulls are the same: a duck that purrs is as likely as a cat that swims.`,
  ml:`Anything outside the window has no effect on the prediction.`},
 {path:['a','duck','sat','by','the','pond','quietly'],note:{h:'tracks after “pond quietly”',lines:['none']},
  cap:`Worse, if those two words never appeared together in the tracks, there is nothing to follow. A longer snake would feel more, but long stretches are seen less often.`,
  ml:`Unseen n-grams have zero counts (sparsity), and a larger n makes it worse, so counts have to be smoothed. <b>Left open:</b> feel the whole path, not just the last few words.`},
]},

{id:'1990',yr:'1990 · 1997',title:'The snake with a stomach',sub:'Recurrent networks and LSTM: carry the past in one lump',len:1.4,max:18,steps:[
 {path:['a','cat'],lump:[['a',.6],['cat',1]],cap:`This snake is barely more than a head. What it knows of the path is in its stomach: as it passes each word it swallows a taste of it, and everything mixes into one lump.`,
  ml:`A recurrent network keeps one hidden state, updated once per token: <b>hₜ = f(hₜ₋₁, xₜ)</b>.`},
 {path:S,lump:[['cat',.6],['pond',.5],['and',.4],['then',.8],['it',1]],fan:[['purred',.36],['slept',.3],['swam',.14],['ran',.12],['quacked',.08]],
  cap:`The path behind is only path; the pulls come from the lump. The cat is still in there, so ${W('purred')} pulls.`,
  ml:`The prediction depends on <b>hₜ</b> only: <b>p(xₜ₊₁ | hₜ)</b>.`},
 {path:SD,lump:[['duck',.6],['pond',.5],['and',.4],['then',.8],['it',1]],fan:[['purred',.1],['swam',.34],['quacked',.26],['slept',.2],['ran',.1]],
  cap:`With a duck at the start the lump tastes of duck, and ${W('swam')} pulls instead. Unlike the two-word snake, the start of the path still counts.`,
  ml:`Information from the first token reaches the prediction through the chain of hidden states.`},
 {path:L,lump:[['cat',.12],['sun',.35],['birds',.5],['sang',.6],['then',.8],['it',1]],fan:[['purred',.22],['slept',.24],['swam',.2],['ran',.18],['quacked',.16]],
  cap:`But the stomach never gets bigger. Each word swallowed crowds the older ones, and after a long stretch the cat has nearly dissolved: the pulls are almost even again.`,
  ml:`A fixed-size <b>hₜ</b> must compress the whole prefix, and the training signal fades over many steps (vanishing gradients), so plain RNNs lose long-range information.`},
 {path:L,lump:[['cat',.95],['sun',.2],['birds',.3],['sang',.3],['then',.7],['it',1]],fan:[['purred',.4],['slept',.3],['swam',.12],['ran',.1],['quacked',.08]],
  cap:`The LSTM gives the stomach gates. It learns to keep ${W('cat')} whole and let the filler pass through, so the cat still pulls a long way on.`,
  ml:`An LSTM (1997) adds a cell state with learned input, forget and output gates, so information can be carried across many steps.`},
 {path:L,lump:[['cat',.95],['sun',.2],['birds',.3],['sang',.3],['then',.7],['it',1]],
  cap:`Still, everything must squeeze through one stomach, and each word has to be swallowed before the next. The next snake has no stomach: it has a long body.`,
  ml:`Step t can't be computed before step t − 1, so training can't run in parallel across positions. <b>Left open:</b> a memory that doesn't have to compress.`},
]},

{id:'2017',yr:'2017',title:'The many-headed snake',sub:'The transformer: heads rise from the body and look ahead',len:24,max:18,hydra:true,steps:[
 {path:S,cap:`No stomach. This snake is long, and its whole body is context. Heads grow out of it: each can rise from any part of the body and look ahead at where the snake should go next.`,
  ml:`A transformer keeps every token in its context; there is no single running state. Three heads are drawn here; real models have dozens per layer.`},
 {path:S,heads:[{...HWHO,t:{1:.78,5:.12,0:.1}}],
  cap:`Before each move, each head picks the part of the body worth looking from. This one wants to know what ${W('it')} is, so it rises from ${W('cat')}, seven words back. Dashed lines join it to the other parts it draws on a little.`,
  ml:`A head scores every token in the context against the current position (query · key) and takes a softmax: weights <b>αₜⱼ</b>. The head is drawn at its highest-weight token.`},
 {path:S,heads:[{...HWHO,t:{1:.78,5:.12,0:.1}},{...HBEF,t:{7:.65,6:.35}},{...HWHERE,t:{5:.7,3:.3}}],
  cap:`The other heads look for other things: one rises just behind the front, one from where the scene is. They all look at once, and none has to pass through another.`,
  ml:`Multi-head attention: several heads, each with its own query, key and value projections, computed in parallel.`},
 {path:S,heads:[{...HWHO,t:{1:.78,5:.12,0:.1}},{...HBEF,t:{7:.65,6:.35}},{...HWHERE,t:{5:.7,3:.3}}],fan:[['purred',.62],['slept',.24],['swam',.07],['ran',.04],['quacked',.03]],
  cap:`What the heads see ahead is combined at the front, and that sets the pulls. Distance doesn't dim a head: one rising from the cat counts as much as one rising from the last word.`,
  ml:`Each head returns a weighted average of value vectors. The heads' outputs are concatenated and projected, then the result goes on to the output distribution.`},
 {path:[...S,'purred'],heads:[{...HWHO,t:{1:.6,8:.3,0:.1}},{...HBEF,t:{9:.75,8:.25}},{...HWHERE,t:{5:.6,3:.4}}],
  cap:`After each move, every head may sink and rise again somewhere else on the body. The words under the body haven't changed, so what each part offers was worked out once and is simply read again.`,
  ml:`Attention weights are recomputed at every step, but earlier tokens' keys and values never change, so they are cached (the KV cache).`},
 {path:SD,heads:[{...HWHO,t:{1:.8,5:.12,0:.08}},{...HBEF,t:{7:.65,6:.35}},{...HWHERE,t:{5:.7,3:.3}}],fan:[['purred',.04],['swam',.58],['quacked',.22],['slept',.12],['ran',.04]],
  cap:`With a duck, the first head rises from ${W('duck')} and the pulls swing to ${W('swam')}.`,
  ml:`The same weights, a different context, a different distribution.`},
 {path:L,reachAll:true,heads:[{...HWHO,t:{1:.7,13:.18,17:.12}},{...HBEF,t:{16:.7,15:.3}},{...HWHERE,t:{5:.6,11:.4}}],fan:[['purred',.55],['slept',.25],['sang',.1],['ran',.06],['swam',.04]],
  cap:`On a long path the cat can still raise a head. The price is that every part of the body is weighed before every move, so writing n words costs about n² looks.`,
  ml:`Attention costs <b>O(n²)</b> in sequence length, which is why long contexts are expensive.`},
 {path:L,terrain:true,heads:[{...HWHO,t:{1:.7,13:.18,17:.12}},{...HBEF,t:{16:.7,15:.3}},{...HWHERE,t:{5:.6,11:.4}}],fan:[['purred',.55],['slept',.25],['sang',.1],['ran',.06],['swam',.04]],
  cap:`Between looks, the ground under the head nudges it too. The lie of the land is the same everywhere on the field and was shaped in training; it doesn't look at the body at all.`,
  ml:`Each layer is attention (mixing across positions) followed by an MLP applied to each position on its own. Real models stack dozens of these layers, each reading the one below.`},
]},

{id:'window',yr:'2017 on',title:'How long the snake is',sub:'The context window: the tail leaves the path behind',len:20,max:23,hydra:true,steps:[
 {path:L,cap:`The snake's length is its context window: this one is 20 words long. With 18 words written, it still hasn't fully come out of its burrow.`,
  ml:`The model attends to at most <b>N</b> tokens, its context length.`},
 {path:L2,cap:`Now it is fully out, and as it crawls on, its tail slides off the start of the path. ${W('a')} and ${W('cat')} are still written behind it, but no part of the body lies over them.`,
  ml:`Once the text is longer than the window, the oldest tokens fall out of the context.`},
 {path:L2,heads:[{...HWHO,t:{13:.6,11:.25,17:.15}},{...HBEF,t:{20:.7,19:.3}}],fan:[['sang',.32],['flew',.28],['slept',.2],['purred',.12],['swam',.08]],
  cap:`A head can only rise from the body, so none can rise from the cat. Asked who ${W('it')} is, the best a head can find is ${W('birds')}, and the snake carries on as if the birds were the subject.`,
  ml:`Tokens outside the window have no influence. With the referent gone, the model resolves the reference to whatever remains, fluently and wrongly.`},
]},

{id:'2018',yr:'2018–20',title:'A path laid by hand',sub:'Pretraining and prompting: the task goes in the path',len:12,max:10,hydra:true,steps:[
 {path:P,at:-1,cap:`The path doesn't have to be the snake's own. A prompt is path laid by hand, in blue, before the snake comes out.`,
  ml:`A prompt is a prefix x₁ … xₖ written by the user; generation continues it.`},
 {path:P,cap:`The snake crawls along it first. Crawling over a path that is already laid is quick: there is nothing to choose.`,
  ml:`Prefill: the prompt is read in one parallel pass, with no sampling.`},
 {path:P,heads:[{...H1,name:'what came next?',t:{4:.55,1:.45}}],fan:[['barks',.82],['purrs',.06],['quacks',.06],['sat',.06]],
  cap:`One head has learned a trick: rise from the words that followed earlier parts like this one, and look ahead. After each animal came its sound, so ${W('barks')} pulls hardest. Nobody trained this snake on this task; the task was in the path.`,
  ml:`An induction head attends to the tokens that followed earlier occurrences of a similar pattern, so the model continues the pattern: in-context learning, with no change to the weights.`},
 {path:[...P,'barks'],
  cap:`From here on the path is its own. Train one snake on everything, then point it at a task by the path you lay before it.`,
  ml:`Pretraining on a broad corpus, then prompting (GPT-2, 2019; GPT-3, 2020), replaced training one model per task.`},
]},

{id:'2022',yr:'2022',title:'Lay the working first',sub:'Chain of thought: a longer path makes the answer easy',len:24,max:22,hydra:true,steps:[
 {path:QC,heads:[{...H1,name:'numbers',t:{0:.4,3:.4,6:.2}}],fan:[['6',.3],['7',.28],['5',.22],['8',.2]],
  cap:`Asked straight out, the snake must find the answer in one move, with only what its heads can see from here. The pulls are spread: ${W('6')}, ${W('7')}, ${W('5')} and ${W('8')} all look plausible.`,
  ml:`With no intermediate tokens, the model has to compute the answer within a single forward pass.`},
 {path:[...QC,...WK.slice(0,4)],heads:[{...H1,name:'numbers',t:{9:.5,11:.5}}],fan:[['6',.9],['5',.05],['9',.05]],
  cap:`Chain of thought: instead of answering, the snake lays its working first, in amber. Each small move is easy. To lay ${W('6')}, its heads only need ${W('2')} and ${W('3')}.`,
  ml:`Prompting or training the model to write intermediate steps before the answer.`},
 {path:[...QC,...WK,'~so'],heads:[{...H1,name:'the result',t:{19:.8,13:.2}}],fan:[['7',.92],['6',.04],['8',.04]],
  cap:`By the time it reaches the answer, the answer is already under its body. A head rises from the ${W('7')} it wrote, and ${W('7')} pulls almost alone.`,
  ml:`Later positions attend to the intermediate tokens, so a hard computation is split across many forward passes.`},
 {path:[...QC,...WK,'~so','7'],
  cap:`The working isn't decoration. It is extra path under the body, and the body is the only memory this snake has.`,
  ml:`The generated text is the model's only scratch space between steps.`},
]},

{id:'2023',yr:'2023',title:'Stones laid by a tool',sub:'Retrieval and tools: other systems lay path too',len:16,max:14,hydra:true,steps:[
 {path:QR,fan:[['Reds',.34],['Blues',.33],['Greens',.33]],
  cap:`Ask about something that never crossed the field, and no spot pulls harder than the rest. The snake will still pick one, and lay it just as smoothly.`,
  ml:`Facts absent from the training data can't be recalled, and sampling still produces a fluent answer (hallucination).`},
 {path:[...QR,'search','2031','cup'],
  cap:`So it is taught to lay a request instead: a few words that a search tool will read.`,
  ml:`Tool use: the model emits a structured call, and generation pauses while the tool runs.`},
 {path:[...QR,'search','2031','cup',...TOOL],at:8,
  cap:`The tool lays stones on the path ahead of the snake, in red. The snake didn't choose these words.`,
  ml:`Retrieved text or tool output is inserted into the context.`},
 {path:[...QR,'search','2031','cup',...TOOL],
  cap:`It crawls over them like any other path, and now they lie under its body.`,
  ml:`The inserted tokens are read like the prompt, in one pass.`},
 {path:[...QR,'search','2031','cup',...TOOL,'so'],heads:[{...H1,name:'who won?',t:{9:.82,1:.18}}],fan:[['Blues',.94],['Reds',.04],['Greens',.02]],
  cap:`Now a head rises from ${W('Blues')}, and ${W('Blues')} pulls almost alone. Change what the tool lays, and you change the answer.`,
  ml:`The fact now lives in the context, not the weights, and the answer is only as good as what was retrieved.`},
]},
];

/* ---------- static field ---------- */
const svg=$('#stage');
let rnd=7;const rand=()=>(rnd=(rnd*16807)%2147483647)/2147483647;
{const cp=el('clipPath',{id:'fclip'},el('defs',{},svg));el('rect',{width:900,height:560,rx:14},cp)}
const gField=el('g',{'clip-path':'url(#fclip)'},svg);
el('rect',{x:0,y:0,width:900,height:560,rx:14,class:'fieldbg'},gField);
for(let i=0;i<9;i++)el('ellipse',{cx:rand()*900,cy:rand()*560,rx:60+rand()*120,ry:30+rand()*60,class:'blot'},gField);
const HILLS=[[700,470,90],[230,470,70],[560,245,80],[300,250,60],[820,60,70],[120,40,60]];
const gCont=el('g',{},gField);
const contours=HILLS.map(([cx,cy,r])=>{const rings=[];for(let k=1;k<=3;k++){const rr=r*k/3;let d='';for(let j=0;j<=36;j++){const a=j/36*Math.PI*2,w=1+.12*Math.sin(a*3+cx)+.08*Math.cos(a*5+cy);const x=cx+Math.cos(a)*rr*1.5*w,y=cy+Math.sin(a)*rr*.8*w;d+=(j?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}rings.push(el('path',{d:d+'Z',class:'contour'},gCont))}return{cx,cy,rings}});
for(let i=0;i<70;i++){const x=rand()*900,y=rand()*560;el('path',{d:`M${x} ${y}l-2 -6M${x} ${y}l1 -7M${x} ${y}l4 -5`,class:'tuft'},gField)}
// the burrow
{const b=at(S0),deg=b.a*180/Math.PI;
 el('ellipse',{cx:0,cy:0,rx:22,ry:28,transform:`translate(${b.x-8*Math.cos(b.a)} ${b.y-8*Math.sin(b.a)}) rotate(${deg})`,class:'mound'},gField);
 el('ellipse',{cx:0,cy:0,rx:11,ry:17,transform:`translate(${b.x-4*Math.cos(b.a)} ${b.y-4*Math.sin(b.a)}) rotate(${deg})`,class:'hole'},gField)}
const gScene=el('g',{},svg);

/* ---------- drawing ---------- */
const parse=t=>{const c=t[0],m={'^':'prompt','~':'work','+':'tool'}[c];return m?{w:t.slice(1),src:m}:{w:t,src:''}};
const spacing=ch=>Math.min(72,(RLEN-60)/(ch.max+2));
const sTok=(ch,i)=>S0+(i+1)*spacing(ch);
const atOf=st=>st.at??st.path.length-1;
const unit=(x,y)=>{const l=Math.hypot(x,y)||1;return[x/l,y/l]};
function towardC(p){const dx=CENTER[0]-p.x,dy=CENTER[1]-p.y;return Math.hypot(dx,dy)<40?[0,-1]:unit(dx,dy)}
const chipW=t=>14+t.length*7.6;
function pathAlong(a,b){let d='';for(let s=a;s<b;s+=4){const p=at(s);d+=(d?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)}const p=at(b);return(d||`M${p.x} ${p.y}`)+'L'+p.x.toFixed(1)+' '+p.y.toFixed(1)}

function draw(ch,st,k){
  gScene.replaceChildren();
  const sp=spacing(ch),toks=st.path.map(parse);
  const sH=k.sH;                                     // where the head is (moves when the snake crawls)
  const sB0=Math.max(S0,sH-(ch.len-.5)*sp);          // where the body starts (the burrow, or the tail)
  const lumpS=sH-sp*.45;
  const Lb=(ch.len-.5)*sp;
  const wAt=s=>{const fromTail=s-(sH-Lb);let w=4+14*Math.pow(Math.max(0,Math.min(1,fromTail/Math.min(Lb,170))),.6);
    if(st.lump)w+=20*Math.exp(-(((s-lumpS)/22)**2));return w};
  const laid=i=>toks[i].src==='prompt'||toks[i].src==='tool'||sTok(ch,i)<=sH+2;
  const inCtx=i=>sTok(ch,i)>=sB0-1&&sTok(ch,i)<=sH+2;
  const g=el('g',{},gScene);

  // terrain lit near the head
  const Fh=at(sH+8);
  contours.forEach(h=>h.rings.forEach(r=>r.setAttribute('class','contour')));
  if(st.terrain){let best=null,bd=1e9;contours.forEach(h=>{const d=Math.hypot(h.cx-Fh.x,h.cy-Fh.y);if(d<bd){bd=d;best=h}});best.rings.forEach(r=>r.setAttribute('class','contour lit'))}

  // the path: a worn trail where the head has been, and a stone for every word
  if(sH>S0+2)el('path',{d:pathAlong(S0,sH),class:'trail'},g);
  toks.forEach((t,i)=>{if(!laid(i))return;const p=at(sTok(ch,i));
    el('ellipse',{cx:0,cy:0,rx:7,ry:5,transform:`translate(${p.x} ${p.y}) rotate(${p.a*180/Math.PI})`,class:'stone '+t.src},g)});

  // the body, from the burrow or the tail up to the head
  if(sH>S0+1){
    const Lp=[],Rp=[];
    for(let s=sB0;s<=sH+4;s+=3){const p=at(s),w=wAt(s)/2,nx=-Math.sin(p.a),ny=Math.cos(p.a);Lp.push([p.x+nx*w,p.y+ny*w]);Rp.push([p.x-nx*w,p.y-ny*w])}
    const pts=[...Lp,...Rp.reverse()];
    el('path',{d:'M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z',class:'body'},g);
    if(sH-sB0>20)el('path',{d:pathAlong(sB0+8,sH-2),class:'spine'},g);
    // the words the body lies over show through as scales
    toks.forEach((t,i)=>{if(!laid(i)||!inCtx(i))return;const s=sTok(ch,i);if(s<sB0+3||s>sH-2)return;const p=at(s),r=Math.max(2.5,wAt(s)*.2);
      el('rect',{x:-r,y:-r,width:2*r,height:2*r,transform:`translate(${p.x} ${p.y}) rotate(${p.a*180/Math.PI+45})`,class:'scale '+t.src},g)});
  }
  // the head
  {const deg=Fh.a*180/Math.PI,hg=el('g',{transform:`translate(${Fh.x} ${Fh.y}) rotate(${deg})`},g);
    if(st.fan&&k.a>.3)el('path',{d:'M14 0L26 0M26 0L31 -4M26 0L31 4',class:'tongue',opacity:k.a},hg);
    el('path',{d:'M-8 -11C6 -12 18 -6 18 0C18 6 6 12 -8 11Z',class:'headshape'},hg);
    el('circle',{cx:6,cy:-5.5,r:2.2,class:'eye'},hg);el('circle',{cx:6,cy:5.5,r:2.2,class:'eye'},hg)}

  // word chips beside the path, on the side away from the field centre; they never move
  const gc=el('g',{},gScene);
  toks.forEach((t,i)=>{if(!laid(i))return;const p=at(sTok(ch,i)),u=towardC(p);
    const x=p.x-u[0]*26,y=p.y-u[1]*26,w=chipW(t.w);
    const cls='chip '+t.src+(sTok(ch,i)>sH+2?' ahead':inCtx(i)?'':' out');
    const cg=el('g',{class:cls},gc);el('rect',{x:x-w/2,y:y-11,width:w,height:22,rx:6},cg);el('text',{x,y:y+5,'text-anchor':'middle'},cg).textContent=t.w});

  // where the snake goes next
  const O=Fh,P0=at(sH+Math.max(sp*1.25,95)),v=[P0.x-O.x,P0.y-O.y];

  // every part of the body is weighed before a move
  if(st.reachAll&&k.a>0){const ga=el('g',{opacity:k.a},gScene);toks.forEach((t,i)=>{if(!inCtx(i))return;const p=at(sTok(ch,i));el('line',{x1:p.x,y1:p.y,x2:P0.x,y2:P0.y,class:'allthread'},ga)})}

  // attention heads: rise from a part of the body, look ahead
  const gn=el('g',{},gScene);
  k.heads.forEach(hd=>{
    const A=at(hd.s),tc=towardC(A),nx=-Math.sin(A.a),ny=Math.cos(A.a),sg=nx*tc[0]+ny*tc[1]>=0?1:-1,u=[nx*sg,ny*sg],len=52+hd.i*18,cls='h'+(hd.i+1); // necks rise square to the body, on the field-centre side
    const Hd={x:A.x+u[0]*len,y:A.y+u[1]*len},C={x:A.x+u[0]*len*.55+Math.cos(A.a)*12,y:A.y+u[1]*len*.55+Math.sin(A.a)*12};
    const op=hd.idle?.55:1;
    const dd=`M${A.x} ${A.y}Q${C.x} ${C.y} ${Hd.x} ${Hd.y}`;
    const hg0=el('g',{opacity:op*hd.o},gn);
    (hd.sec||[]).forEach(t=>{const q=at(t.s);el('line',{x1:q.x,y1:q.y,x2:Hd.x,y2:Hd.y,class:'thread '+cls,'stroke-width':1+4*t.w,opacity:(.35+.6*t.w)*k.a},hg0)});
    el('path',{d:dd,class:'neckout','stroke-width':hd.w+2.6},hg0);
    el('path',{d:dd,class:'neck '+cls,'stroke-width':hd.w},hg0);
    if(st.fan&&!hd.idle)el('line',{x1:Hd.x,y1:Hd.y,x2:P0.x,y2:P0.y,class:'gaze '+cls,opacity:.8*k.a},hg0);
    const ang=Math.atan2(P0.y-Hd.y,P0.x-Hd.x)*180/Math.PI;
    const hg=el('g',{transform:`translate(${Hd.x} ${Hd.y}) rotate(${ang})`},hg0);
    el('path',{d:'M-9 -9C4 -10 14 -5 14 0C14 5 4 10 -9 9Z',class:'nhead '+cls},hg);
    el('circle',{cx:6,cy:-4,r:1.8,class:'eye'},hg);el('circle',{cx:6,cy:4,r:1.8,class:'eye'},hg);
    if(hd.name&&!hd.idle)el('text',{x:Hd.x+u[0]*24,y:Hd.y+u[1]*24+4,'text-anchor':'middle',class:'nlab l'+(hd.i+1),opacity:k.a},gn).textContent=hd.name;
  });

  // stomach contents, notes
  if(st.lump&&k.a>0){const p=at(lumpS),u=towardC(p);note(['swallowed',...st.lump.map(l=>l[0])],p.x+u[0]*150-60,p.y+u[1]*150,k.a,st.lump.map(l=>l[1]))}
  if(st.note&&k.a>0){const u=towardC(Fh);note([st.note.h,...st.note.lines],Fh.x+u[0]*120-60,Fh.y+u[1]*120,k.a)}

  // spots ahead
  if(st.fan&&k.a>0){const gf=el('g',{opacity:k.a},gScene);
    const angs=[0,.62,-.62,1.24,-1.24,1.8];
    st.fan.forEach(([w,p],i)=>{const a=angs[i],x=O.x+v[0]*Math.cos(a)-v[1]*Math.sin(a),y=O.y+v[0]*Math.sin(a)+v[1]*Math.cos(a);
      const r=8+22*Math.sqrt(p),uu=unit(x-O.x,y-O.y);
      el('line',{x1:O.x,y1:O.y,x2:x-uu[0]*r,y2:y-uu[1]*r,class:'feeler'},gf);
      el('circle',{cx:x,cy:y,r,class:'spotc'},gf);
      const lx=x+uu[0]*(r+6),ly=y+uu[1]*(r+6)+5,anc=Math.abs(uu[0])<.35?'middle':uu[0]>0?'start':'end';
      el('text',{x:lx,y:ly+(anc==='middle'?(uu[1]>0?8:-4):0),'text-anchor':anc,class:'spotl'},gf).textContent=w;
      el('text',{x,y:y+4,'text-anchor':'middle',class:'spotp'},gf).textContent=Math.round(p*100)+'%'})}
}
function note(lines,x,y,a,alph){const w=Math.max(...lines.map(l=>l.length))*7+22,h=lines.length*17+10;
  x=Math.max(8,Math.min(892-w,x-w/2));y=Math.max(8,Math.min(552-h,y-h/2));
  const g=el('g',{class:'note',opacity:a},gScene);el('rect',{x,y,width:w,height:h,rx:8},g);
  lines.forEach((l,i)=>{const t=el('text',{x:x+11,y:y+20+i*17,class:i?'':'h'},g);t.textContent=l;if(i&&alph)t.setAttribute('opacity',.25+.75*alph[i-1])})}

/* attention heads for a step, as positions along the route. Transformer chapters (hydra) always show three heads. */
function headSpec(ch,st,sH){
  if(!ch.hydra)return[];
  const hs=st.heads||[],sp=spacing(ch);
  const sB0=Math.max(S0,sH-(ch.len-.5)*sp);
  if(sH-sB0<sp*1.5)return[];
  return[0,1,2].map(i=>{const h=hs.find(x=>x.c==='h'+(i+1));
    if(!h){const gg=[.78,.48,.2][i];return{i,s:sB0+(sH-sB0)*gg,w:3,idle:true,o:1}}
    const ent=Object.entries(h.t).map(([j,w])=>[+j,w]).sort((a,b)=>b[1]-a[1]);
    return{i,s:sTok(ch,ent[0][0]),w:3+6*ent[0][1],name:h.name,o:1,sec:ent.slice(1).map(([j,w])=>({s:sTok(ch,j),w}))}})}

/* ---------- state and animation ---------- */
let ci=0,si=0,shown=null,raf=0;
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
function show(c,s,animate=true){
  const ch=CH[c],st=ch.steps[s];
  const sTo=sTok(ch,atOf(st));
  const headsTo=headSpec(ch,st,sTo);
  const prev=animate&&shown&&shown.c===c?shown:null;
  const sFrom=prev?prev.sH:sTo,moved=Math.abs(sTo-sFrom)/spacing(ch);
  cancelAnimationFrame(raf);
  const dur=moved>.1?Math.min(1800,450+240*moved):prev?550:380;
  const t0=performance.now(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame=now=>{const t=reduce?1:Math.min(1,(now-t0)/dur),e=ease(t);
    const sH=sFrom+(sTo-sFrom)*e;
    const hs=headsTo.map(h=>{const f=prev&&prev.heads.find(x=>x.i===h.i);
      if(!f)return{...h,o:e};
      return{...h,s:f.s+(h.s-f.s)*e,w:f.w+(h.w-f.w)*e,sec:e>.6?h.sec:[]}});
    const a=moved>.1?Math.max(0,(t-.65)/.35):Math.min(1,t*1.6);
    draw(ch,st,{sH,heads:hs,a});
    if(t<1)raf=requestAnimationFrame(frame)};
  raf=requestAnimationFrame(frame);
  shown={c,s,sH:sTo,heads:headsTo};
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
