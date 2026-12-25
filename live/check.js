/* Runs the shipped model and tests what the captions and names on the page claim.   node live/check.js */
const fs=require('fs'),vm=require('vm'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const X=vm.runInNewContext(['weights.js','model.js','world.js'].map(read).join('\n')+';({MODEL,KINDS,HOOD,TRIES,BODY,MOST,felt,swapped,looks,strongest})',{atob});
const{MODEL,KINDS,HOOD,TRIES,BODY,MOST,felt,swapped,looks,strongest}=X;
let bad=0;const ok=(c,what)=>{console.log((c?'  ok   ':'  FAIL ')+what);if(!c)bad++};
const P=x=>Math.round(x*100)+'%';
function run(words,{len=BODY,closed=[]}={}){const{ids,from}=felt(words,len),r=MODEL.run(ids,{closed:new Set(closed)}),p=MODEL.softmax(r.logits);
  return{p:w=>p[MODEL.ID.get(w)],top:strongest(p,3).map(t=>t.w),lens:r.lens.map(x=>strongest(MODEL.softmax(x),1)[0].w),
    see:id=>{const[l,h]=id.split('.');return looks(r.look[l][h],words,from)}}}
const T=id=>TRIES.find(t=>t.id===id).path.split(' ');

console.log('The words');
const used=[...Object.values(KINDS).flat(),...TRIES.flatMap(t=>t.path.split(' ')),'in','by'];
ok(used.every(w=>MODEL.ID.has(w)),'every word used is one whole word to the model');
ok(TRIES.every(t=>t.path.split(' ').length<BODY),'every starting story fits in the body, burrow included');
ok(swapped('a bird sat in the garden'.split(' '),'garden','pond').join(' ')==='a bird sat by the pond','swapping a place fixes its preposition');
ok(swapped(T('who'),'bear','butterfly').join(' ')==='a bear met a butterfly . the butterfly was happy . it opened its','two animals trade places');

console.log('One animal');
let a=run(T('one')),b=run(swapped(T('one'),'bird','rabbit'));
ok(a.top[0]==='wings',`a bird: wings is strongest, ${P(a.p('wings'))}`);
ok(b.p('ears')>4*a.p('ears')&&b.p('wings')<a.p('wings')/4,`a rabbit: ears ${P(a.p('ears'))} -> ${P(b.p('ears'))}, wings ${P(a.p('wings'))} -> ${P(b.p('wings'))}`);

console.log('Who is "it"?');
a=run(T('who'));b=run(swapped(T('who'),'bear','butterfly'));
ok(a.see('2.0')[0].w==='bear',`the first head looks mostly at bear, ${P(a.see('2.0')[0].p)}`);
ok(b.see('2.0')[0].w==='butterfly',`after the swap, mostly at butterfly, ${P(b.see('2.0')[0].p)}`);
ok(a.p('wings')<.08,`little pull towards wings, ${P(a.p('wings'))}`);
{const f=b.p('wings')/a.p('wings');ok(f>4&&f<6.5,`wings grows about fivefold: ${f.toFixed(1)} times, to ${P(b.p('wings'))}`)}

console.log('Where is it?');
a=run(T('where'));b=run(swapped(T('where'),'garden','sky'));
ok(a.top[0]==='petals',`in the garden: petals ${P(a.p('petals'))}, wings ${P(a.p('wings'))}`);
ok(b.top[0]==='wings',`in the sky: wings ${P(b.p('wings'))}, petals ${P(b.p('petals'))}`);

console.log('Close a head\'s eyes');
a=run(T('eyes'));b=run(T('eyes'),{closed:['3.2']});
ok(a.see('3.2')[0].w==='bird',`the third head looks at bird, ${P(a.see('3.2')[0].p)}`);
ok(b.p('wings')<a.p('wings')/5&&b.p('wings')<.05,`closed: wings ${P(a.p('wings'))} -> ${P(b.p('wings'))}`);
ok(b.top[0]==='eyes'&&b.p('eyes')>.5,`eyes takes over, ${P(a.p('eyes'))} -> ${P(b.p('eyes'))}`);

console.log('A shorter body');
a=run(T('short'));b=run(T('short'),{len:7});
ok(!T('short').slice(felt(T('short'),7).from).includes('bird')&&T('short').slice(felt(T('short'),7).from).includes('garden'),'at 7 words the bird is out and the garden is in');
ok(b.top[0]==='door'&&a.p('door')<.05,`door ${P(a.p('door'))} -> ${P(b.p('door'))}`);

console.log('Under the ground');
a=run(T('strata'));
ok(a.lens.join()==='its,its,eyes,wings','layer by layer: '+a.lens.join(', '));

console.log('The names of the heads, over many stories');
{const S=['the A opened its','a A sat in the garden . it opened its','a A met a B . the B was happy . it opened its','a A met a B . the B shook its','a little A lived by the river . it lifted its'];
 const n=HOOD.map(()=>0);let all=0;
 for(const s of S)for(const x of KINDS.animal)for(const y of KINDS.animal){if(x===y||(!s.includes('B')&&y!==KINDS.animal[x===KINDS.animal[0]?1:0]))continue;
   const w=s.replaceAll('A',x).replaceAll('B',y).split(' '),r=run(w);all++;HOOD.forEach((h,j)=>{if(h.job(r.see(h.id)[0],w.length))n[j]++})}
 HOOD.forEach((h,j)=>ok(n[j]/all>.9,`${h.id} "${h.name}" does its job in ${n[j]} of ${all}`))}

console.log(bad?`\n${bad} failed`:'\nAll good');process.exit(bad?1:0);
