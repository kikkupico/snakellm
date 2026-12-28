/* SnakeLLM: the engine. The chapters, and the vocabulary their scenes are written in, are in chapters.js.
   A language model drawn as a snake crawling out of its burrow across a field.
   - The path the snake leaves is the text. Words are laid on the ground and never move.
   - The body lies over the most recent stretch of path: that stretch is the context.
     The snake has a fixed length (the context window); at first part of it is still in the burrow.
     Once it is fully out, the tail slides off the start of the path and those words drop out of context.
   - The ground is the weights: one grain, the same everywhere, reshaped by training and only read by the snake.
     The body (context) and the ground (weights) together set the pulls. The snake itself carries no knowledge of its own.
   - Layers are strata under the ground. A `strata` step cuts the field open: the body is drawn straight, and what each word
     has gathered sinks as a drop. Each stratum has its own grain, the same all along it.
   - A drop is a vector. A `tastes` step opens drops up to show the amounts inside.
   - Spots ahead are candidate next words; their size is the probability.
   - Attention heads sit in a hood fanned around the main head, like Adisesha's. Each turns to look back along the body,
     and its sightlines land on the words it attends to. The main head alone tastes the spots ahead.
   - Chalk is anything not yet path: a scout's guesses, or attempts in training.
   Each chapter is a list of explicit scene states; the engine only tweens between them. */

const NS='http://www.w3.org/2000/svg';
const $=s=>document.querySelector(s);
function el(n,a,p){const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function txt(s,a,p){const t=el('text',a,p);t.textContent=s;return t}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const pct=p=>p<.005?'<1%':Math.round(p*100)+'%';

/* ---------- the route the path follows (fixed for every chapter) ----------
   It runs right along the bottom, up the right side and back along the top, so the middle of the field stays open. */
const CP=[[58,330],[170,372],[300,338],[420,388],[540,350],[650,392],[758,345],[822,255],[782,162],[665,128],[530,168],[400,128],[270,165],[150,128],[60,170]];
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
// the route never crosses itself, so one side of it is always the open middle of the field and the other the rim
const outward=p=>[-Math.sin(p.a),Math.cos(p.a)],inward=p=>[Math.sin(p.a),-Math.cos(p.a)],forward=p=>[Math.cos(p.a),Math.sin(p.a)];
const deg=a=>a*180/Math.PI;
const place=p=>`translate(${p.x} ${p.y}) rotate(${deg(p.a)})`;

/* ---------- static field ---------- */
const svg=$('#stage'),defs=el('defs',{},svg);
el('rect',{width:900,height:560,rx:14},el('clipPath',{id:'fclip'},defs));
const gField=el('g',{'clip-path':'url(#fclip)'},svg);
el('rect',{x:0,y:0,width:900,height:560,rx:14,class:'fieldbg'},gField);
/* The ground is the weights. Every position in the text uses the same weights, so one tile of grain repeats over the whole
   field and changes everywhere at once. The angles are only illustrative. */
const GRAIN={rough:[20,140,75,165,100,50],nudged:[58,170,45,130,140,15],set:[113,173,53,113,173,53],tuned:[128,160,66,98,186,42],rut:[12,12,12,12,12,12]};
GRAIN.coarse=GRAIN.set.map(a=>Math.round(a/45)*45);   // quantized: each stroke snapped to the nearest of a few directions
const TILE=50;
let grainNow=GRAIN.set.slice();
function strokeD(j,deg){const t=j*Math.PI/3+.4,x=17*Math.cos(t),y=17*Math.sin(t),a=deg*Math.PI/180,u=6*Math.cos(a),v=6*Math.sin(a);
  return`M${(x-u).toFixed(1)} ${(y-v).toFixed(1)}L${(x+u).toFixed(1)} ${(y+v).toFixed(1)}`}
function grainTile(id,cls){const p=el('pattern',{id,width:TILE,height:TILE,patternUnits:'userSpaceOnUse'},defs),
  g=el('g',{transform:`translate(${TILE/2} ${TILE/2})`},p),es=GRAIN.set.map(()=>el('path',{class:cls},g));
  return angles=>es.forEach((e,j)=>e.setAttribute('d',strokeD(j,angles[j])))}
const setTile=grainTile('grain','grain');
function setGrain(g){grainNow=g;setTile(g)}
setGrain(grainNow);
el('rect',{x:0,y:0,width:900,height:560,fill:'url(#grain)'},gField);
{const b=at(S0),back=d=>({x:b.x-d*Math.cos(b.a),y:b.y-d*Math.sin(b.a),a:b.a});   // the burrow
 const m=back(8),e=back(4);
 el('ellipse',{rx:26,ry:33,transform:`translate(3 6) ${place(m)}`,class:'shade'},gField);
 el('path',{d:'M-24 -6C-26 -20 -15 -33 -2 -32C12 -33 22 -21 22 -8C26 4 21 20 11 27C0 35 -15 31 -20 20C-26 13 -23 4 -24 -6Z',transform:place(m),class:'mound'},gField);
 el('ellipse',{rx:15,ry:22,transform:place(e),class:'rim'},gField);
 el('ellipse',{rx:11.5,ry:18,transform:place(e),class:'hole'},gField);
 el('ellipse',{rx:13,ry:20,transform:place(e)},el('clipPath',{id:'mouth'},defs));
 el('path',{d:'M-18 -14C-17 -20 -13 -25 -8 -27M-20 6C-19 12 -16 17 -12 20',class:'moundshine',transform:place(m)},gField);
 for(const[x,y,r]of[[-29,-17,2.4],[-31,10,3.2],[-25,23,2],[4,-38,2.8],[17,33,2.6],[24,27,1.7]])el('ellipse',{cx:x,cy:y,rx:r*1.3,ry:r,transform:place(m),class:'crumb'},gField);
 const f=forward(b),lg=el('linearGradient',{id:'dark',gradientUnits:'userSpaceOnUse',x1:b.x-f[0]*2,y1:b.y-f[1]*2,x2:b.x+f[0]*19,y2:b.y+f[1]*19},defs);
 el('stop',{offset:.15,class:'darkstop'},lg);el('stop',{offset:1,class:'darkstop','stop-opacity':0},lg)}
const gScene=el('g',{},svg);

/* ---------- parts shared by the two views ---------- */
// a word: its source prefix (^ ~ +), then - if it continues the word before it
function parse(t){const src={'^':'prompt','~':'work','+':'tool'}[t[0]]||'';if(src)t=t.slice(1);
  const cont=t.length>1&&t[0]==='-';return{w:cont?t.slice(1):t,src,cont}}
const spacing=ch=>Math.min(72,(RLEN-60)/(ch.max+2));
const sTok=(ch,i)=>S0+(i+1)*spacing(ch);
const atOf=st=>st.at??st.path.length-1;
const unit=(x,y)=>{const l=Math.hypot(x,y)||1;return[x/l,y/l]};
const chipW=t=>14+t.length*7.6;
function chip(g,x,y,w,cls){const cw=chipW(w),c=el('g',{class:'chip '+cls},g);
  el('rect',{x:x-cw/2,y:y-11,width:cw,height:22,rx:6},c);txt(w,{x,y:y+5,'text-anchor':'middle'},c);return cw}
// where a word's chip sits: on the rim side, clear of the widest thing that ever passes over the word.
// The side is taken from a longer stretch of path, so chips don't bunch up where it bends.
function chipAt(s,w){const p=at(s),a=at(s-60),b=at(s+60),n=outward({a:Math.atan2(b.y-a.y,b.x-a.x)}),cw=chipW(w),d=21+Math.abs(n[0])*cw/2+Math.abs(n[1])*11;
  return{x:clamp(p.x+n[0]*d,cw/2+6,894-cw/2),y:p.y+n[1]*d}}
function pathAlong(a,b){let d='';for(let s=a;s<b;s+=4){const p=at(s);d+=(d?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)}const p=at(b);return(d||`M${p.x} ${p.y}`)+'L'+p.x.toFixed(1)+' '+p.y.toFixed(1)}

/* ---------- the snake ----------
   Drawn from above, lit from the top left. A body or a neck is a tube: a line of points {x,y,a} with a half-width at each. */
const LIGHT=[-.45,-.9];
const xy=(x,y)=>x.toFixed(1)+' '+y.toFixed(1);
// a band along the points, from offset f(i) on one side to offset b(i) on the other
function band(pts,f,b){const L=[],R=[];pts.forEach((p,i)=>{const n=outward(p),u=f(i),v=b(i);L.push(xy(p.x+n[0]*u,p.y+n[1]*u));R.push(xy(p.x+n[0]*v,p.y+n[1]*v))});
  return'M'+[...L,...R.reverse()].join('L')+'Z'}
// how far the light falls across the tube at a point: 1 or -1 when it comes from the side, 0 when it runs along it
const lit=p=>{const n=outward(p);return n[0]*LIGHT[0]+n[1]*LIGHT[1]};
/* the markings run down both flanks and leave the back clear for the words' scales. `from` is where they are counted from,
   so that they travel with the snake. */
function tube(g,pts,hw,from=0){
  const w=i=>hw[i],out=band(pts,w,i=>-hw[i]);
  el('path',{d:out,class:'shade',transform:'translate(2.5 5)'},g);
  el('path',{d:out,class:'body'},g);
  let marks='',was;const step=17;
  for(let i=0,s=from;i<pts.length;i++){if(i)s+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);
    const k=Math.floor(s/step);if(i&&k!==was&&hw[i]>4.5){const p=pts[i],n=outward(p),f=forward(p);
      for(const e of[1,-1]){const h=hw[i]-.6,P=(u,v)=>xy(p.x+f[0]*u+n[0]*e*v,p.y+f[1]*u+n[1]*e*v);marks+=`M${P(-5.5,h)}C${P(-4,h*.36)} ${P(4,h*.36)} ${P(5.5,h)}Z`}}
    was=k}
  if(marks)el('path',{d:marks,class:'flank'},g);
  el('path',{d:band(pts,i=>-lit(pts[i])*hw[i]*.94,i=>-lit(pts[i])*hw[i]*.45),class:'under'},g);
  el('path',{d:band(pts,i=>lit(pts[i])*hw[i]*.72,i=>lit(pts[i])*hw[i]*.46),class:'shine'},g)}

