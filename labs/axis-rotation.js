/* Orthographic 3D teaching view. Camera projection never changes vector coordinates. */
window.createAxisRotation = function(env) {
 'use strict';
 const {$,state,stop,draw,arrow,line,text,circle,polygon,E,screen,checked,f,pair,stat,matrixHTML}=env;
 const axes=[[1,0,0],[0,1,0],[0,0,1]],names=['x','y','z'],fixedColor='#12805b';
 const colors=['#007caa','#bb347b','#c06b10','#7d50aa','#167c89','#af492e','#526fc4','#9b4278','#637c1d','#8e629e'];
 const planes={xy:{index:2,spans:[0,1]},xz:{index:1,spans:[0,2]},yz:{index:0,spans:[1,2]}};
 const length=v=>Math.hypot(...v),scale=(v,k)=>v.map(x=>x*k),subtract=(a,b)=>a.map((x,i)=>x-b[i]);
 let plane='xy',angle=90,azimuth=45,elevation=28,vectors=[],selected=0,nextId=1;
 const radians=d=>d*Math.PI/180;
 function rotate(v,degrees=angle*state.t) {
  const t=radians(degrees),c=Math.cos(t),s=Math.sin(t),[x,y,z]=v;
  return plane==='xy'?[c*x-s*y,s*x+c*y,z]:plane==='xz'?[c*x+s*z,y,-s*x+c*z]:[x,c*y-s*z,s*y+c*z];
 }
 function rotationMatrix(degrees=angle*state.t) {
  const cols=axes.map(v=>rotate(v,degrees));return [0,1,2].flatMap(i=>cols.map(v=>v[i]));
 }
 function project(v) {
  const a=radians(azimuth),e=radians(elevation),right=[-Math.cos(a),Math.sin(a),0],up=[-Math.sin(e)*Math.sin(a),-Math.sin(e)*Math.cos(a),Math.cos(e)];
  return [2.2*v.reduce((n,x,i)=>n+x*right[i],0),2.2*v.reduce((n,x,i)=>n+x*up[i],0)];
 }
 function resetProgress(){stop();state.t=0;$('#progress').value=0;$('#status').textContent='Predict which vectors will stay fixed, then press Go.';draw();}
 function message(s){$('#axis-message').textContent=s;}
 function cameraFields(){$('#axis-azimuth').value=f(azimuth);$('#axis-elevation').value=f(elevation);}
 function randomVectors(count) {
  return Array.from({length:count},()=>{const z=2*Math.random()-1,t=2*Math.PI*Math.random(),r=Math.sqrt(1-z*z);return {id:nextId++,v:[r*Math.cos(t),r*Math.sin(t),z]};});
 }
 function updateList() {
  const menu=$('#axis-probe');menu.replaceChildren();
  for(const [i,item] of vectors.entries()){const option=document.createElement('option');option.value=i;option.textContent=`v${item.id} = ${pair(item.v)}`;menu.append(option);}
  if(!vectors.length){const option=document.createElement('option');option.value='-1';option.textContent='No samples · add a vector';menu.append(option);}
  selected=Math.min(selected,Math.max(0,vectors.length-1));menu.value=vectors.length?selected:-1;
 }
 function build() {
  plane='xy';angle=90;azimuth=45;elevation=28;nextId=1;vectors=randomVectors(10);selected=0;
  $('#experiment').innerHTML=`<label>Rotating plane<select id="axis-plane"><option value="xy">XY plane · rotate about z</option><option value="xz">XZ plane · rotate about y</option><option value="yz">YZ plane · rotate about x</option></select></label>
   <label>Target angle θ (degrees)<input id="axis-angle" type="number" min="-720" max="720" step="any" value="90"></label>
   <div class="presets">${[30,45,90,180,360,-90].map(v=>`<button data-axis-angle="${v}">${v}°</button>`).join('')}</div>
   <p>Positive angles follow the right-hand rule about the positive axis. Rotation is about an axis through the origin. The selected plane turns within itself; it does not tilt or translate.</p>
   <section class="axis-samples"><h3>Try other directions</h3><label>Number of random unit vectors<input id="axis-count" type="number" min="1" max="30" step="1" value="10"></label>
   <div class="buttons"><button id="axis-random">Generate unit vectors</button><button id="axis-clear">Clear samples</button></div>
   <label>Inspect a sample<select id="axis-probe"></select></label><button id="axis-remove">Remove selected sample</button>
   <h3>Custom vector (x, y, z)</h3><div class="row">${['x','y','z'].map((n,i)=>`<label>${n}<input id="axis-v${i}" aria-label="Custom vector ${n}" type="number" min="-20" max="20" step="any" value="${[1,.5,.75][i]}"></label>`).join('')}</div>
   <div class="buttons"><button id="axis-unit">Make unit vector</button><button id="axis-add">Add this vector</button><button id="axis-normal">Add axis unit vector</button></div><p id="axis-message" role="status"></p></section>
   <details open><summary>3D view</summary><p>Changing the view moves the camera, not the vectors.</p><label>View azimuth <input id="axis-azimuth" type="range" min="-180" max="180" step="1" value="45"></label><label>View elevation <input id="axis-elevation" type="range" min="-89" max="89" step="1" value="28"></label><div class="buttons"><button id="axis-view">Reset 3D view</button><button id="axis-face">Face the plane</button></div></details>`;
  updateList();
  $('#axis-plane').onchange=e=>{plane=e.target.value;resetProgress();};
  $('#axis-angle').oninput=e=>{const n=e.target.valueAsNumber;if(!Number.isFinite(n))return;angle=Math.max(-720,Math.min(720,n));resetProgress();};
  $('#axis-angle').onblur=e=>e.target.value=f(angle);
  document.querySelectorAll('[data-axis-angle]').forEach(b=>b.onclick=()=>{angle=Number(b.dataset.axisAngle);$('#axis-angle').value=angle;resetProgress();});
  $('#axis-random').onclick=()=>{const n=$('#axis-count').valueAsNumber;if(!Number.isFinite(n))return;const count=Math.round(Math.max(1,Math.min(30,n)));$('#axis-count').value=count;vectors=randomVectors(count);selected=0;updateList();message('Generated '+count+' unit vectors. The x, y, z reference arrows remain visible.');draw();};
  $('#axis-clear').onclick=()=>{vectors=[];updateList();message('Samples cleared. The reference basis stays visible.');draw();};
  $('#axis-remove').onclick=()=>{vectors.splice(selected,1);updateList();draw();};
  $('#axis-probe').onchange=e=>{selected=Number(e.target.value);draw();};
  function inputVector(){const v=[0,1,2].map(i=>$('#axis-v'+i).valueAsNumber);if(v.some(n=>!Number.isFinite(n)||Math.abs(n)>20)){message('Enter three finite components between −20 and 20.');return null;}if(length(v)<1e-9){message('The zero vector has no direction. Enter a nonzero vector.');return null;}return v;}
  $('#axis-unit').onclick=()=>{const v=inputVector();if(!v)return;const n=length(v);v.forEach((x,i)=>$('#axis-v'+i).value=Number((x/n).toPrecision(12)));message('Unit vector ready. Press “Add this vector” to put it in the scene.');};
  function add(v){if(vectors.length>=30){message('Up to 30 samples can be shown. Remove a sample first.');return;}vectors.push({id:nextId++,v});selected=vectors.length-1;updateList();message('Vector added. Use Go or the progress slider to inspect it.');draw();}
  $('#axis-add').onclick=()=>{const v=inputVector();if(v)add(v);};
  $('#axis-normal').onclick=()=>add(axes[planes[plane].index].slice());
  for(const id of ['axis-azimuth','axis-elevation'])$('#'+id).oninput=()=>{azimuth=Number($('#axis-azimuth').value);elevation=Number($('#axis-elevation').value);draw();};
  $('#axis-view').onclick=()=>{azimuth=45;elevation=28;cameraFields();draw();};
  $('#axis-face').onclick=()=>{[azimuth,elevation]=plane==='xy'?[180,89]:plane==='xz'?[0,0]:[90,0];cameraFields();draw();};
 }
 function polyline(points,color,width=1,dash='',opacity=1) {
  E('polyline',{points:points.map(p=>screen(project(p)).join(',')).join(' '),stroke:color,'stroke-width':width,'stroke-dasharray':dash,fill:'none',opacity});
 }
 function arrow3(a,b,color,label='',width=2,dash=''){arrow(project(a),project(b),color,label,width,dash);}
 function planePoint(a,b){const p=[0,0,0],spans=planes[plane].spans;p[spans[0]]=a;p[spans[1]]=b;return p;}
 function planeGrid(degrees,color) {
  const p=(a,b)=>rotate(planePoint(a,b),degrees);
  for(let k=-3;k<=3;k++){polyline([p(k*.5,-1.5),p(k*.5,1.5)],color,.8);polyline([p(-1.5,k*.5),p(1.5,k*.5)],color,.8);}
 }
 function drawScene() {
  const {index:axisIndex,spans}=planes[plane],angleNow=angle*state.t,zero=[0,0,0],normal=axes[axisIndex],layers=$('#layers').value,old=layers!=='transformed',now=layers!=='original';
  const originalPlane=[[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,1.5]].map(([a,b])=>planePoint(a,b));
  if(old&&checked('shape'))polygon(originalPlane.map(project),'#8b9ba8','#8b9ba8',.045,'5 4');
  if(checked('world-grid'))planeGrid(0,'#d5dfe7');
  if(now&&checked('shape'))polygon(originalPlane.map(v=>project(rotate(v))),'#007caa','#007caa',.09);
  if(now&&checked('new-grid'))planeGrid(angleNow,'#9fc4d4');
  if(now&&checked('shape')){const marker=planePoint(1.3,.4),q=rotate(marker);circle(project(q),5,'#007caa');text(project(q),'plane marker','#007caa',8,-10);if(checked('components'))polyline(Array.from({length:49},(_,j)=>rotate(marker,angleNow*j/48)),'#007caa',1.5,'3 4');}
  // World axes stay fixed. The normal is not part of the rotating in-plane basis.
  axes.forEach((v,i)=>{arrow3(scale(v,-1.8),scale(v,1.85),i===axisIndex?fixedColor:'#a1b1bd',names[i]+(i===axisIndex?' · rotation axis':''),i===axisIndex?2.6:1.1,i===axisIndex?'':'4 4');});
  if(checked('basis-arrows'))axes.forEach((v,i)=>{
   if(i===axisIndex){arrow3(zero,v,fixedColor,names[i]+'̂ · unchanged',4);return;}
   if(old)arrow3(zero,v,'#8b9ba8',names[i]+'̂ original',1.5,'5 4');
   if(now)arrow3(zero,rotate(v),i===spans[0]?'#007caa':'#bb347b',names[i]+'̂ rotated',3);
  });
  // Trace a genuine circular orbit in 3D, never a straight interpolation of endpoints.
  if(now&&checked('components'))for(const i of spans){const start=scale(axes[i],i===spans[0]?.72:.9),steps=Math.max(16,Math.ceil(Math.abs(angleNow)/4)),pts=Array.from({length:steps+1},(_,j)=>rotate(start,angleNow*j/steps));polyline(pts,i===spans[0]?'#007caa':'#bb347b',2);}
  if(checked('basis-arrows')){const u=scale(normal,.2),v=scale(rotate(axes[spans[0]]),.2);polyline([u,u.map((n,i)=>n+v[i]),v],fixedColor,2);}
  const axisPoint=scale(normal,1.5);text(project(axisPoint),plane.toUpperCase()+' ⟂ '+names[axisIndex],fixedColor,12,23);
  vectors.forEach((item,i)=>{
   const v=item.v,out=rotate(v),radial=v.map((n,j)=>j===axisIndex?0:n),invariant=length(radial)<1e-8,color=invariant?fixedColor:colors[i%colors.length],focus=i===selected;
   if(old)arrow3(zero,v,'#a3adb7','',focus?1.8:1,'5 5');
   if(now){arrow3(zero,out,color,focus?'v'+item.id+(invariant?' · on axis':''): '',focus?3.5:1.6);circle(project(out),focus?4:2.4,color);}
   if(now&&checked('components')&&focus){
    const steps=Math.max(24,Math.ceil(Math.abs(angleNow)/4));polyline(Array.from({length:steps+1},(_,j)=>rotate(v,angleNow*j/steps)),color,2,'3 4');
    const parallel=scale(normal,v[axisIndex]);polyline([zero,parallel,out],fixedColor,1.5,'5 4');circle(project(parallel),3,fixedColor);text(project(parallel),'axis component stays fixed',fixedColor,10,20);
   }
   if(now&&checked('preview')&&state.t<.999&&focus){const q=project(rotate(v,angle));circle(q,6,color,{fill:'none',stroke:color,'stroke-width':1.5,'stroke-dasharray':'3 3'});text(q,'destination',color,12,18);}
  });
  circle(project(zero),4,'#243e50');text(project(zero),'O','#243e50',-16,18);
  const title=E('text',{x:18,y:78,style:'fill:#243e50;font-weight:650'},`${plane.toUpperCase()} plane · ${names[axisIndex]} axis · θ = ${f(angleNow)}°`);title.setAttribute('aria-label','Current rotation angle');
  const delta=v=>length(subtract(rotate(v),v)),probe=vectors[selected],isFull=Math.abs(Math.sin(radians(angleNow)/2))<1e-8;
  let html=stat(`${plane.toUpperCase()} plane rotates about ${names[axisIndex]}.<br>Normal ${names[axisIndex]}̂ = ${pair(normal)}<br>R ${names[axisIndex]}̂ = ${pair(rotate(normal))}<br>Axis vector displacement = ${f(delta(normal))}`)+stat(`θ = ${f(angleNow)}°<br>Rotation matrix R${names[axisIndex]}(θ)<br>${matrixHTML(rotationMatrix(),true)}`)+stat(`Reference vector endpoint changes<br>x̂: ${f(delta(axes[0]))} · ŷ: ${f(delta(axes[1]))} · ẑ: ${f(delta(axes[2]))}<br>All reference lengths remain 1.`);
  if(probe){const v=probe.v,q=rotate(v),parallel=scale(normal,v[axisIndex]),perpendicular=subtract(v,parallel);html+=stat(`Selected v${probe.id}<br>Before: ${pair(v)}<br>After: ${pair(q)}<br>Length: ${f(length(v))} → ${f(length(q))}<br>Endpoint displacement ‖Rv − v‖ = ${f(delta(v))}<br>Distance from rotation axis = ${f(length(perpendicular))}<br>${length(perpendicular)<1e-8?'Parallel to the axis: unchanged at every angle.':'Off the axis: its endpoint follows a circle.'}`);}
  if(isFull)html+=stat('At 0° or a complete turn, every vector returns to its original position. Scrub to an intermediate angle to identify the vectors that stay fixed throughout.');
  html+=`<div class="axis-table"><table><caption>Sample vectors · world coordinates</caption><thead><tr><th>Vector</th><th>Original</th><th>Rotated</th><th>‖Δv‖</th></tr></thead><tbody>${vectors.map(item=>{const q=rotate(item.v),onAxis=length(item.v.map((v,i)=>i===axisIndex?0:v))<1e-8;return `<tr${onAxis?' class="axis-fixed"':''}><th>v${item.id}${onAxis?' · axis':''}</th><td>${pair(item.v)}</td><td>${pair(q)}</td><td>${f(delta(item.v))}</td></tr>`;}).join('')}</tbody></table></div>`;
  $('#readout').innerHTML=html;
  $('#plot-note').textContent=`${plane.toUpperCase()} spins within its plane; ${names[axisIndex]} is perpendicular to it. Every vector parallel to ${names[axisIndex]} stays unchanged. The origin is fixed: no translation.`;
 }
 function fitPoints(){const points=[[0,0]];for(const a of axes)points.push(project(scale(a,2)),project(scale(a,-2)));for(const a of [-1.5,1.5])for(const b of [-1.5,1.5])for(let j=0;j<=36;j++)points.push(project(rotate(planePoint(a,b),angle*j/36)));for(const v of vectors)for(let j=0;j<=36;j++)points.push(project(rotate(v.v,angle*j/36)));return points;}
 function camera(){return {azimuth,elevation};}
 function orbit(start,dx,dy){azimuth=((start.azimuth+dx*.4+180)%360+360)%360-180;elevation=Math.max(-89,Math.min(89,start.elevation+dy*.3));cameraFields();draw();}
 return {build,draw:drawScene,fitPoints,camera,orbit};
};
