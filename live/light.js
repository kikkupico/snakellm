/* Lighter ground: the same model with its weights rounded more and more coarsely. */
const SIM={id:'light',kick:'quantization',title:'Lighter ground',sub:'The same ground, drawn with fewer and fewer directions',len:24,max:20,hydra:true,
 alt:'A snake on a field whose grain gets coarser. Dashed strokes show where each line of the grain was.',
 bits:[2,3,4,5,6,7,8],numbers:1235968,
 // how often the strongest word stays the same as at 8 bits, over every move in the stories below. check.js works these out again.
 same:{2:0,3:10,4:43,5:71,6:88,7:93,8:100},
 stories:['a little fox sat quietly on a bench . he watched the water flow , but he felt a strange sadness . the world around','a little fox was sitting on a branch , watching the forest . the fox watched from a branch , curious about its size .',
  'a little fox sat quietly on a rock . he watched the other animals','a little fox watched the tall trees with wide branches . one sunny day , the animals found a magical stone . it held the',
  'a butterfly sat in the garden . it opened its wings','a rabbit met a bird . the bird was happy . it opened its eyes'],
 tries:[
 {id:'b8',label:'8 bits',path:'the bird opened its',bits:8,
  say:`Each weight is one of 255 steps, and the whole ground takes 1.2 MB. That is already lighter than the model was made: it came with 32 bits a weight. Slide the bits down and watch the pulls.`,
  ml:`Quantization stores each weight as a small whole number times a scale shared by its row.`},
 {id:'b5',label:'5 bits',path:'the bird opened its',bits:5,
  say:`Each weight now has only 31 steps to choose from. The pulls have shifted, but ${W('wings')} still leads, on ground that weighs less than two thirds as much.`,
  ml:`Rounding errors are small and point every which way, so in the sums they largely cancel.`},
 {id:'b4',label:'4 bits',path:'the bird opened its',bits:4,
  say:`Fifteen steps, and it is too coarse: the bird no longer opens its ${W('wings')}. Half the weight, but the ground has lost its shape in places.`,
  ml:`Large models usually bear 4 bits well, with cleverer rounding than this. A tiny model has little to spare, and this is the plainest rounding there is.`},
 {id:'b2',label:'2 bits',path:'a little fox',bits:2,
  say:`Three steps: down, nothing, up. The snake can hardly tell one place from another. Its strongest pull is the word it is already standing on. Press Next and see.`,
  ml:`At this point the layers add mostly noise, and what is left is each token's own vector, which looks most like itself.`}],
 main(){for(const b of SIM.bits)GRAIN['b'+b]=GRAIN.set.map(a=>Math.round(a/(180/2**b))*(180/2**b));
  let S,now;const pick=UI.tries(t=>{S={words:t.path.split(' '),bits:t.bits};S.hand=S.words.length;update(false)});
  const path=UI.path('tap an outlined word to swap it');
  const s2=UI.section('How coarse?'),B=UI.slider(s2,'Bits a weight',{min:2,max:8,text:v=>v+' bits'},v=>{S.bits=v;update()}),box2=UI.make('div');s2.append(box2);const f2=UI.fine(s2);
  const s1=UI.section('Spots ahead','tap one to lay it'),box=UI.make('div');s1.append(box);const f1=UI.fine(s1);
  UI.about('The model really is rounded to the number of bits you choose and run again. '+MODEL_NOTE,`“Same strongest word” was measured beforehand, over ${SIM.stories.join(' ').split(' ').length} moves in six short stories, against the 8-bit ground.`,'The weight shown leaves out the one scale each row needs. The grain on the field is only drawn, but it is drawn with as many directions as the bits allow.');
  const full=()=>S.words.length>=SIM.max;
  function update(animate=true){const ids=felt(S.words,99).ids;MODEL.coarsen(8);const was=MODEL.softmax(MODEL.run(ids).logits);
    if(S.bits<8)MODEL.coarsen(S.bits);const p=MODEL.softmax(MODEL.run(ids).logits);now={was,top:strongest(p,20)};
    UI.scene({path:S.words.map((w,i)=>(i<S.hand?'^':'')+UI.name(w)),ground:true,lens:true,grain:'b'+S.bits,was:S.bits<8?'set':undefined,fan:S.ended?null:now.top.slice(0,5).map(x=>[UI.name(x.w),x.p])},animate);
    path(S.words,{kinds:KINDS,swap:(i,b)=>{S.words=swapped(S.words,S.words[i],b);update(false)}});B(S.bits);
    const mb=SIM.numbers*S.bits/8;UI.bars(box2,[{w:'its weight',p:mb/SIM.numbers,text:(mb/1e6).toFixed(1)+' MB'},{w:'same word',p:SIM.same[S.bits]/100,text:SIM.same[S.bits]+'%'}],null,{wide:true,most:1});
    f2.textContent=`${2**S.bits-1} steps for each weight. “Same word”: how often the strongest pull is the same as at 8 bits.`;
    UI.bars(box,now.top.slice(0,6).map(x=>({...x,was:S.bits<8?was[x.i]:null})),full()||S.ended?null:r=>lay(r));
    f1.textContent=S.bits<8?'The upright line marks each pull at 8 bits.':'';
    UI.can(!full()&&!S.ended,S.words.length>1,S.ended?'the story ends here':full()?'the field is full':'')}
  function lay(x){if(x.w==='[EOS]')S.ended=true;else S.words.push(x.w);update();UI.say(`Laid: ${UI.name(x.w)}`)}
  UI.controls({next:()=>{let z=Math.random()*now.top.reduce((a,x)=>a+x.p,0);for(const x of now.top){z-=x.p;if(z<=0)return lay(x)}lay(now.top[0])},back:()=>{if(S.ended)S.ended=false;else S.words.pop();S.hand=Math.min(S.hand,S.words.length);update()}});
  pick(SIM.tries[0])}};