/* a head: wide at the jaw, narrow at the neck and the snout, with an eye bulging on each side.
   z: size;  iris: the colour of its eyes, 'h1' to 'h3', the same as its sightline;  gaze: the direction it looks in;  shut: eyes closed */
const HEAD='M-14 -6C-11 -11.5 -5 -14.5 2 -13.5C10 -12.5 21 -8.5 21 0C21 8.5 10 12.5 2 13.5C-5 14.5 -11 11.5 -14 6C-15 2 -15 -2 -14 -6Z';
function snakeHead(g,p,{z=1,cls='',iris='',gaze=p.a,shut,tongue,opacity=1}={}){
  const h=el('g',{transform:place(p)+` scale(${z})`,class:cls,opacity},g),
    local=(x,y)=>[x*Math.cos(p.a)+y*Math.sin(p.a),-x*Math.sin(p.a)+y*Math.cos(p.a)];      // a direction on the page, as the head has it
  if(tongue)el('path',{d:'M18 0C23 -2 26 2 30 0M30 0C32 -1 33 -3 36 -4.5M30 0C32 1 33 3 36 4.5',class:'tongue',opacity:tongue},h);
  const s=local(1.5,3.5),l=local(...LIGHT);
  el('path',{d:HEAD,transform:`translate(${s})`,class:'shade'},h);
  el('path',{d:HEAD,class:'headshape'},h);
  el('path',{d:'M-13 0C-9 -6 -4 -7 1 -3.5C3 -2 3 2 1 3.5C-4 7 -9 6 -13 0Z',class:'crest'},h);
  el('ellipse',{cx:11+l[0]*2,cy:l[1]*4,rx:4.5,ry:2.6,class:'shine'},h);
  for(const y of[-2.7,2.7])el('circle',{cx:17.3,cy:y,r:1,class:'nostril'},h);
  const t=gaze-p.a,look=[Math.cos(t)*1.9,Math.sin(t)*1.9];
  for(const e of[-1,1]){const y=e*8.6,q=el('g',{transform:`translate(4.5 ${y})`},h);
    el('ellipse',{rx:5.8,ry:5.2,class:shut?'eyelid':'eyewhite'},q);
    if(shut){el('path',{d:`M-4.6 ${e*.6}C-2 ${e*3.4} 2 ${e*3.4} 4.6 ${e*.6}`,class:'lid'},q);continue}
    el('circle',{cx:look[0],cy:look[1],r:3.3,class:'iris '+iris},q);
    el('circle',{cx:look[0]*1.15,cy:look[1]*1.15,r:2,class:'pupil'},q);
    el('circle',{cx:look[0]+l[0]*1.6,cy:look[1]+l[1]*1.6,r:1,class:'glint'},q)}
  return h}
