/* The model behind the live snake: SimpleStories-V2-1.25M, a small Llama-style transformer (4 layers of 4 heads).
   It is only run here, never trained. weights.js is loaded first.

   MODEL.run(ids,{closed}) reads a list of token ids and returns, for the last one,
     logits  one per vocabulary word
     lens    the same after each layer: what the drop would lay if the ground stopped there
     look    look[layer][head] = how much that head looks at each token
     work    how many multiplications it took (reading the lens isn't counted)
     tasted  how many tokens went through the layers
   closed is a set of 'layer.head' whose output is set to zero.
   cache, from MODEL.cache(), keeps every token's keys and values, so the next run only works on tokens added since.
   MODEL.coarsen(bits) rounds the weights further, from 8 bits down to 2.  MODEL.taste(id) is a word's vector. */
const MODEL=(()=>{
  const V=WEIGHTS.vocab.split(' '),ID=new Map(V.map((w,i)=>[w,i]));
  const bin=atob(WEIGHTS.data),buf=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
  WEIGHTS.data='';
  const T={};
  // each row of a matrix has its own scale; with fewer bits, each number moves to the nearest of fewer steps
  function coarsen(bits){const n=2**(bits-1)-1;
    for(const[k,[o,shape]]of Object.entries(WEIGHTS.index)){const[r,c]=shape;
      if(shape.length===1){T[k]=new Float32Array(buf.buffer,o,r);continue}
      const s=new Float32Array(buf.buffer,o,r),q=new Int8Array(buf.buffer,o+4*r,r*c),m=T[k]||(T[k]=new Float32Array(r*c));
      for(let i=0;i<r;i++)for(let j=0;j<c;j++)m[i*c+j]=(bits===8?q[i*c+j]:Math.round(q[i*c+j]*n/127)*127/n)*s[i]}}
  coarsen(8);
  const D=128,H=4,KV=2,d=32,L=4,F=341,EMB=T['embed_tokens'];
  // m is rows×cols; out = m·x
  let work=0;
  function mul(m,x,rows){const c=x.length;work+=rows*c;const y=new Float32Array(rows);
    for(let i=0,p=0;i<rows;i++){let a=0;for(let j=0;j<c;j++)a+=m[p++]*x[j];y[i]=a}return y}
  function norm(x,w){let s=0;for(const v of x)s+=v*v;s=1/Math.sqrt(s/D+1e-6);return x.map((v,i)=>v*w[i]*s)}
  // position: each pair of numbers is turned by an angle that grows along the path (RoPE)
  function turn(v,o,pos){const h=d/2;for(let i=0;i<h;i++){const a=pos/10000**(2*i/d),c=Math.cos(a),s=Math.sin(a),x=v[o+i],y=v[o+i+h];
    v[o+i]=x*c-y*s;v[o+i+h]=y*c+x*s}}
  function softmax(a,t=1){let m=-Infinity;for(const v of a)if(v>m)m=v;let z=0;const p=Float32Array.from(a,v=>{const e=Math.exp((v-m)/t);z+=e;return e});
    return p.map(v=>v/z)}
  const out=x=>mul(EMB,norm(x,T['norm']),V.length);
  const cache=()=>({n:0,K:Array.from({length:L},()=>[]),U:Array.from({length:L},()=>[])});
  function run(ids,{closed=new Set(),cache:C=cache()}={}){
    const n=ids.length,at=C.n,look=[],lens=[];work=0;
    let X=ids.slice(at).map(id=>EMB.slice(id*D,id*D+D));
    for(let l=0;l<L;l++){const g=k=>T[`layers.${l}.${k}`];
      const Y=X.map(x=>norm(x,g('input_layernorm')));
      const Q=Y.map((y,i)=>{const q=mul(g('self_attn.q_proj'),y,H*d);for(let h=0;h<H;h++)turn(q,h*d,at+i);return q});
      const K=C.K[l];K.push(...Y.map((y,i)=>{const k=mul(g('self_attn.k_proj'),y,KV*d);for(let h=0;h<KV;h++)turn(k,h*d,at+i);return k}));
      const U=C.U[l];U.push(...Y.map(y=>mul(g('self_attn.v_proj'),y,KV*d)));
      const seen=[];
      const O=Q.map((q,m)=>{const o=new Float32Array(D),i=at+m;work+=2*D*(i+1);
        for(let h=0;h<H;h++){const kv=(h*KV/H|0)*d,s=new Float32Array(i+1);
          for(let j=0;j<=i;j++){let a=0;for(let c=0;c<d;c++)a+=q[h*d+c]*K[j][kv+c];s[j]=a/Math.sqrt(d)}
          const w=softmax(s);if(i===n-1)seen.push(Array.from(w));
          if(closed.has(l+'.'+h))continue;
          for(let j=0;j<=i;j++)for(let c=0;c<d;c++)o[h*d+c]+=w[j]*U[j][kv+c]}
        return mul(g('self_attn.o_proj'),o,D)});
      look.push(seen);
      X=X.map((x,i)=>{x=x.map((v,c)=>v+O[i][c]);const y=norm(x,g('post_attention_layernorm'));
        const a=mul(g('mlp.gate_proj'),y,F),b=mul(g('mlp.up_proj'),y,F),m=mul(g('mlp.down_proj'),a.map((v,c)=>v/(1+Math.exp(-v))*b[c]),D);
        return x.map((v,c)=>v+m[c])});
      const w=work;lens.push(out(X[X.length-1]));if(l<L-1)work=w}
    C.n=n;return{logits:lens[L-1],lens,look,work,tasted:n-at}}
  return{V,ID,L,H,KV,D,START:ID.get('[EOS]'),run,softmax,cache,coarsen,taste:id=>EMB.subarray(id*D,id*D+D)};
})();
