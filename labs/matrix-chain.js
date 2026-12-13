/* Matrix composition workshop. Matrices are row-major; column vectors act on the right. */
window.createMatrixChain = function(env) {
 'use strict';
 const {$,state,I,C,apply,mm,inverse,rot,rad,lerp,det,norm,dot,f,pair,matrixHTML,stat,point,stop,play,draw,grid,axes,robot,arrow,polygon,circle,text,line,checked,shapes}=env;
 const names=['A','B','C'], transpose=a=>[a[0],a[2],a[1],a[3]];
 let matrices=[],scope=-1,message='';
 const columnMap=(a,choice)=>choice==='first'?[a[0],0,a[2],1]:choice==='second'?[1,a[1],0,a[3]]:a;
 const make=(a=I.slice(),relation='custom')=>({a:a.slice(),relation,columns:'both',separation:90,lengths:[1,1]});
 function raw(i,seen=new Set()) {
  const m=matrices[i]; if(!m||seen.has(i))return null;
  if(m.relation==='custom')return m.a.slice();
  seen.add(i);const [kind,index]=m.relation.split(':'),source=raw(Number(index),seen),a=source?columnMap(source,matrices[Number(index)].columns):null;
  return a?(kind==='transpose'?transpose(a):inverse(a)):null;
 }
 function effective(i) {
  const a=raw(i);if(!a)return null;
  return columnMap(a,matrices[i].columns);
 }
 function product(count=matrices.length) {let a=I.slice();for(let i=0;i<count;i++){const m=effective(i);if(!m)return null;a=mm(m,a);}return a;}
 function sample(t=state.t) {
  const count=matrices.length,position=Math.min(count,t*count),index=scope<0?Math.min(count-1,Math.floor(position)):scope;
  const fraction=scope<0?(t>=1?1:position-index):t, before=product(index),full=effective(index);
  if(!before||!full)return {a:I.slice(),t:[0,0],invalid:true,index,fraction};
  const active=lerp(I,full,fraction);
  return {a:mm(active,before),t:[0,0],before,active,index,fraction};
 }
 function target(){return {a:product(scope<0?matrices.length:scope+1)||I.slice(),t:[0,0]};}
 function resetProgress(note='Experiment updated. Predict the result, then press Go.') {
  stop();state.t=0;$('#progress').value=0;$('#status').textContent=note;draw();
 }
 function error(note){message=note;$('#chain-message').textContent=note;}
 function sync(editing=null) {
  matrices.forEach((m,i)=>{
   const a=raw(i),card=$(`#chain-${i}`);
   card.querySelectorAll('[data-entry]').forEach(el=>{el.disabled=m.relation!=='custom';if(el!==editing)el.value=a?f(a[Number(el.dataset.entry)]):'';});
   if(a){m.lengths=[Math.hypot(a[0],a[2]),Math.hypot(a[1],a[3])];}
   card.querySelectorAll('[data-length]').forEach(el=>el.value=a?f(m.lengths[Number(el.dataset.length)]):'');
   const n=a?m.lengths[0]*m.lengths[1]:0;
   card.querySelector('.chain-metrics').textContent=a?`Lengths: ${f(m.lengths[0])}, ${f(m.lengths[1])} · angle: ${n>1e-9?f(Math.acos(Math.max(-1,Math.min(1,(a[0]*a[1]+a[2]*a[3])/n)))*180/Math.PI)+'°':'undefined'} · det: ${f(det(a))}`:'Inverse unavailable: the source matrix is singular.';
  });
 }
 function setCustom(i,a){matrices[i].relation='custom';matrices[i].a=a;const sel=$(`#chain-${i} [data-relation]`);if(sel)sel.value='custom';sync();}
 function render() {
  $('#experiment').innerHTML=`<p class="chain-order">Apply A first, then B, then C. The product is written in the opposite order: <strong>${names.slice(0,matrices.length).reverse().join(' ')}</strong>.</p>
   <div class="presets"><button data-demo="rotation">R then Rᵀ</button><button data-demo="rotation-reverse">Rᵀ then R</button><button data-demo="scaled">Scaled perpendicular</button><button data-demo="oblique">Unit, oblique</button><button data-demo="inverse">A then A⁻¹</button></div>
   <div id="chain-cards">${matrices.map((m,i)=>`<section class="chain-card" id="chain-${i}" data-index="${i}">
    <h3>Matrix ${names[i]} ${i?'· applied '+(i===1?'second':'third'):'· applied first'}</h3>
    ${i?`<label>Choose this matrix<select data-relation><option value="custom">Edit / generate a matrix</option>${names.slice(0,i).map((name,j)=>`<option value="transpose:${j}">Transpose of ${name} (${name}ᵀ)</option><option value="inverse:${j}">Inverse of ${name} (${name}⁻¹)</option>`).join('')}</select></label>`:''}
    <div class="matrix-input">${['a · x from x','b · x from y','c · y from x','d · y from y'].map((s,j)=>`<label>${s}<input type="number" step="any" min="-8" max="8" value="${m.a[j]}" data-entry="${j}" aria-label="Matrix ${names[i]} ${s}"></label>`).join('')}</div>
    <label>Apply<select data-columns><option value="both">Both columns · whole matrix</option><option value="first">First column only · keep ĵ unchanged</option><option value="second">Second column only · keep î unchanged</option></select></label>
    <div class="presets"><button data-preset-chain="identity">Identity</button><button data-preset-chain="scale">Scale x</button><button data-preset-chain="shear">Shear x</button><button data-preset-chain="random">Random</button></div>
    <details class="chain-generator"><summary>Column angles and magnitudes</summary>
     <label>Angle between columns (degrees)<input data-separation type="number" min="1" max="179" step="1" value="${m.separation}"></label>
     <div class="buttons"><button data-generate="90">Random · 90° apart</button><button data-generate="theta">Random · chosen angle</button></div>
     <div class="row">${['First','Second'].map((s,j)=>`<label>${s} length<input data-length="${j}" aria-label="Matrix ${names[i]} ${s.toLowerCase()} column length" type="number" min="0" max="8" step="0.1" value="1"></label>`).join('')}</div>
     <div class="buttons"><button data-set-lengths>Apply lengths</button><button data-unit="0">First unit</button><button data-unit="1">Second unit</button><button data-unit="both">Both unit</button></div>
    </details><p class="chain-metrics"></p>
    <div class="buttons"><button data-swap="${i-1}" ${i===0?'disabled':''}>Swap with ${names[i-1]||'previous'}</button><button data-swap="${i+1}" ${i===matrices.length-1?'disabled':''}>Swap with ${names[i+1]||'next'}</button></div>
    <div class="chain-transport"><div class="buttons"><button class="primary" data-stage-go>Go with ${names[i]}</button><button data-stage-pause disabled>Pause</button><button data-stage-replay>Replay</button></div>
    <label>Matrix ${names[i]} progress · <output data-stage-percent>0%</output><input data-stage-progress aria-label="Matrix ${names[i]} progress" type="range" min="0" max="1" step="0.001" value="0"></label>
    <p>${i?'Earlier matrices stay fully applied. Only this matrix moves.':'Only this matrix moves.'}</p></div>
   </section>`).join('')}</div>
   <div class="buttons"><button id="chain-add" ${matrices.length===3?'disabled':''}>Add another matrix</button><button id="chain-remove" ${matrices.length===1?'disabled':''}>Remove last matrix</button></div>
   <label>Animate<select id="chain-scope"><option value="-1">All matrices, one after another</option>${matrices.map((_,i)=>`<option value="${i}">Matrix ${names[i]} only, after earlier matrices</option>`).join('')}</select></label>
   <label>Show x / y effects<select id="chain-effects"><option value="both">Both column contributions</option><option value="first">First column: a affects x, c affects y</option><option value="second">Second column: b affects x, d affects y</option><option value="none">Hide component arrows</option></select></label>
   <p>Swapping keeps the current matrix values and turns linked matrices into editable copies.</p><p>Linked transpose and inverse use the map selected in the source’s Apply control.</p><p id="chain-message" role="status"></p>`;
  $('#chain-scope').value=scope;
  matrices.forEach((m,i)=>{
   const card=$(`#chain-${i}`);if(i)card.querySelector('[data-relation]').value=m.relation;
   card.querySelector('[data-columns]').value=m.columns;
   card.querySelectorAll('[data-entry]').forEach(el=>el.oninput=()=>{if(!Number.isFinite(el.valueAsNumber))return;m.a[Number(el.dataset.entry)]=Math.max(-8,Math.min(8,el.valueAsNumber));sync(el);resetProgress();});
   card.querySelectorAll('[data-entry]').forEach(el=>el.onblur=()=>sync());
   const relation=card.querySelector('[data-relation]');if(relation)relation.onchange=()=>{if(relation.value==='custom')m.a=raw(i)||I.slice();m.relation=relation.value;sync();resetProgress();};
   card.querySelector('[data-columns]').onchange=e=>{m.columns=e.target.value;sync();resetProgress();};
   card.querySelector('[data-separation]').oninput=e=>{if(Number.isFinite(e.target.valueAsNumber))m.separation=Math.max(1,Math.min(179,e.target.valueAsNumber));};
   card.querySelectorAll('[data-preset-chain]').forEach(b=>b.onclick=()=>{const kind=b.dataset.presetChain;setCustom(i,kind==='identity'?I.slice():kind==='scale'?[2,0,0,1]:kind==='shear'?[1,1,0,1]:Array.from({length:4},()=>Math.round((Math.random()*4-2)*10)/10));error('');resetProgress();});
   card.querySelectorAll('[data-generate]').forEach(b=>b.onclick=()=>{const theta=rad(b.dataset.generate==='90'?90:m.separation),phi=Math.random()*Math.PI*2,l=m.lengths;setCustom(i,[l[0]*Math.cos(phi),l[1]*Math.cos(phi+theta),l[0]*Math.sin(phi),l[1]*Math.sin(phi+theta)]);error('');resetProgress();});
   function changeLengths(unit) {
    const a=raw(i);if(!a){error('Choose an invertible source matrix before changing its column lengths.');return;}
    const requested=Array.from(card.querySelectorAll('[data-length]'),el=>el.valueAsNumber);
    for(let col=0;col<2;col++){
     if(unit!==undefined&&unit!=='both'&&Number(unit)!==col)continue;
     const len=unit===undefined?requested[col]:1,n=Math.hypot(a[col],a[col+2]);
     if(!Number.isFinite(len)||len<0||len>8){error('Choose a column length between 0 and 8.');return;}
     if(n<1e-9&&len>0){error('A zero column has no direction. Generate a direction first.');return;}
     a[col]=n>1e-9?a[col]*len/n:0;a[col+2]=n>1e-9?a[col+2]*len/n:0;
    }
    setCustom(i,a);error('');resetProgress();
   }
   card.querySelector('[data-set-lengths]').onclick=()=>changeLengths();
   card.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>changeLengths(b.dataset.unit));
   card.querySelectorAll('[data-swap]').forEach(b=>b.onclick=()=>swap(i,Number(b.dataset.swap)));
   card.querySelector('[data-stage-go]').onclick=()=>startStage(i);
   card.querySelector('[data-stage-replay]').onclick=()=>startStage(i,true);
   card.querySelector('[data-stage-pause]').onclick=()=>{stop();$('#status').textContent=`Matrix ${names[i]} paused. Use its progress slider or Go button to continue.`;draw();};
   card.querySelector('[data-stage-progress]').oninput=e=>{
    stop();scope=i;$('#chain-scope').value=i;state.t=Number(e.target.value);$('#progress').value=state.t;
    $('#status').textContent=`Inspecting matrix ${names[i]} at ${Math.round(state.t*100)}%. Earlier matrices are held at their completed result.`;draw();
   };
  });
  $('#chain-add').onclick=()=>{if(matrices.length<3){matrices.push(make([1,1,0,1]));render();resetProgress();}};
  $('#chain-remove').onclick=()=>{if(matrices.length>1){matrices.pop();if(scope>=matrices.length)scope=-1;render();resetProgress();}};
  $('#chain-scope').onchange=e=>{scope=Number(e.target.value);resetProgress();};
  $('#chain-effects').onchange=draw;
  document.querySelectorAll('[data-demo]').forEach(b=>b.onclick=()=>demo(b.dataset.demo));
  sync();error(message);
 }
 function startStage(i,replay=false) {
  if(state.running&&scope===i&&!replay)return;
  const at=sample();
  const fraction=!replay&&scope===i&&state.t<1?state.t:!replay&&scope<0&&at.index===i&&at.fraction<1?at.fraction:0;
  stop();scope=i;$('#chain-scope').value=i;state.t=fraction;$('#progress').value=fraction;
  play();draw();
 }
 function swap(i,j) {
  if(j<0||j>=matrices.length)return;
  const values=matrices.map((_,k)=>raw(k));
  if(values.some(a=>!a)){error('Choose a valid matrix before swapping: a linked inverse is undefined.');return;}
  matrices=matrices.map((m,k)=>({...m,a:values[k],relation:'custom'}));
  [matrices[i],matrices[j]]=[matrices[j],matrices[i]];
  scope=-1;message=`Swapped ${names[i]} and ${names[j]}. Current values are preserved as editable matrices. Compare the new product.`;
  render();resetProgress('Order changed. Press Go to compare the new matrix sequence.');
 }
 function updateTransports() {
  $('#progress').value=scope<0?state.t:(scope+state.t)/matrices.length;
  const active=sample().index;
  matrices.forEach((_,i)=>{
   const card=$(`#chain-${i}`),fraction=scope<0?Math.max(0,Math.min(1,state.t*matrices.length-i)):i<scope?1:i===scope?state.t:0;
   card.querySelector('[data-stage-progress]').value=fraction;
   card.querySelector('[data-stage-percent]').textContent=Math.round(fraction*100)+'%';
   card.querySelector('[data-stage-pause]').disabled=!state.running||i!==active;
  });
 }
 function selectAll(restart=false) {
  if(scope>=0){stop();state.t=restart?0:(scope+state.t)/matrices.length;scope=-1;$('#chain-scope').value=-1;}
 }
 function playAll(replay=false) {
  if(replay){stop();state.t=0;}
  selectAll(true);
  if(!state.running)play();draw();
 }
 function pauseAll() {
  const wasRunning=state.running;selectAll();
  if(wasRunning){stop();$('#pause').textContent='Resume';$('#status').textContent='Full sequence paused. Resume or use the full sequence progress slider.';}
  else play();draw();
 }
 function scrubAll(t) {
  stop();scope=-1;$('#chain-scope').value=-1;state.t=t;
  $('#status').textContent=`Inspecting ${Math.round(t*100)}% of the full matrix sequence.`;draw();
 }
 function demo(kind) {
  const r=rot(rad(30));
  matrices=[make(kind==='scaled'?mm(r,[2,0,0,3]):kind==='oblique'?[r[0],0,r[2],1]:kind==='inverse'?[1.5,.5,.25,1]:kind==='rotation-reverse'?transpose(r):r),make(I,kind==='inverse'?'inverse:0':'transpose:0')];
  scope=-1;message=kind==='rotation-reverse'?'Apply Rᵀ first, then R. The product RRᵀ returns the plane to its original position.':kind==='rotation'?'Both columns have unit length and are perpendicular. Predict RᵀR.':kind==='scaled'?'Still perpendicular, but lengths are 2 and 3. Does the transpose undo the scaling?':kind==='oblique'?'Both columns have unit length, but are 60° apart. Does the transpose undo this map?':'The linked inverse undoes A whenever A is invertible.';
  render();resetProgress('Example ready. Press Go to apply the two matrices in sequence.');
 }
 function build(){matrices=[make([1,.5,.5,1]),make(I,'transpose:0')];scope=-1;message='';render();}
 function drawScene() {
  updateTransports();
  const s=sample(),p=point(),old=$('#layers').value!=='transformed',visible=$('#layers').value!=='original';
  if(checked('world-grid'))grid();axes();robot(p);
  if(s.invalid){$('#readout').innerHTML=stat('Cannot apply this chain: an inverse is undefined. Its source has zero determinant. Change the source matrix or choose another operation.',true);return;}
  const {a,before,active,index,fraction}=s,q=apply(before,p),out=apply(a,p),shape=shapes[$('#geometry').value];
  if(checked('new-grid')&&visible)grid(a,[0,0],'#abc9d7',.65);
  if(old){if(checked('shape'))polygon(shape.map(v=>apply(before,v)),C.old,C.old,.08,'5 4');arrow([0,0],q,C.old,`${index?names[index-1]+'…P':'P'} · input`,2,'5 5');if(checked('basis-arrows')){arrow([0,0],apply(before,[1,0]),C.old,'',1.5,'5 4');arrow([0,0],apply(before,[0,1]),C.old,'',1.5,'5 4');}}
  if(visible){
   if(checked('shape'))polygon(shape.map(v=>apply(a,v)),C.out,C.out,.16);
   if(checked('preview')&&state.t<.999){const dest=target().a;if(checked('shape'))polygon(shape.map(v=>apply(dest,v)),C.out,'none',0,'3 5');const end=apply(dest,p);circle(end,7,C.out,{fill:'none',stroke:C.out,'stroke-width':1.5,'stroke-dasharray':'4 3'});text(end,'chain destination',C.out,12,18);}
   if(checked('basis-arrows')){arrow([0,0],[a[0],a[2]],C.one,'transformed î',3);arrow([0,0],[a[1],a[3]],C.two,'transformed ĵ',3);}
   arrow([0,0],out,C.out,'',3);circle(out,4,C.out);text(out,`${names[index]} q`,C.out,12,21);
   if(checked('components')){
    const view=$('#chain-effects').value,first=[active[0]*q[0],active[2]*q[0]],joint=[first[0]+active[1]*q[1],first[1]];
    if(view==='both'||view==='first'){arrow([0,0],[first[0],0],C.one,`a·qₓ = ${f(first[0])}`,3,'');arrow([first[0],0],first,C.two,`c·qₓ = ${f(first[1])}`,3,'');circle(first,4,C.one);text(first,'first column contribution',C.one,10,22);}
    if(view==='both'||view==='second'){arrow(first,joint,C.one,`b·qᵧ = ${f(active[1]*q[1])}`,3,'6 3');arrow(joint,out,C.two,`d·qᵧ = ${f(active[3]*q[1])}`,3,'6 3');if(view==='second')line([0,0],first,C.old,1.5,'4 4');}
   }
  }
  const total=product(),r=raw(0),gram=r?mm(transpose(r),r):null,rrt=r?mm(r,transpose(r)):null,identityError=total?Math.max(...total.map((v,i)=>Math.abs(v-I[i]))):Infinity;
  $('#readout').innerHTML=stat(`Stage ${index+1} of ${matrices.length}: matrix ${names[index]} · ${Math.round(fraction*100)}%<br>Input q = ${pair(q)}<br>Output = ${pair(out)}`)+stat(`${names[index]} at this moment ${matrices[index].columns==='both'?'': '(other column held at identity)'}<br>${matrixHTML(active)}<br>x′ = a qₓ + b qᵧ = ${f(active[0]*q[0])} + ${f(active[1]*q[1])}<br>y′ = c qₓ + d qᵧ = ${f(active[2]*q[0])} + ${f(active[3]*q[1])}`)+stat(`Combined map at this moment<br>${matrixHTML(a)}`)+(total?stat(`Final product ${names.slice(0,matrices.length).reverse().join(' ')}<br>${matrixHTML(total)}<br>Final point = ${pair(apply(total,p))}<br>${identityError<1e-7?'Identity: the chain returns every point to its starting position.':'Not identity: compare the entries with I.'}`):stat('Final product unavailable: a linked inverse is undefined.',true))+(r?stat(`Compare transpose products of A<br>Aᵀ A ${matrixHTML(gram)}<br>A Aᵀ ${matrixHTML(rrt)}<br>These are I when A has perpendicular unit columns. For a square matrix, both conditions are equivalent.`):'');
 }
 function fitPoints(){let a=I.slice(),out=[[0,0],point()];for(let i=0;i<matrices.length;i++){const next=effective(i);if(!next)break;a=mm(next,a);out.push(apply(a,point()),apply(a,[1,0]),apply(a,[0,1]));}return out;}
 return {build,sample,target,draw:drawScene,fitPoints,playAll,pauseAll,scrubAll,duration:()=>scope<0?matrices.length:1};
};