const mainHead=(g,p,tongue,gaze)=>snakeHead(g,p,{tongue,gaze});

/* The hood: heads fanned around the main head, after the old pictures of many-headed snakes. As with Shesha and the Khmer nagas,
   the body swells into one shoulder and a scalloped web joins the necks; as with the hydra, each neck leaves along the line of the
   body, one behind another, and arches back. It opens on the inner side only, which keeps it clear of the word chips. */
const SLOT=[36,84,132],CROWN=[56,57,56];                                        // degrees from straight ahead, and how far out
const LEAVE=[13,29,47],TILT=[34,56,84],REST=[62,48,30],ROOT=20;                 // how far behind the head each neck leaves the body, how steeply, and how far back a resting head turns
let shutEyes=()=>false;                                                         // the live page closes the eyes of some heads
const turn=(p,deg)=>{const t=deg*Math.PI/180,f=forward(p),u=inward(p);return[f[0]*Math.cos(t)+u[0]*Math.sin(t),f[1]*Math.cos(t)+u[1]*Math.sin(t)]};
const hoodSpots=(root,slots=SLOT)=>slots.map((s,i)=>{const d=turn(root,s),l=turn(root,s+REST[i]);return{d,x:root.x+d[0]*CROWN[i],y:root.y+d[1]*CROWN[i],a:Math.atan2(l[1],l[0])}});
const shoulder=d=>8*Math.exp(-(((d-40)/26)**2));                                // the swelling, d behind the head
// the middle of a neck: from r, off in direction d, arriving at the head P the way it looks. It bends only so far; the head turns the rest
function neck(r,d,P,look){const out=Math.atan2(P.d[1],P.d[0]),off=Math.atan2(Math.sin(look-out),Math.cos(look-out)),a=out+clamp(off,-1.65,1.65),N=20,h=[Math.cos(a),Math.sin(a)],e=[P.x-h[0]*7,P.y-h[1]*7],L=Math.hypot(e[0]-r.x,e[1]-r.y),g=L*.55,k=L*.3,b=[r.x+d[0]*g,r.y+d[1]*g],c=[e[0]-h[0]*k,e[1]-h[1]*k],o=[r.x,r.y],pts=[];
  for(let i=0;i<=N;i++){const t=i/N,u=1-t,f=j=>u*u*u*o[j]+3*u*u*t*b[j]+3*u*t*t*c[j]+t*t*t*e[j],v=j=>u*u*(b[j]-o[j])+2*u*t*(c[j]-b[j])+t*t*(e[j]-c[j]);
    pts.push({x:f(0),y:f(1),a:Math.atan2(v(1),v(0))})}
  return pts}
/* body(d): the point of the body d behind the head.  necks: [{P, a}], where each head is and which way it looks.
   `back` goes under the body and holds the outline of the whole shape and the web; `front` goes over it and holds the necks. */
function hood(back,front,body,necks,opacity){
  const lines=necks.map((n,i)=>{const p=body(LEAVE[i]),u=inward(p);return neck({x:p.x+u[0]*3,y:p.y+u[1]*3},turn(p,TILT[i]),n.P,n.a)}),N=lines[0].length-1,
    long=lines.map(l=>{const a=l[0],b=l[N];return clamp(Math.hypot(b.x-a.x,b.y-a.y)/46,.55,1)}),
    wide=j=>i=>5.5+7*long[j]*Math.exp(-(((i/N-.6)/.24)**2)),K=Math.round(N*.86),pt=p=>xy(p.x,p.y),main=[24,18,12,6,0].map(body),webs=[];
  // the web: from neck to neck, its edge dipping towards the root between them
  const span=(A,B,c)=>'M'+A.map(pt).join('L')+`Q${c} `+B.slice().reverse().map(pt).join('L')+'Z';
  [main,...lines.map(l=>l.slice(0,K+1))].reduce((A,B)=>{const a=A[A.length-1],b=B[B.length-1],r=body(ROOT);
    webs.push(span(A,B,xy((a.x+b.x)/2*.86+r.x*.14,(a.y+b.y)/2*.86+r.y*.14)));return B});
  {const l=lines[lines.length-1].slice(0,Math.round(N*.5)),p=body(46),u=inward(p);webs.push(span([body(72),body(58)],l,xy(p.x+u[0]*13,p.y+u[1]*13)))}   // the slope of the shoulder
  const shape=(g,cls)=>{const q=el('g',{class:cls,opacity},g);webs.forEach(d=>el('path',{d},q));lines.forEach((l,j)=>{const hw=wide(j);el('path',{d:band(l,hw,i=>-hw(i))},q)});return q};
  shape(el('g',{class:'shade'},back),'').setAttribute('transform','translate(2.5 5)');
  shape(back,'hoodline');
  const w=el('g',{opacity},back);webs.forEach((d,i)=>el('path',{d,class:i<webs.length-1?'web':'slope'},w));
  // the necks, the rearmost first, so that each lies over the one behind it
  const q=el('g',{opacity},front);
  lines.map((l,i)=>i).reverse().forEach(j=>{const l=lines[j],hw=wide(j),m=l.slice(5,-1),k=i=>hw(i+5)*.6*Math.min(1,.15+i/5),ink=i=>clamp((i-1)/7,0,1)*1.7;
    el('path',{d:band(l,hw,i=>-hw(i)),class:'neck'},q);
    el('path',{d:band(m,k,i=>-k(i)),class:'throat'},q);
    el('path',{d:m.map((p,i)=>{if(i%2||i<2||i>m.length-2)return'';const n=outward(p),f=forward(p),w=k(i)-.5;
      return`M${xy(p.x+n[0]*w,p.y+n[1]*w)}Q${xy(p.x-f[0]*3,p.y-f[1]*3)} ${xy(p.x-n[0]*w,p.y-n[1]*w)}`}).join(''),class:'scute'},q);
    for(const e of[1,-1])el('path',{d:band(l,i=>e*hw(i),i=>e*(hw(i)-ink(i))),class:'crease'},q)});    // a line that thickens as the neck comes free
  necks.forEach(({P,a,o=1},i)=>snakeHead(front,{x:P.x,y:P.y,a},{z:.74,iris:'h'+(i+1),shut:shutEyes(i),opacity:o}))}

