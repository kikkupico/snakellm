/* The little world of the live snake: the words that can be swapped, the heads in the hood, and the things to try.
   Loaded before ../snake.js, which needs REFS and PARTS. check.js reads this file too, and tests every claim made in it. */
const W=x=>`<span class="w">${x}</span>`;
const BODY=20,MOST=22;                                  // the longest body, and the most words the field has room for
const TOP=20;                                           // Next draws only from the strongest few

// swapping stays inside one of these lists
const KINDS={
  animal:'bird butterfly rabbit fish bear mouse duck fox dog cat frog lion'.split(' '),
  place:'garden sky water forest cave house park snow pond river'.split(' '),
  feeling:'happy sad tired hungry scared brave'.split(' '),
  size:'little big tiny small'.split(' '),
  deed:'opened shook lifted moved'.split(' ')};
const PREP={pond:'by',river:'by'},PREPS=['in','by','on','at','near'];      // every other place is `in`

/* Three of the model's sixteen heads sit in the hood. They were chosen because what they do can be read.
   `job` says whether a head is doing its usual job right now; its name is shown only then. */
const HOOD=[
  {id:'2.0',name:'which animal?',job:(top)=>KINDS.animal.includes(top.w)},
  {id:'2.2',name:'just before',job:(top,n)=>top.i===n-2},
  {id:'3.2',name:'which animal? (deeper)',job:(top)=>KINDS.animal.includes(top.w)}];

/* A try sets the scene. `say` is the caption in the snake's terms, `ml` the same in machine-learning terms. */
const TRIES=[
 {id:'one',label:'One animal',path:'the bird opened its',
  say:`What does a bird open? The strongest pull is ${W('wings')}. Now tap ${W('bird')} in the path below and swap it: a rabbit pulls towards ${W('ears')} instead. The ground hasn't changed, only the body.`,
  ml:`The weights are fixed. Changing one token of the context changes the whole output distribution.`},
 {id:'who',label:'Who is “it”?',path:'a butterfly met a bear . the bear was happy . it opened its',
  say:`Two animals have been laid, and “it” could be either. The first head in the hood looks mostly at ${W('bear')}, and there is little pull towards ${W('wings')}. Swap ${W('bear')} for ${W('butterfly')} and the two trade places: ${W('wings')} grows about fivefold.`,
  ml:`Resolving “it” takes attention back to earlier tokens. This small model leans the right way without being sure.`},
 {id:'where',label:'Where is it?',path:'a butterfly sat in the garden . it opened its',
  say:`A butterfly in a garden, and the snake pulls towards ${W('petals')}: the place is leaking into the animal. Swap ${W('garden')} for ${W('sky')}, and ${W('wings')} wins.`,
  ml:`The prediction mixes everything in the context. Here the garden outweighs the butterfly, which is a mistake a larger model would be less likely to make.`},
 {id:'eyes',label:'Close a head’s eyes',path:'a rabbit met a bird . the bird opened its',
  say:`The third head in the hood looks at ${W('bird')}, but is that look used? Close its eyes to find out: the pull towards ${W('wings')} nearly vanishes, and ${W('eyes')}, which suits any animal, takes over.`,
  ml:`This is ablation: the head's output is set to zero. Seeing where a head attends doesn't show that it matters; removing it does.`},
 {id:'short',label:'A shorter body',path:'a bird sat in the garden . it opened its',
  say:`Shorten the body to 7 words, below. The tail slides off ${W('bird')}, and only the garden is left for “it” to be. So the snake pulls towards ${W('door')}.`,
  ml:`Tokens outside the context window can't influence the prediction. The words are still on the field, but the model is no longer given them.`},
 {id:'strata',label:'Under the ground',path:'the bird opened its',view:'strata',
  say:`The field is cut open. Beside each stratum is the word the last drop would lay if the ground stopped there. For two strata it is still only ${W('its')}. In the third it becomes ${W('eyes')}, which any animal has. Only the fourth makes it ${W('wings')}.`,
  ml:`This is the “logit lens”: each layer's output is read as if it were the last. Early layers aren't trained to be read this way, so take it as a rough view.`},
 {id:'crawl',label:'Let it crawl',path:'a little fox',
  say:`Press Next, and the snake draws each word by chance. The stronger a spot pulls, the likelier it is. Go back and try again for another story. It won't always make sense: this is a very small snake.`,
  ml:`Autoregressive sampling. Lower the temperature for safer stories, raise it for stranger ones.`},
];

const REFS={};
const PARTS=[{title:'Live',chapters:[{id:'live',yr:'a real model',title:'Steer the snake',sub:'A small language model sets the pulls',
  len:BODY,max:MOST,hydra:true,refs:[],steps:[{path:[],at:-1,cap:'',ml:''}]}]}];

/* ---------- the rules of the world, shared with check.js ---------- */
// what the snake can feel: the burrow and the path, cut to the length of the body. `from` is the path index of the first token (-1: the burrow)
function felt(words,len){const all=['[EOS]',...words],from=Math.max(0,all.length-len);
  return{ids:all.slice(from).map(w=>MODEL.ID.get(w)),from:from-1}}
// swap a word for another of its kind, everywhere on the path. If the other is there already, the two trade places.
function swapped(words,a,b){const out=words.map(w=>w===a?b:w===b?a:w);
  if(KINDS.place.includes(b))out.forEach((w,i)=>{if(KINDS.place.includes(w)&&words[i]!==w&&out[i-1]==='the'&&PREPS.includes(out[i-2]))out[i-2]=PREP[w]||'in'});
  return out}
const kindOf=w=>Object.keys(KINDS).find(k=>KINDS[k].includes(w));
// what a head looks at, strongest first; a word that occurs more than once is counted together, at its strongest place
function looks(row,words,from){const m=new Map();
  row.forEach((v,j)=>{const i=from+j,w=i<0?'the burrow':words[i],x=m.get(w)||{w,p:0,i,best:0};x.p+=v;if(v>x.best){x.best=v;x.i=i}m.set(w,x)});
  return[...m.values()].sort((a,b)=>b.p-a.p)}
function strongest(p,k){return Array.from(p,(v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,k).map(([p,i])=>({p,i,w:MODEL.V[i]}))}
