/* Runs the shipped model and tests what the captions and names on the live pages claim.
   node live/check.js            everything
   node live/check.js draw       one page: live, draw, tastes, tracks, scent or light */
const fs=require('fs'),vm=require('vm'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const X=vm.runInNewContext(['weights.js','model.js','world.js'].map(read).join('\n')+';({MODEL,KINDS,HOOD,TRIES,BODY,MOST,felt,swapped,looks,strongest})',{atob});
const{MODEL,KINDS,HOOD,TRIES,BODY,MOST,felt,swapped,looks,strongest}=X;
const only=process.argv[2],want=f=>!only||only===f;
let bad=0;const ok=(c,what)=>{console.log((c?'  ok   ':'  FAIL ')+what);if(!c)bad++};
const P=x=>Math.round(x*100)+'%';
function run(words,{len=BODY,closed=[]}={}){const{ids,from}=felt(words,len),r=MODEL.run(ids,{closed:new Set(closed)}),p=MODEL.softmax(r.logits);
  return{p:w=>p[MODEL.ID.get(w)],top:strongest(p,3).map(t=>t.w),lens:r.lens.map(x=>strongest(MODEL.softmax(x),1)[0].w),
    see:id=>{const[l,h]=id.split('.');return looks(r.look[l][h],words,from)}}}
const T=id=>TRIES.find(t=>t.id===id).path.split(' ');

if(want('live')){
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
}

/* ---------- the sims: each file's SIM object, with the model where it needs one ---------- */
const sim=f=>vm.runInNewContext([...(f==='tracks'?[]:['weights.js','model.js']),'world.js',f+'.js'].map(read).join('\n')+`;({SIM,felt:typeof MODEL==='undefined'?null:felt,swapped,MODEL:typeof MODEL==='undefined'?null:MODEL,KINDS})`,{atob});
const known=(M,ws)=>ws.every(w=>M.ID.has(w));

if(want('draw')){console.log('\nChoosing a spot');const{SIM,felt,MODEL:M}=sim('draw'),L=s=>M.run(felt(s.split(' '),99).ids).logits,t=id=>SIM.tries.find(x=>x.id===id);
 ok(known(M,[...SIM.starts,...SIM.tries.map(x=>x.path)].join(' ').split(' ')),'every starting word is one whole word');
 const go=x=>SIM.choose(L(x.path),x),in20=r=>r.all.slice(0,20).reduce((a,x)=>a+x.p,0);
 let r=go(t('plain'));ok(r.all[0].w==='sat'&&P(r.all[0].p)==='22%'&&Math.abs(in20(r)-.75)<.04,`plain: sat ${P(r.all[0].p)}, outside the strongest 20 ${P(1-in20(r))}`);ok(r.kept.length===M.V.length,'nothing is cut');
 r=go(t('hot'));ok(r.all[0].w==='sat'&&P(r.all[0].p)==='3%'&&in20(r)<.4,`hot: sat ${P(r.all[0].p)}, outside ${P(1-in20(r))}`);
 r=go(t('cold'));ok(r.all[0].w==='sat'&&Math.abs(r.all[0].p-.667)<.05&&in20(r)>.99,`cold: sat ${P(r.all[0].p)}`);
 r=go(t('topk'));ok(r.kept.length===3&&r.sum>.42&&r.sum<.55,`top 3 hold ${P(r.sum)}`);
 r=SIM.choose(L('the rabbit shook its'),t('topk'));ok(r.kept.length===3&&r.all[0].p>.9,`rabbit shook its: three kept, one word has ${P(r.all[0].p)}`);
 r=go(t('topp'));ok(r.kept.length===1,'top-p: one is enough');r=SIM.choose(L('a little fox'),t('topp'));ok(r.kept.length>80&&r.kept.length<90,`a little fox: ${r.kept.length} kept`);
 const w=t('greedy').path.split(' ');while(w.length<SIM.max)w.push(SIM.choose(L(w.join(' ')),t('greedy')).kept[0].w);
 const g=w.join(' ');ok(w.length-13===9&&w.slice(13).every((x,i)=>x===w[i]),'greedy goes in circles: '+g)}

if(want('tastes')){console.log('\nWhat a stone tastes like');const{SIM,MODEL:M}=sim('tastes');
 ok(known(M,[...Object.values(SIM.lists).flat(),...SIM.tries.flatMap(t=>t.words||[])]),'every word offered is one whole word');
 const a=SIM.alike('cat','kitten'),b=SIM.alike('cat','pond'),c=SIM.alike('kitten','pond');ok(a>b+.3&&a>c+.3,`cat kitten ${a.toFixed(2)}, cat pond ${b.toFixed(2)}, kitten pond ${c.toFixed(2)}`);
 let n=SIM.near('pond',5).map(x=>x.w);ok(n[0]==='lake'&&n.includes('river')&&n.includes('stream'),'near pond: '+n.join(', '));
 n=SIM.near('happy',5).map(x=>x.w);ok(n[0]==='joyful'&&n.includes('sad'),'near happy: '+n.join(', '));
 ok(SIM.cut('snake').join()==='sn,##ake'&&!M.ID.has('snake'),'snake is cut into '+SIM.cut('snake').join(' '));ok(SIM.cuts.every(w=>SIM.cut(w).length<=SIM.max),'pieces: '+SIM.cuts.map(w=>SIM.cut(w).join('·').replace(/##/g,'')).join('  '))}

if(want('tracks')){console.log('\nThe two-word snake');const{SIM}=sim('tracks'),f=(s,n,extra=[])=>SIM.follow([...SIM.paths,...extra],SIM.ctx(s.split(' '),n)),x=(r,w)=>r.list.find(y=>y.w===w)?.c||0,cat='a cat sat by the pond and then it';
 let r=f(cat,2);ok(x(r,'barked')>x(r,'purred')&&x(r,'purred')>0,'after "then it": '+r.list.map(y=>y.w+' '+y.c).join(', '));
 ok(JSON.stringify(r)===JSON.stringify(f(cat.replace('cat','duck'),2)),'a duck changes nothing');
 r=f(cat,8);ok(r.n===2&&x(r,'purred')===1&&x(r,'slept')===1,'eight words: '+r.list.map(y=>y.w+' '+y.c).join(', '));
 ok(f(cat.replace('pond','river'),8).n===0,'a river: no tracks');ok(f('a kitten',2).n===0&&f('a kitten',1).n===0,'a kitten: no tracks, even at one word');
 ok(f('a kitten',2,['a kitten slept .']).n===1,'after wearing one in: a track');
 // can the short snake walk a path that isn't there? look for "a duck ... barked"
 const seen=new Set(SIM.paths),out=new Set();(function walk(w){if(out.size>4000||w.length>SIM.max)return;const g=f(w.join(' '),2);for(const y of g.list){const v=[...w,y.w];if(y.w==='.')out.add(v.join(' '));else walk(v)}})(['a','duck']);
 const odd=[...out].filter(p=>!seen.has(p)&&p.includes('barked'));ok(odd.length>0,`from "a duck", ${out.size} endings, such as: ${odd[0]}`)}

if(want('scent')){console.log('\nScent on the scales');const{SIM,felt,swapped,MODEL:M}=sim('scent'),w=SIM.tries[0].path.split(' '),C=M.cache(),I=v=>felt(v,99).ids;
 ok(M.run(I(w),{cache:C}).tasted===w.length+1&&w.length+1===11,'crossing the path tastes all 11');
 const v=[...w,'eyes'],a=M.run(I(v),{cache:C}),b=M.run(I(v)),k=b.work/a.work;ok(a.tasted===1&&b.tasted===12&&k>7&&k<8,`one more word: 1 against 12 tasted, ${k.toFixed(1)} times the work`);
 ok(a.logits.every((x,i)=>x===b.logits[i]),'the pulls are exactly the same');
 for(const[from,to,n]of[['rabbit','fox',9],['opened','shook',2]]){const D=M.cache();M.run(I(w),{cache:D});const u=swapped(w,from,to);SIM.trim(D,1+u.findIndex((x,j)=>x!==w[j]));const r=M.run(I(u),{cache:D}),q=M.run(I(u));
  ok(r.tasted===n&&r.logits.every((x,i)=>x===q.logits[i]),`swapping ${from}: ${r.tasted} tasted again, same pulls`)}
 let s=[...w],prev=0,grows=true;for(let i=0;i<8;i++){const x=M.run(I(s)).work;grows=grows&&x>prev;prev=x;s.push('and')}ok(grows,'without scent every move costs more than the last')}

if(want('light')){console.log('\nLighter ground');const{SIM,felt,MODEL:M}=sim('light'),t=id=>SIM.tries.find(x=>x.id===id),best=l=>{let b=0;for(let i=1;i<l.length;i++)if(l[i]>l[b])b=i;return b};
 const texts=SIM.stories.map(s=>felt(s.split(' '),99).ids);ok(texts.flat().every(i=>i!==undefined),'every word in the stories is known');
 const moves=()=>texts.flatMap(ids=>{const C=M.cache();return ids.slice(1).map((_,i)=>best(M.run(ids.slice(0,i+2),{cache:C}).logits))});
 M.coarsen(8);const base=moves(),on=texts.flatMap(ids=>ids.slice(1)),top={};
 for(const b of SIM.bits){M.coarsen(b);const m=moves(),same=Math.round(m.filter((x,i)=>x===base[i]).length/m.length*100);top[b]=M.V[best(M.run(felt(t('b8').path.split(' '),99).ids).logits)];
  ok(SIM.same[b]===same,`${b} bits: the same strongest word ${same}% of the time; the bird opened its ${top[b]}`);
  if(b===2){const self=m.filter((x,i)=>x===on[i]).length/m.length;ok(self>.8,`at 2 bits the strongest is the word it stands on, ${P(self)} of the time`);ok(M.V[best(M.run(felt(t('b2').path.split(' '),99).ids).logits)]==='fox','a little fox: fox')}}
 ok(top[8]==='wings'&&top[5]==='wings'&&top[4]!=='wings','wings leads at 8 and 5 bits, not at 4');M.coarsen(8);
 const count=vm.runInNewContext(read('weights.js')+';Object.values(WEIGHTS.index).reduce((a,[,s])=>a+s.reduce((x,y)=>x*y,1),0)');ok(count===SIM.numbers,`${count} weights`)}

console.log(bad?`\n${bad} failed`:'\nAll good');process.exit(bad?1:0);