// a sightline arcs through the open middle of the field, so it never lies along the body it looks back over
function sightline(A,T){const mx=(A.x+T.x)/2,my=(A.y+T.y)/2,D=Math.hypot(T.x-A.x,T.y-A.y),dy=CENTER[1]-my,
  u=unit((CENTER[0]-mx)*.3,dy),lift=Math.min(.42*D,3*Math.abs(dy)+20),C={x:mx+u[0]*lift,y:my+u[1]*lift};
  return{d:`M${A.x} ${A.y}Q${C.x} ${C.y} ${T.x} ${T.y}`,C,D,label:{x:.16*A.x+.48*C.x+.36*T.x,y:.16*A.y+.48*C.y+.36*T.y+(u[1]<0?-8:17)}}}   // labelled past halfway, away from the spots

// a patch of ground: the grain at one place, with (dashed) how it was before
function patch(g,x,y,r,z,angles,was){const p=el('g',{transform:`translate(${x} ${y})`},g);
  el('circle',{r,class:'patch'},p);const q=z===1?p:el('g',{transform:`scale(${z})`},p);
  if(was)was.forEach((d,j)=>el('path',{d:strokeD(j,d),class:'grain was'},q));
  angles.forEach((d,j)=>el('path',{d:strokeD(j,d),class:'grain lit'},q));return p}

const DROP='M0 -11C2 -5 7 -1 7 4A7 7 0 0 1 -7 4C-7 -1 -2 -5 0 -11Z';
function drop(g,x,y,cls='',z=1,opacity=1){const q=el('g',{transform:`translate(${x} ${y}) scale(${z})`,opacity},g);
  el('path',{d:DROP,class:'drop'+cls},q);el('path',{d:'M-4 3.5C-4 1 -2.6 -.8 -1.6 -2.4',class:'dropshine'},q)}
// a stone in the path, with the light on it
function stone(g,p,cls){el('ellipse',{rx:7.5,ry:5.5,transform:place(p),class:'stone '+cls},g);
  if(!/draft|gone/.test(cls))el('ellipse',{cx:p.x+LIGHT[0]*2.6,cy:p.y+LIGHT[1]*2,rx:2.6,ry:1.3,class:'stoneshine'},g)}
// a drop opened up: a vector, one bar per number
function openDrop(g,x,y,t){const Z=4.2,q=el('g',{transform:`translate(${x} ${y})`},g);
  el('path',{d:DROP,transform:`scale(${Z})`,class:'opened'},q);
  t.v.forEach((v,j)=>{const h=clamp(v,.04,1.15)*29;
    el('rect',{x:(j-(t.v.length-1)/2)*6.2-2,y:4*Z+14-h,width:4,height:h,rx:1.5,class:'amount '+(t.c||'')},q)});
  if(t.name)txt(t.name,{x:0,y:-54,'text-anchor':'middle',class:'dropl'},q);
  if(t.op)txt(t.op,{x:-t.gap/2,y:4*Z+6,'text-anchor':'middle',class:'op'},q)}

// x,y is the middle of the card, or with `up` the middle of the edge nearest the snake
function note(lines,x,y,a,{alph,to,up}={}){const g=el('g',{class:'note',opacity:a},gScene),box=el('rect',{rx:8},g);
  const ts=lines.map((l,i)=>txt(l,i?{}:{class:'h'},g)),w=Math.max(...ts.map(t=>t.getComputedTextLength()))+22,h=lines.length*17+10;if(up)y+=up[1]*h/2;
  x=clamp(x-w/2,8,892-w);y=clamp(y-h/2,8,552-h);
  ts.forEach((t,i)=>{t.setAttribute('x',x+11);t.setAttribute('y',y+20+i*17);if(i&&alph)t.setAttribute('opacity',.25+.75*alph[i-1])});
  for(const[k,v]of Object.entries({x,y,width:w,height:h}))box.setAttribute(k,v);
  if(to){const l=el('line',{x1:x+w/2,y1:to.y>y?y+h:y,x2:to.x,y2:to.y,class:'leader'},g);g.prepend(l)}}

/* ---------- the cutaway: strata (layers) under the ground ----------
   Only the last nine words are drawn. */
