/* Planar serial revolute arm: joint angles are relative to the preceding link. */
window.createForwardKinematics = function(env) {
 'use strict';
 const {$,state,stop,draw,fitScene,grid,axes,arrow,line,text,circle,E,screen,checked,f,pair,stat,matrixHTML}=env;
 const orange='#bd6410',blue='#007caa',pink='#c03279',grey='#94a5b1';
 let links=[],start=[],velocityMode=false,totalTime=5,playbackRate=1,trajectory=null;
 const rad=d=>d*Math.PI/180,subscript=i=>String(i).replace(/\d/g,n=>'₀₁₂₃₄₅₆₇₈₉'[Number(n)]);
 function anglesAt(t){return links.map((m,i)=>velocityMode?m.angle+m.speed*totalTime*t:start[i]+(m.angle-start[i])*t);}
 function solve(angles=anglesAt(state.t)) {
  let position=[0,0],angle=0;const joints=[position.slice()],headings=[];
  links.forEach((m,i)=>{angle+=rad(angles[i]);headings.push(angle);position=[position[0]+m.length*Math.cos(angle),position[1]+m.length*Math.sin(angle)];joints.push(position);});
  return {joints,headings,angles:angles.slice(),ee:position,orientation:angle*180/Math.PI};
 }
 function sync(editing=null) {
  links.forEach((m,i)=>{for(const [type,value] of [['length',m.length],['angle',m.angle],['slider',m.angle],['speed',m.speed],['speed-slider',m.speed]]){const el=$(`#fk-${type}-${i}`);if(el&&el!==editing)el.value=value;}});
 }
 function changed(editing=null) {
  stop();trajectory=null;sync(editing);state.t=velocityMode?0:$('#fk-live').checked?1:0;$('#progress').value=state.t;
  $('#status').textContent=velocityMode?'Experiment updated. Press Go to run from t = 0 for '+f(totalTime)+' seconds.':state.t===1?'Live pose. Go replays the movement from your start pose to these joint angles.':'Target updated. Predict the end-effector position, then press Go.';draw();
 }
 function renderJoints() {
  $('#fk-joints').innerHTML=links.map((m,i)=>`<section class="fk-joint"><h3>Joint ${i+1} · Link ${i+1}</h3><label>Link length L${subscript(i+1)} (m)<input id="fk-length-${i}" data-fk-length="${i}" type="number" min="0.1" max="10" step="any" value="${m.length}"></label><label>${velocityMode?'Initial joint angle':'Target joint angle'} θ${subscript(i+1)} (degrees)<input id="fk-angle-${i}" data-fk-angle="${i}" type="number" min="-180" max="180" step="any" value="${m.angle}"></label><input id="fk-slider-${i}" aria-label="Joint ${i+1} angle" data-fk-slider="${i}" type="range" min="-180" max="180" step="0.5" value="${m.angle}">${velocityMode?`<label>Joint angular velocity ω${subscript(i+1)} (degrees/s)<input id="fk-speed-${i}" data-fk-speed="${i}" type="number" min="-180" max="180" step="any" value="${m.speed}"></label><input id="fk-speed-slider-${i}" aria-label="Joint ${i+1} angular velocity" data-fk-speed-slider="${i}" type="range" min="-180" max="180" step="0.5" value="${m.speed}">`:''}<p>Relative to ${i?'link '+i:'the fixed world x-axis'}.</p></section>`).join('');
  for(const [kind,min,max] of [['length',.1,10],['angle',-180,180],['slider',-180,180],...(velocityMode?[['speed',-180,180],['speed-slider',-180,180]]:[])])document.querySelectorAll(`[data-fk-${kind}]`).forEach(el=>{
   el.oninput=()=>{const n=el.valueAsNumber;if(!Number.isFinite(n))return;const index=Number(el.dataset['fk'+kind.split('-').map(k=>k[0].toUpperCase()+k.slice(1)).join('')]);links[index][kind==='length'?'length':kind.startsWith('speed')?'speed':'angle']=Math.max(min,Math.min(max,n));changed(el);};
   el.onblur=()=>sync();
  });
 }
 function build(mode='fk') {
  velocityMode=mode==='velocity';totalTime=5;playbackRate=1;trajectory=null;
  links=[{length:2,angle:30,speed:15},{length:1.75,angle:45,speed:-10},{length:1.25,angle:-30,speed:20}];start=[0,0,0];
  $('#experiment').innerHTML=`<label>Number of links<select id="fk-count">${Array.from({length:8},(_,i)=>`<option value="${i+1}" ${i===2?'selected':''}>${i+1} link${i?'s':''}</option>`).join('')}</select></label>${velocityMode?`<label>Total motion time T (seconds)<input id="vk-time" type="number" min="0.1" max="120" step="any" value="5"></label><label>Playback speed<select id="vk-rate"><option value="0.25">¼× · slow motion</option><option value="0.5">½× · slow motion</option><option value="1" selected>1× · real time</option><option value="2">2×</option></select></label><p>Each joint moves at its constant angular velocity: θᵢ(t) = θᵢ(0) + ωᵢ t. Positive is counterclockwise; negative is clockwise. Editing restarts the clock.</p>`:`<label><input id="fk-live" type="checkbox" checked> Move immediately while editing joint angles</label><p>Angles are relative to the preceding link. Go animates all joints from the start pose to their target angles.</p>`}<div class="presets"><button id="fk-start-current">Use current pose as start</button><button id="fk-start-straight">Start straight</button><button id="fk-bent">Bent example</button></div><div id="fk-joints"></div><label><input id="fk-fade" type="checkbox"> Fade the robot to emphasize frames</label><label><input id="fk-arcs" type="checkbox" checked> Show joint angle arcs</label>${velocityMode?'<label><input id="vk-trail" type="checkbox" checked> Show end-effector path</label>':''}`;
  // Set DOM properties too, so rebuilding this mode always restores the intended defaults.
  if(!velocityMode)$('#fk-live').checked=true;$('#fk-arcs').checked=true;$('#fk-fade').checked=false;
  renderJoints();
  $('#fk-count').onchange=e=>{stop();const n=Number(e.target.value);while(links.length<n){links.push({length:1.25,angle:0,speed:0});start.push(0);}links.length=n;start.length=n;renderJoints();changed();fitScene();};
  $('#fk-start-current').onclick=()=>{const current=solve();stop();start=current.angles.slice();links.forEach((m,i)=>m.angle=velocityMode?((start[i]+180)%360+360)%360-180:start[i]);trajectory=null;sync();state.t=0;$('#progress').value=0;$('#status').textContent=velocityMode?'Current pose saved as the new initial pose. Joint velocities now apply from t = 0.':'Current pose saved as start. Choose new joint angles, then press Go.';draw();};
  $('#fk-start-straight').onclick=()=>{stop();start=links.map(()=>0);if(velocityMode)links.forEach(m=>m.angle=0);trajectory=null;sync();state.t=0;$('#progress').value=0;$('#status').textContent=velocityMode?'Straight initial pose. Press Go to apply the joint velocities.':'Straight start pose. Go animates toward the target joint angles.';draw();};
  $('#fk-bent').onclick=()=>{links.forEach((m,i)=>m.angle=[35,-65,50,-40][i%4]);changed();};
  if(!velocityMode)$('#fk-live').oninput=()=>{if($('#fk-live').checked)changed();};
  if(velocityMode){$('#vk-trail').checked=true;$('#vk-trail').oninput=draw;$('#vk-time').oninput=e=>{const n=e.target.valueAsNumber;if(!Number.isFinite(n))return;totalTime=Math.max(.1,Math.min(120,n));changed();};$('#vk-time').onblur=()=>$('#vk-time').value=totalTime;$('#vk-rate').onchange=e=>{stop();playbackRate=Number(e.target.value);$('#status').textContent='Playback speed changed; physical time and joint velocities are unchanged.';draw();};}
  $('#fk-fade').oninput=draw;$('#fk-arcs').oninput=draw;
 }
 function frame(p,angle,index,length=34/env.getUnit()) {
  const x=[p[0]+length*Math.cos(angle),p[1]+length*Math.sin(angle)],y=[p[0]-length*Math.sin(angle),p[1]+length*Math.cos(angle)];
  arrow(p,x,blue,'x'+index,2);arrow(p,y,pink,'y'+index,2);
 }
 function angleArc(p,parent,angle,index) {
  angle=Math.atan2(Math.sin(angle),Math.cos(angle));
  const r=.33,steps=Math.max(10,Math.ceil(Math.abs(angle)*15)),points=Array.from({length:steps+1},(_,i)=>screen([p[0]+r*Math.cos(parent+angle*i/steps),p[1]+r*Math.sin(parent+angle*i/steps)]).map(f).join(','));
  if(Math.abs(angle)>.005){E('polyline',{points:points.join(' '),stroke:orange,'stroke-width':1.5,fill:'none'});const mid=parent+angle/2;text([p[0]+r*1.4*Math.cos(mid),p[1]+r*1.4*Math.sin(mid)],'θ'+subscript(index),orange,-5,-5);}
 }
 function robot(pose,ghost=false) {
  const {joints,headings}=pose;
  if(ghost){for(let i=0;i<links.length;i++)line(joints[i],joints[i+1],grey,3,'5 5');return;}
  const group=E('g',{opacity:$('#fk-fade').checked?.22:1});
  const origin=screen([0,0]);E('rect',{x:origin[0]-23,y:origin[1]-23,width:46,height:46,rx:6,fill:'url(#metal)',stroke:'#556b7b'},undefined,group);
  for(let i=0;i<links.length;i++){
   const width=Math.max(12,23-i*2);
   line(joints[i],joints[i+1],'#536875',width,'',group).setAttribute('stroke-linecap','round');
   line(joints[i],joints[i+1],'#e79139',width-7,'',group).setAttribute('stroke-linecap','round');
  }
  joints.slice(0,-1).forEach((p,i)=>{circle(p,Math.max(9,14-i),'url(#metal)',{stroke:'#3b5261','stroke-width':2},group);circle(p,Math.max(4,7-i*.5),'#283f4f',{},group);});
  const end=screen(pose.ee),degrees=-headings[headings.length-1]*180/Math.PI;
  E('path',{d:'M-8,-11 H9 V-5 M-8,11 H9 V5',transform:`translate(${end[0]} ${end[1]}) rotate(${degrees})`,stroke:'#405b6b','stroke-width':4,fill:'none'},undefined,group);
 }
 function axisLabel(p,label,isX,eeSide=1) {
  const q=screen(p),width=label.length*9+20,x=isX?q[0]-width/2:eeSide>=0?q[0]-width-10:q[0]+10,y=isX?q[1]+(eeSide>=0?24:-49):q[1]-12;
  E('rect',{x,y,width,height:25,rx:5,fill:'#fff',stroke:orange,'stroke-width':1.3});
  E('text',{x:x+8,y:y+17,style:`fill:${orange};font-weight:650;font-size:14px`},label);
 }
 function worldAxes() {
  const [w,h]=env.getSize(),o=screen([0,0]),u=env.getUnit(),xmin=-o[0]/u,xmax=(w-o[0])/u,ymin=-(h-o[1])/u,ymax=o[1]/u;
  const raw=60/u,power=10**Math.floor(Math.log10(raw)),step=[1,2,5,10].find(n=>n*power>=raw)*power;
  for(let k=Math.ceil(xmin/step);k<xmax/step;k++){const x=k*step;if(checked('world-grid'))line([x,ymin],[x,ymax],'#dae5ed',.8);if(k)text([x,0],f(x),'#78909f',-5,20);}
  for(let k=Math.ceil(ymin/step);k<ymax/step;k++){const y=k*step;if(checked('world-grid'))line([xmin,y],[xmax,y],'#dae5ed',.8);if(k)text([0,y],f(y),'#78909f',-25,5);}
  arrow([xmin,0],[xmax-10/u,0],'#8097a7','',1.2);arrow([0,ymin],[0,ymax-10/u],'#8097a7','',1.2);
  text([xmax-10/u,0],'x (m)','#738c9d',-45,-12);text([0,ymax-10/u],'y (m)','#738c9d',10,10);text([0,0],'O','#536e80',-20,20);
 }
 function drawScene() {
  const current=solve(),initial=solve(velocityMode?anglesAt(0):start),target=solve(anglesAt(1)),{joints,headings,ee}=current,layers=$('#layers').value,visible=layers!=='original';
  worldAxes();
  if(layers!=='transformed')robot(initial,true);
  if(velocityMode&&visible)drawVelocityPath(current,initial);
  if(visible){
   if(checked('preview')&&state.t<.999){robot(target,true);circle(target.ee,6,orange,{fill:'none',stroke:orange,'stroke-width':1.5,'stroke-dasharray':'4 3'});text(target.ee,'target EE',orange,12,20);}
   robot(current);
   if(checked('basis-arrows')){
    joints.slice(0,-1).forEach((p,i)=>frame(p,headings[i],subscript(i+1)));
    frame(ee,headings[headings.length-1],'E',28/env.getUnit());
   }
   if($('#fk-arcs').checked)joints.slice(0,-1).forEach((p,i)=>angleArc(p,i?headings[i-1]:0,rad(current.angles[i]),i+1));
   if(checked('components')){
    line(ee,[ee[0],0],orange,1.7,'5 4');line(ee,[0,ee[1]],orange,1.7,'5 4');
    circle([ee[0],0],4,orange);circle([0,ee[1]],4,orange);
    axisLabel([ee[0],0],'x_EE = '+f(ee[0])+' m',true,ee[1]);axisLabel([0,ee[1]],'y_EE = '+f(ee[1])+' m',false,ee[0]);
   }
   circle(ee,5,orange);text(ee,'EE '+pair(ee)+' m',orange,12,-18);
  }
  E('rect',{x:16,y:66,width:Math.min(velocityMode?350:390,env.getSize()[0]-32),height:velocityMode?112:62,rx:8,fill:'#fffffff2',stroke:'#dce5eb'});
  E('text',{x:28,y:91,style:`fill:${orange};font-size:18px;font-weight:700`},`EE: x = ${f(ee[0])} m   y = ${f(ee[1])} m`);
  E('text',{x:28,y:113,style:'fill:#526a7b;font-size:14px'},`Orientation φ = ${f(current.orientation)}°`);
  if(velocityMode){const delta=current.ee.map((v,i)=>v-initial.ee[i]);E('text',{x:28,y:138,style:'fill:#007caa;font-size:17px;font-weight:700'},`Δx = ${f(delta[0])} m   Δy = ${f(delta[1])} m`);E('text',{x:28,y:162,style:'fill:#526a7b;font-size:14px'},`t = ${f(state.t*totalTime)} / ${f(totalTime)} s · ${f(playbackRate)}× playback`);}
  const theta=headings[headings.length-1],T=[Math.cos(theta),-Math.sin(theta),ee[0],Math.sin(theta),Math.cos(theta),ee[1],0,0,1];
  $('#readout').innerHTML=stat(`End-effector position<br><strong>x = ${f(ee[0])} m · y = ${f(ee[1])} m</strong><br>Orientation φ = ${f(current.orientation)}°`)+stat(`Current joint angles q = ${pair(current.angles)}°<br>Total reach = ${f(links.reduce((s,m)=>s+m.length,0))} m`)+stat(`End-effector pose T₀E<br>${matrixHTML(T,true)}`)+`<div class="fk-table"><table><caption>Joint and end-effector positions</caption><thead><tr><th>Point</th><th>x (m)</th><th>y (m)</th><th>Frame angle</th></tr></thead><tbody>${joints.map((p,i)=>`<tr><th>${i===links.length?'EE':'Joint '+(i+1)}</th><td>${f(p[0])}</td><td>${f(p[1])}</td><td>${f((i===links.length?headings[i-1]:headings[i])*180/Math.PI)}°</td></tr>`).join('')}</tbody></table></div>`;
  if(velocityMode)velocityReadout(current,initial,target);
  $('#plot-note').textContent=velocityMode?'Constant joint velocities produce a generally changing end-effector velocity. Δx and Δy measure displacement from t = 0; the dotted curve is the actual path.':'Fixed base at O. Each θ is relative to the preceding link. Small blue/pink arrows are local x/y frames; dashed orange lines locate the EE on the world axes.';
 }
 function instantaneous(pose) {
  let omega=0,v=[0,0];links.forEach((m,i)=>{omega+=rad(m.speed);v[0]-=m.length*Math.sin(pose.headings[i])*omega;v[1]+=m.length*Math.cos(pose.headings[i])*omega;});return {v,omega:links.reduce((n,m)=>n+m.speed,0)};
 }
 function drawVelocityPath(current,initial) {
  if($('#vk-trail').checked){
   if(!trajectory){let rate=0,maxRate=0;links.forEach(m=>{rate+=m.speed;maxRate=Math.max(maxRate,Math.abs(rate));});const steps=Math.min(1440,Math.max(60,Math.ceil(maxRate*totalTime/3)));trajectory=Array.from({length:steps+1},(_,i)=>solve(anglesAt(i/steps)).ee);}
   const points=trajectory.slice(0,Math.floor(state.t*(trajectory.length-1))+1).concat([current.ee]);
   E('polyline',{points:points.map(p=>screen(p).map(f).join(',')).join(' '),stroke:'#8661aa','stroke-width':2,'stroke-dasharray':'3 4',fill:'none'});
  }
  circle(initial.ee,5,grey);text(initial.ee,'EE start',grey,12,20);
  if(checked('components')){const corner=[current.ee[0],initial.ee[1]],delta=current.ee.map((v,i)=>v-initial.ee[i]);arrow(initial.ee,corner,blue,'',2,'5 3');arrow(corner,current.ee,pink,'',2,'5 3');text([(initial.ee[0]+corner[0])/2,corner[1]],'Δx = '+f(delta[0])+' m',blue,4,20);text([corner[0],(corner[1]+current.ee[1])/2],'Δy = '+f(delta[1])+' m',pink,9,-6);}
 }
 function velocityReadout(current,initial,target) {
  const elapsed=totalTime*state.t,delta=current.ee.map((v,i)=>v-initial.ee[i]),finalDelta=target.ee.map((v,i)=>v-initial.ee[i]),speed=instantaneous(current);
  $('#readout').innerHTML=stat(`Physical time <strong>${f(elapsed)} / ${f(totalTime)} s</strong><br>Playback speed = ${f(playbackRate)}×`)+stat(`EE at t = 0: ${pair(initial.ee)} m<br>EE now: ${pair(current.ee)} m<br><strong>Δx = ${f(delta[0])} m<br>Δy = ${f(delta[1])} m</strong><br>Straight-line displacement = ${f(Math.hypot(...delta))} m`)+stat(`Instantaneous end-effector velocity<br>vₓ = ${f(speed.v[0])} m/s<br>vᵧ = ${f(speed.v[1])} m/s<br>Speed = ${f(Math.hypot(...speed.v))} m/s<br>Orientation rate = ${f(speed.omega)}°/s`)+stat(`At T = ${f(totalTime)} s<br>EE = ${pair(target.ee)} m<br>Total Δx = ${f(finalDelta[0])} m<br>Total Δy = ${f(finalDelta[1])} m`)+`<div class="fk-table"><table><caption>Joint motion · relative angles</caption><thead><tr><th>Joint</th><th>θ(0) °</th><th>ω °/s</th><th>θ(t) °</th><th>Δθ °</th></tr></thead><tbody>${links.map((m,i)=>`<tr><th>${i+1}</th><td>${f(m.angle)}</td><td>${f(m.speed)}</td><td>${f(current.angles[i])}</td><td>${f(m.speed*elapsed)}</td></tr>`).join('')}</tbody></table></div>`;
 }
 function fitPoints(){const reach=links.reduce((s,m)=>s+m.length,0)+1;return [[-reach,-reach],[reach,reach]];}
 return {build,draw:drawScene,fitPoints,duration:()=>totalTime/playbackRate};
};