const LGRAIN=[GRAIN.set,[53,113,173,53,113,173],[0,90,0,90,0,90],[30,30,120,120,30,30],[80,20,140,80,20,140],[45,135,45,135,45,135]];
const LJIT=[40,-35,30,-42,36,-30],STOP=112,SBOT=466;
const setLayer=LGRAIN.map((_,l)=>grainTile('grainL'+l,'grain deep'));
function drawStrata(ch,st,k){
  const X=st.strata,NL=X.nl||3,BAND=(SBOT-STOP)/NL,Z=Math.min(1,BAND/118);
  const last=atOf(st),toks=st.path.map(parse).slice(0,last+1),first=Math.max(0,toks.length-9),n=toks.length-first;
  const colX=i=>n<2?730:150+(730-150)*(i-first)/(n-1),y0=l=>STOP+(l-1)*BAND,yp=l=>y0(l)+78*Z,
    lg=(l,j)=>LGRAIN[l-1][j]+(X.back?LJIT[j]*.45:0);   // in training the grain isn't settled yet; strata are numbered from 1
  for(let l=1;l<=NL;l++)setLayer[l-1](LGRAIN[l-1].map((_,j)=>lg(l,j)));
  const root=el('g',{},gScene),cl=el('g',{'clip-path':'url(#fclip)'},root);
  el('rect',{x:0,y:0,width:900,height:560,class:'fieldbg'},cl);
  for(let l=1;l<=NL;l++){const b={x:0,y:y0(l),width:900,height:BAND};
    el('rect',{...b,class:'stratum',style:`--deep:${Math.round(14*(l-1)/Math.max(1,NL-1))}%`},cl);el('rect',{...b,fill:`url(#grainL${l-1})`},cl);
    txt('layer '+l,{x:14,y:y0(l)+BAND/2+4,class:'lensl'},root)}
  el('rect',{x:0,y:SBOT,width:900,height:560-SBOT,class:'bedrock'},cl);
  for(let l=0;l<=NL;l++)el('line',{x1:0,x2:900,y1:STOP+l*BAND,y2:STOP+l*BAND,class:'seam'},cl);
  // the body, laid straight on the surface
  const B=90,HX=822;
  const tail=first?-20:64,pts=[];for(let x=tail;x<=HX-8;x+=4)pts.push({x,y:B,a:0});
  const wide=x=>(first?10:1.5+8.5*Math.pow(clamp((x-tail)/90,0,1),.6))-3*Math.exp(-(((x-HX+10)/13)**2))+shoulder(HX-8-x)/2,under=el('g',{},cl);
  tube(cl,pts,pts.map(p=>wide(p.x)),tail);
  if(first)txt('…',{x:60,y:52,'text-anchor':'middle',class:'lensl'},root);
  {const M={x:HX,y:B,a:0},on=d=>({x:HX-8-d,y:B,a:0});
   hood(under,root,on,hoodSpots(on(ROOT),[26,68,110]).map(P=>({P,a:P.a})),1);mainHead(root,M)}
  const idx=[];for(let i=first;i<=last;i++)idx.push(i);
  idx.forEach(i=>{const t=toks[i],x=colX(i);
    el('rect',{x:-4,y:-4,width:8,height:8,transform:`translate(${x} ${B}) rotate(45)`,class:'scale '+t.src},root);chip(root,x,48,t.w,t.src)});
  // how far the drops have sunk: they rest just above the next seam
  const restY=d=>d<=0?B+14:STOP+d*BAND-8,lo=Math.floor(k.dep),dropY=restY(lo)+(restY(lo+1)-restY(lo))*(k.dep-lo);
  const active=idx.filter(i=>X.cols!=='last'||i===last),newest=l=>l===Math.ceil(X.depth)?k.a:1,main=i=>i===last?' main':'';
  if(X.depth>0&&!X.back)active.forEach(i=>el('line',{x1:colX(i),x2:colX(i),y1:B+10,y2:dropY,class:'sink'+main(i)},root));
  for(let l=1;l<=X.depth;l++){const g=el('g',{opacity:newest(l)},root),own=LGRAIN[l-1].map((_,j)=>lg(l,j));
    // the grain each drop is worked over by
    active.forEach(i=>{const gt=patch(g,colX(i),yp(l),25*Z,Z,own,X.back&&LGRAIN[l-1].map((d,j)=>d+LJIT[j]));
      if(!X.back)el('line',{x1:0,x2:0,y1:-26*Z,y2:26*Z,class:'sink'+main(i)},gt)});
    // every other drop looks back too (drawn faintly, to the drop before it)
    if(X.cols!=='last'&&!X.back)idx.forEach(i=>{if(i>first)el('path',{d:`M${colX(i-1)} ${y0(l)+10*Z}Q${(colX(i-1)+colX(i))/2} ${y0(l)+46*Z} ${colX(i)} ${y0(l)+46*Z}`,class:'faintlook'},g)});
    (X.arcs||[]).filter(a=>a.l===l).forEach(a=>{Object.entries(a.from).forEach(([j,w])=>{if(+j<first)return;
      const x1=colX(+j),x2=colX(a.to);
      el('path',{d:`M${x1} ${y0(l)+10}Q${(x1+x2)/2} ${y0(l)+52} ${x2} ${y0(l)+46}`,class:'look '+a.c,'stroke-width':1+3*w},g);
      el('circle',{cx:x1,cy:y0(l)+10,r:7,class:'bite '+a.c},g)})})}
  if(X.marks)for(let l=1;l<=NL;l++)idx.forEach(i=>{if(i===last&&l>X.depth)return;
    for(let j=0;j<3;j++)el('circle',{cx:colX(i)-9+j*9,cy:y0(l)+10,r:2.9,class:'mark m'+(j+1),opacity:i===last?newest(l):1},root);
    if(i===last)el('circle',{cx:colX(i),cy:y0(l)+10,r:16,class:'ring',opacity:newest(l)},root)});
  if(X.back){const g=el('g',{opacity:k.a},root);for(let l=1;l<=NL;l++)idx.forEach(i=>{const x=colX(i),y=y0(l);
    el('path',{d:`M${x} ${y+48}V${y+18}M${x-5} ${y+25}L${x} ${y+18}L${x+5} ${y+25}`,class:'backarrow'},g)})}
  if(!X.back&&X.depth>0)active.forEach(i=>drop(root,colX(i),dropY-4,main(i)));
  (X.labels||[]).forEach(b=>{if(b.l>X.depth)return;const right=b.i===last;
    txt(b.t,{x:colX(b.i)+(right?32:0),y:y0(b.l)+(right?82:112),'text-anchor':right?'start':'middle',class:'dropl',opacity:newest(b.l)},root)});
  // the bottom: what the last drop holds becomes the pulls
  if(st.fan&&k.a>0){const g=el('g',{opacity:k.a},root),yc=SBOT+46;
    st.fan.forEach(([w,p],i)=>{const x=650-i*125,r=7+20*Math.sqrt(p);
      if(!i)el('path',{d:`M730 ${SBOT-4}Q728 ${yc} ${x+r+16+w.length*8} ${yc}`,class:'feeler',fill:'none'},g);
      el('circle',{cx:x,cy:yc,r,class:'spotc'+(w===st.truth?' truth':'')},g);
      txt(pct(p),{x,y:yc+4,'text-anchor':'middle',class:'spotp'},g);txt(w,{x:x+r+5,y:yc+5,class:'spotl'},g)})}
  if(st.note)note([st.note.h,...st.note.lines],...(st.note.xy||[450,SBOT+46]),k.a);
}

/* ---------- the field, seen from above ---------- */
function draw(ch,st,k){
  gScene.replaceChildren();
  if(st.strata){drawStrata(ch,st,k);return}
  const sp=spacing(ch),toks=st.path.map(parse);
  const sH=k.sH;                                     // where the head is (moves when the snake crawls)
  const Lb=(ch.len-.5)*sp,sB0=Math.max(S0,sH-Lb);    // where the body starts (the burrow, or the tail)
  const lumpS=sH-sp*(ch.hydra?2.4:.45);
  const wAt=s=>{let w=3+17*Math.pow(clamp((s-(sH-Lb))/Math.min(Lb,170),0,1),.6);w-=.3*w*Math.exp(-(((s-sH+3)/13)**2));   // a tail at one end, a neck at the other
    if(k.heads.length&&ch.hydra)w+=shoulder(sH-s)*k.heads[0].o;
    if(st.lump)w+=18*Math.exp(-(((s-lumpS)/22)**2));return w};
  const ahead=i=>sTok(ch,i)>sH+2,laid=i=>!ahead(i)||(!!toks[i].src&&toks[i].src!=='work'&&!(st.veil!=null&&st.fan));
  const inCtx=i=>sTok(ch,i)>=sB0-1&&!ahead(i),covered=i=>laid(i)&&inCtx(i)&&sTok(ch,i)>=sB0+3;
  const g=el('g',{},gScene),Fh=at(sH+8),fw=forward(Fh);

  // the grain under each word of context (the same tile every time), and one tile close up
  if(st.ground&&k.a>0){const gl=el('g',{opacity:k.a},g);
    toks.forEach((_,i)=>{if(!laid(i)||!inCtx(i))return;const p=at(sTok(ch,i));patch(gl,p.x,p.y,25,1,grainNow,st.was&&GRAIN[st.was])})}
  if(st.lens){const[x,y]=st.lens===true?[640,503]:st.lens;
    txt('the ground, close up',{x:x+61,y:y+5,class:'lensl'},g);patch(g,x,y,49,1.9,grainNow,st.was&&GRAIN[st.was])}

  // the path: a worn trail where the head has been, and a stone for every word
  if(sH>S0+2)el('path',{d:pathAlong(S0,sH),class:'trail'+(st.gone?' gone':'')},g);
  toks.forEach((t,i)=>{if(laid(i))stone(g,at(sTok(ch,i)),t.src+(st.gone?' gone':''))});

  // the body, from the burrow or the tail up to the head
  const dark=()=>{const b=at(S0),f=forward(b),q=[];for(let d=-8;d<=21;d+=3)q.push(d<0?{x:b.x+d*f[0],y:b.y+d*f[1],a:b.a}:at(S0+d));   // the burrow's shade
    el('path',{d:band(q,()=>12,()=>-12),fill:'url(#dark)','clip-path':'url(#mouth)'},g)};
  if(sH>S0+2)dark();
  const gUnder=el('g',{},g);                          // the outline of the hood goes here, beneath the body
  if(sH>S0+1){
    const pts=[],hw=[];for(let s=sB0;s<=sH+4;s+=3){pts.push(at(s));hw.push(wAt(s)/2)}
    tube(g,pts,hw,sB0-sH+1e4);
    if(sB0<=S0)dark();
    // the words the body lies over show through as scales
    toks.forEach((t,i)=>{const s=sTok(ch,i);if(!covered(i)||s>sH-2)return;const p=at(s),r=Math.max(2.8,wAt(s)*.21);
      el('rect',{x:-r,y:-r,width:2*r,height:2*r,rx:1.2,transform:place({...p,a:p.a+Math.PI/4}),class:'scale '+(st.gone?'':t.src)},g)})}
  const tongue=st.fan&&k.a>.3?k.a:0;let gaze=Fh.a;

  // the KV cache: scent dots on each scale under the body (one per head, or one shared), rings where a word is tasted now
  if(sH>S0+1&&(st.marks||st.retaste)){const gm=el('g',{},gScene),fresh=new Set(st.fresh||[]),kv=st.kv||3;
    toks.forEach((_,i)=>{if(!covered(i))return;const s=sTok(ch,i),isNew=fresh.has(i),op=isNew?k.a:1;
      if(st.retaste||isNew){const p=at(s);el('circle',{cx:p.x,cy:p.y,r:10,class:'ring'+(st.retaste?' re':''),opacity:k.a},gm)}
      if(!st.marks||op<=0)return;
      for(let j=0;j<kv;j++){const q=at(s-8-j*7);el('circle',{cx:q.x,cy:q.y,r:kv===1?3.8:2.9,class:'mark '+(kv===1?'shared':'m'+(j+1)),opacity:op},gm)}})}

  // training: a guess at every stone under the body, sized by the pull it gave the true next word
  if(st.guessAll&&k.a>0){const gg=el('g',{opacity:k.a},gScene);
    toks.forEach((_,i)=>{if(!covered(i)||i+1>=toks.length)return;
      const p=at(sTok(ch,i)+sp*.5),u=inward(p),f=Math.abs(Math.sin(i*12.9898)*43758.5453)%1;
      el('circle',{cx:p.x+u[0]*20,cy:p.y+u[1]*20,r:2.5+6*Math.sqrt(.15+.75*f),class:'guess'},gg)})}

  // a drop left at a stone (an encoder state), kept after the body has moved on
  (st.kept||[]).forEach(i=>{const p=at(sTok(ch,i)),u=inward(p);drop(gScene,p.x+u[0]*20,p.y+u[1]*20,' main',.9,k.a)});

  // attention. Transformers have a hood of heads; an earlier snake can only turn its one head.
  const gs=el('g',{},gScene),gFeel=el('g',{opacity:k.a},gScene),gh=el('g',{},gScene),R0=at(Math.max(sB0,sH-ROOT)),labels=[],necks=[];
  if(st.reachAll&&k.a>0){const ga=el('g',{opacity:k.a},gs);toks.forEach((_,i)=>{if(!inCtx(i))return;const p=at(sTok(ch,i));el('line',{x1:p.x,y1:p.y,x2:R0.x,y2:R0.y,class:'allthread'},ga)})}
  if(k.heads.length){
    let near=0;const up=inward(R0),spots=ch.hydra?hoodSpots(R0):[{x:Fh.x+up[0]*8,y:Fh.y+up[1]*8,d:up}];
    k.heads.forEach(hd=>{const P=spots[hd.i],cls='h'+(hd.i+1);let a=P.a;
      if(!hd.idle){const look=(s,w,g2)=>{const q=at(s),L=sightline(P,q);
          el('path',{d:L.d,class:'sight '+cls,'stroke-width':.8+3*w,opacity:.35+.65*w},g2);return{q,L}};
        const g2=el('g',{opacity:hd.o*k.a},gs);(hd.sec||[]).forEach(t=>look(t.s,t.w,g2));
        const{q,L}=look(hd.s,hd.pw,g2);el('circle',{cx:q.x,cy:q.y,r:9,class:'bite '+cls},g2);
        a=Math.atan2(L.C.y-P.y,L.C.x-P.x);
        // a long look is labelled on its arc; short ones are listed behind the hood, away from the spots
        if(hd.name&&L.D>200)labels.push({t:hd.name,...L.label,c:hd.i+1});
        else if(hd.name){const b=spots[spots.length-1],anc=b.d[0]<-.3?'end':b.d[0]>.3?'start':'middle';
          labels.push({t:hd.name,x:b.x+b.d[0]*25,y:b.y+b.d[1]*25+(b.d[1]<0?-15:15)*near+++4,c:hd.i+1,anc})}}
      if(ch.hydra)necks.push({P,a,o:hd.o});else gaze=a});
    if(ch.hydra)hood(gUnder,gh,d=>at(Math.max(sB0,sH-d)),necks,Math.max(...k.heads.map(h=>h.o)))}
  mainHead(gh,Fh,tongue,gaze);

  // word chips beside the path, on the rim side; they never move
  const gc=el('g',{},gScene),spot=toks.map((t,i)=>chipAt(sTok(ch,i),t.w));
  toks.forEach((t,i)=>{if(t.cont&&laid(i))el('line',{x1:spot[i-1].x,y1:spot[i-1].y,x2:spot[i].x,y2:spot[i].y,class:'join'+(inCtx(i)?'':' out')},gc)});
  toks.forEach((t,i)=>{if(laid(i))chip(gc,spot[i].x,spot[i].y,st.veil!=null&&i>=st.veil?'?':t.w,
    t.src+(ahead(i)?' ahead':inCtx(i)?'':' out')+(st.gone?' gone':''))});

  // chalk: a small scout ahead of the head, with its guesses (speculative decoding)
  if(st.draft&&k.a>0){const gd=el('g',{opacity:k.a},gScene),base=atOf(st)+1,sEnd=sTok(ch,base+st.draft.length-1);
    el('path',{d:pathAlong(sH+30,sEnd+4),class:'scout'},gd);
    st.draft.forEach((w,j)=>{const s=sTok(ch,base+j),p=at(s),v=st.verdict?.[j],c=chipAt(s,w);
      stone(gd,p,'draft');
      const cw=chip(gd,c.x,c.y,w,'draft'+verdict(v));
      if(v!=null){const n=inward(p);mark(gd,p.x+n[0]*20,p.y+n[1]*20,v)}});
    snakeHead(gd,at(sEnd+12),{z:.62,cls:'chalk'})}
  // chalk: several attempts from the same spot, one above the other (training on preferences or on checked answers)
  if(st.forks&&k.a>0){const gf=el('g',{opacity:k.a},gScene),n=st.forks.length,gap=n>2?100:120,x0=Fh.x+70;
    st.forks.forEach((f,j)=>{const y=Fh.y+(j-(n-1)/2)*gap,ws=f.w.map(w=>chipW(w)+9),end=x0+ws.reduce((a,b)=>a+b,0);
      el('path',{d:`M${Fh.x+22} ${Fh.y}C${Fh.x+52} ${Fh.y} ${x0-42} ${y} ${x0-6} ${y}L${end} ${y}`,class:'scout'+verdict(f.ok)},gf);
      let x=x0;f.w.forEach((w,q)=>{const cx=x+ws[q]/2;x+=ws[q];
        stone(gf,{x:cx,y,a:0},'draft');chip(gf,cx,y-22,w,'draft'+verdict(f.ok))});
      if(f.ok!=null)mark(gf,end+13,y,f.ok);
      if(f.score)txt(f.score,{x:end+24,y:y+5,class:'spotp score'},gf)})}

  // drops opened up, each tied to the word that let it sink
  if(st.tastes&&k.a>0){const gt=el('g',{opacity:k.a},gScene),gap=st.gap||124,x0=st.tx||130;
    st.tastes.forEach((t,j)=>{const x=x0+j*gap,y=st.ty||215;
      if(t.i!=null){const p=at(sTok(ch,t.i));el('line',{x1:x,y1:y+48,x2:p.x,y2:p.y-9,class:'leader'},gt)}
      openDrop(gt,x,y,{...t,gap})})}

  // stomach contents, notes: in the open field behind the head, above the body
  const up=inward(Fh),off=ch.hydra?108:up[1]<0?92:58,open=[Math.max(170,Fh.x+up[0]*off-fw[0]*120),Fh.y+up[1]*off-fw[1]*120];
  if(st.lump&&k.a>0){const p=at(lumpS);note(['swallowed',...st.lump.map(l=>l[0])],...open,k.a,{up,alph:st.lump.map(l=>l[1]),to:{x:p.x+up[0]*18,y:p.y+up[1]*18}})}
  if(st.note&&k.a>0)note([st.note.h,...st.note.lines],...(st.note.xy||open),k.a,st.note.xy?{}:{up});

  // spots ahead
  if(st.fan&&k.a>0){const gf=el('g',{opacity:k.a},gScene),P0=at(sH+Math.max(sp*1.25,95)),v=[P0.x-Fh.x,P0.y-Fh.y];
    const angs=[0,.62,-.62,1.24,-1.24,1.8];
    st.fan.forEach(([w,p,c],i)=>{const a=angs[i],r=8+22*Math.sqrt(p),x=clamp(Fh.x+v[0]*Math.cos(a)-v[1]*Math.sin(a),r+4,896-r),y=Fh.y+v[0]*Math.sin(a)+v[1]*Math.cos(a);
      const uu=unit(x-Fh.x,y-Fh.y),cc=c?' cut':'';   // c: cut by top-k / top-p
      el('line',{x1:Fh.x+uu[0]*22,y1:Fh.y+uu[1]*22,x2:x-uu[0]*r,y2:y-uu[1]*r,class:'feeler'+cc},gFeel);
      el('circle',{cx:x,cy:y,r,class:'spotc'+cc+(w===st.truth?' truth':'')},gf);
      const tx=x+uu[0]*(r+6),tw=w.length*8,off=Math.abs(uu[0])>=.35&&(uu[0]>0?tx+tw>898:tx-tw<2);     // no room beside the spot: the word goes above it
      const anc=off||Math.abs(uu[0])<.35?'middle':uu[0]>0?'start':'end';
      if(off)txt(w,{x:clamp(x,tw/2+4,896-tw/2),y:y-r-5,'text-anchor':'middle',class:'spotl'+cc},gf);else txt(w,{x:tx,y:y+uu[1]*(r+6)+5+(anc==='middle'?(uu[1]>0?8:-4):0),'text-anchor':anc,class:'spotl'+cc},gf);
      txt(pct(p),{x,y:y+4,'text-anchor':'middle',class:'spotp'+cc},gf);
      if(c)el('line',{x1:x-r*.7,y1:y-r*.7,x2:x+r*.7,y2:y+r*.7,class:'cutx'},gf)})}
  const gl=el('g',{opacity:k.a},gScene);
  labels.forEach(l=>txt(l.t,{x:l.x,y:l.y,'text-anchor':l.anc||'middle',class:'nlab l'+l.c},gl));
}
const verdict=v=>v==null?'':v?' ok':' no';
function mark(g,x,y,v){txt(v?'✓':'✗',{x,y:y+5,'text-anchor':'middle',class:'vmark'+verdict(v)},g)}

/* attention heads for a step, as positions along the route. Transformer chapters (hydra) always show a crown of three heads;
   any without a target in this step rests. */
function headSpec(ch,st,sH){
  const hs=st.heads||[],sp=spacing(ch),sB0=Math.max(S0,sH-(ch.len-.5)*sp);
  if(ch.hydra&&sH-sB0<sp*1.5)return[];
  return(ch.hydra?[0,1,2]:hs.map((_,i)=>i)).map(i=>{const h=hs.find(x=>x.c==='h'+(i+1));
    if(!h)return{i,s:sB0+(sH-sB0)*[.78,.48,.2][i],pw:0,idle:true,o:1};
    const ent=Object.entries(h.t).map(([j,w])=>[+j,w]).sort((a,b)=>b[1]-a[1]);
    return{i,s:sTok(ch,ent[0][0]),pw:ent[0][1],name:h.name,o:1,sec:ent.slice(1).map(([j,w])=>({s:sTok(ch,j),w}))}})}

/* ---------- state and animation ---------- */
const CH=PARTS.flatMap(p=>p.chapters.map(c=>({...c,part:p.title})));
let ci=0,si=0,shown=null,raf=0;
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
function show(c,s,animate=true){
  const ch=CH[c],st=ch.steps[s];
  const sTo=sTok(ch,atOf(st));
  const headsTo=headSpec(ch,st,sTo);
  const prev=animate&&shown&&shown.c===c?shown:null;
  const gFrom=grainNow,gTo=GRAIN[st.grain||'set'];
  const cutaway=st.strata||(prev&&ch.steps[prev.s].strata);      // no crawling while the field is cut open
  const depTo=st.strata?st.strata.depth:0,depFrom=prev&&st.strata&&ch.steps[prev.s].strata?ch.steps[prev.s].strata.depth:depTo;
  const sFrom=prev&&!cutaway?prev.sH:sTo,moved=Math.abs(sTo-sFrom)/spacing(ch);
  cancelAnimationFrame(raf);
  const dur=moved>.1?Math.min(1800,450+240*moved):prev?550:380;
  const t0=performance.now(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame=now=>{const t=reduce?1:clamp((now-t0)/dur,0,1),e=ease(t);
    const sH=sFrom+(sTo-sFrom)*e;
    setGrain(prev?gTo.map((v,j)=>gFrom[j]+(v-gFrom[j])*e):gTo);
    const hs=headsTo.map(h=>{const f=prev&&prev.heads.find(x=>x.i===h.i);
      if(!f)return{...h,o:e};
      return{...h,s:f.s+(h.s-f.s)*e,pw:f.pw+(h.pw-f.pw)*e,sec:e>.6?h.sec:[]}});
    const a=moved>.1?Math.max(0,(t-.65)/.35):Math.min(1,t*1.6);
    draw(ch,st,{sH,heads:hs,a,dep:depFrom+(depTo-depFrom)*e});
    if(t<1)raf=requestAnimationFrame(frame)};
  raf=requestAnimationFrame(frame);
  shown={c,s,sH:sTo,heads:headsTo};
}

/* ---------- panel ---------- */
const sel=$('#chap'),stepsEl=$('#steps');
{let i=0;PARTS.forEach(p=>{const g=document.createElement('optgroup');g.label=p.title;
  p.chapters.forEach(ch=>g.appendChild(new Option(`${++i}. ${ch.title}`,i-1)));sel.appendChild(g)})}
sel.onchange=()=>go(+sel.value,0);
let panelOf=-1;
function renderPanel(){
  const ch=CH[ci],n=ch.steps.length,last=si===n-1;
  if(panelOf!==ci){panelOf=ci;sel.value=ci;document.title=ci?`${ch.title} · SnakeLLM`:'SnakeLLM: language models as a snake';
    $('#ehead').innerHTML=`<p class="kick"><span>${ch.part}</span><span>${ch.yr}</span></p><h2>${ch.title}</h2><p class="esub">${ch.sub}</p>`;
    stepsEl.innerHTML=ch.steps.map(st=>`<li><button type="button"><span class="cap">${st.cap}</span><span class="ml">${st.ml}</span></button></li>`).join('');
    [...stepsEl.children].forEach((li,i)=>li.firstChild.onclick=()=>go(ci,i));
    $('#refs').innerHTML=(ch.refs||[]).length?'Papers: '+ch.refs.map(r=>`<a href="${REFS[r][1]}" target="_blank" rel="noopener">${REFS[r][0]}</a>`).join(' · '):'';
    if($('#play'))$('#play').innerHTML=ch.play?`<a href="live/${ch.play[0]}.html"><b>Play with this:</b> ${ch.play[1]} →</a>`:'';
    $('#scroll').scrollTop=0}
  [...stepsEl.children].forEach((li,i)=>{li.className=i<si?'past':i===si?'cur':'';
    if(i===si)li.firstChild.setAttribute('aria-current','step');else li.firstChild.removeAttribute('aria-current')});
  if(last)$('#play')?.scrollIntoView({block:'nearest'});   // the step itself comes second, so it wins if both don't fit
  stepsEl.children[si].scrollIntoView({block:'nearest'});
  $('#live').textContent=stepsEl.children[si].querySelector('.cap').textContent;
  $('#pos').textContent=`${si+1} / ${n}`;
  $('#prev').disabled=ci===0&&si===0;
  $('#nextlab').textContent=last?(ci<CH.length-1?'Next chapter':'Done'):'Next';
  $('#next').disabled=last&&ci===CH.length-1;
}
function go(c,s){const fwd=c===ci&&s===si+1;ci=c;si=s;renderPanel();show(c,s,fwd);try{history.replaceState(null,'',`#${CH[c].id}/${s+1}`)}catch(e){}}
$('#next').onclick=()=>{if(si<CH[ci].steps.length-1)go(ci,si+1);else if(ci<CH.length-1)go(ci+1,0)};
$('#prev').onclick=()=>{if(si>0)go(ci,si-1);else if(ci>0)go(ci-1,CH[ci-1].steps.length-1)};
addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('select'))return;if(e.key==='ArrowRight')$('#next').click();if(e.key==='ArrowLeft')$('#prev').click()});

/* theme */
const THMK='snakellm-theme',tb=$('#theme');
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
const syncT=()=>{tb.textContent=isDark()?'☀':'☾';tb.title=isDark()?'Light theme':'Dark theme'};
tb.onclick=()=>{const t=isDark()?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem(THMK,t)}catch(e){}syncT()};syncT();

/* the address: #chapter/step */
function fromHash(){const m=location.hash.slice(1).split('/'),c=CH.findIndex(x=>x.id===m[0]);
  return c<0?null:[c,clamp((+m[1]||1)-1,0,CH[c].steps.length-1)]}
addEventListener('hashchange',()=>{const h=fromHash();if(h&&(h[0]!==ci||h[1]!==si))go(...h)});
[ci,si]=fromHash()||[0,0];
renderPanel();show(ci,si,false);
document.fonts?.ready.then(()=>show(ci,si,false));   // notes are sized by their text, so draw again once the fonts are in
