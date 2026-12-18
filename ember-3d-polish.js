import * as THREE from './vendor/three.module.js';

const polishStyles = document.createElement('link');
polishStyles.rel = 'stylesheet';
polishStyles.href = './ember-3d-polish.css';
document.head.appendChild(polishStyles);

export function polishEmber({ game, scene, camera, renderer, world, scale }) {
  const $ = id => document.getElementById(id);
  const controls = document.createElement('div');
  controls.innerHTML = '<canvas id="minimap" class="hud" width="170" height="170" aria-label="战术小地图"></canvas><div id="combatBanner" class="hidden"><small>PERFECT PARRY</small><strong>破势</strong></div><div id="victoryPanel" class="hidden"><small>LAST ONE STANDING</small><h2>环场制霸</h2><p id="victoryStats"></p><button id="victoryRestart">再次部署 <kbd>R</kbd></button></div><div class="hud quality"><label>画质 <select id="qualitySelect"><option value="high">高</option><option value="low">流畅</option></select></label><button id="cameraButton">镜头：标准</button></div>';
  while (controls.firstChild) document.body.appendChild(controls.firstChild);
  const map = $('minimap'), context = map.getContext('2d');
  const temp = new THREE.Vector3();
  const materials = new Map();
  const mat = color => { if (!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,flatShading:true,roughness:.9})); return materials.get(color); };
  function mesh(geometry,color,parent,x=0,y=0,z=0){const item=new THREE.Mesh(geometry,typeof color==='object'?color:mat(color));item.position.set(x,y,z);item.castShadow=true;item.receiveShadow=true;parent.add(item);return item;}
  const arena = new THREE.Group();arena.name='POLISH_ARENA';scene.add(arena);
  mesh(new THREE.CylinderGeometry(8.8,9,.16,48),0x505749,arena,0,-.03,0);
  mesh(new THREE.RingGeometry(7.7,8.1,48),0x858264,arena,0,.07,0).rotation.x=-Math.PI/2;
  mesh(new THREE.RingGeometry(3.4,3.55,48),0x8e8663,arena,0,.08,0).rotation.x=-Math.PI/2;
  const tiles=new THREE.InstancedMesh(new THREE.BoxGeometry(1.4,.08,1.4),mat(0x666b55),64);tiles.receiveShadow=true;const matrix=new THREE.Matrix4();let tileCount=0;
  for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){if(x*x+z*z>28)continue;matrix.makeTranslation(x*1.48,.075,z*1.48);tiles.setMatrixAt(tileCount++,matrix);}tiles.count=tileCount;arena.add(tiles);
  for(let index=0;index<8;index++){const angle=index*Math.PI/4,x=Math.cos(angle)*8.7,z=Math.sin(angle)*8.7;mesh(new THREE.BoxGeometry(1.5,.55,1.1),0x73765b,arena,x,.2,z).rotation.y=-angle;mesh(new THREE.BoxGeometry(.9,.45,.8),0x8a8665,arena,x,.65,z).rotation.y=-angle;}
  const flames=[];
  for(const[x,z]of[[-7,-7],[7,-7],[-7,7],[7,7]]){const brazier=new THREE.Group();brazier.position.set(x,0,z);arena.add(brazier);mesh(new THREE.CylinderGeometry(.32,.5,.8,6),0x565b49,brazier,0,.4,0);mesh(new THREE.CylinderGeometry(.48,.3,.22,8),0x66593c,brazier,0,.85,0);const flame=mesh(new THREE.ConeGeometry(.2,.65,5),new THREE.MeshBasicMaterial({color:0xffbc5d}),brazier,0,1.25,0);flame.castShadow=false;const glow=new THREE.PointLight(0xffad53,4,8,2);glow.position.set(0,1.5,0);brazier.add(glow);flames.push({flame,glow,phase:x+z});}
  const playerRing=mesh(new THREE.RingGeometry(.68,.77,32),new THREE.MeshBasicMaterial({color:0xffd587,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}),scene,0,.08,0);playerRing.rotation.x=-Math.PI/2;playerRing.castShadow=false;
  const cape=mesh(new THREE.ConeGeometry(.58,1.35,4,1,true),0x365e58,scene);cape.rotation.x=-.25;
  const enemyRings=game.bots.map(bot=>{const ring=mesh(new THREE.RingGeometry(.64,.71,24),new THREE.MeshBasicMaterial({color:bot.archer?0xe6b376:0xc77962,transparent:true,opacity:.45,side:THREE.DoubleSide,depthWrite:false}),scene);ring.rotation.x=-Math.PI/2;ring.castShadow=false;return ring;});
  const particleGeometry=new THREE.TetrahedronGeometry(.065);
  const particleMaterial=new THREE.MeshBasicMaterial({color:0xffd082,transparent:true});
  const particleMesh=new THREE.InstancedMesh(particleGeometry,particleMaterial,100);particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);particleMesh.frustumCulled=false;scene.add(particleMesh);
  const particles=[];let hitStop=0,shake=0,wide=false,lastRun=game.runId,lastStats={kills:0,parries:0,skills:0,empoweredSkills:0},slashLife=0;
  const slash=mesh(new THREE.RingGeometry(.9,1.2,32,1,0,Math.PI*.9),new THREE.MeshBasicMaterial({color:0xffe5ab,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}),scene,0,.7,0);slash.rotation.x=-Math.PI/2;slash.castShadow=false;
  const emitParticles=(position,color=0xffd082,count=18)=>{particleMaterial.color.setHex(color);for(let index=0;index<count&&particles.length<100;index++){const angle=index/count*Math.PI*2;particles.push({x:position.x,y:1,z:position.z,vx:Math.cos(angle)*(2+Math.random()*3),vy:2+Math.random()*2,vz:Math.sin(angle)*(2+Math.random()*3),age:0,life:.4+Math.random()*.25});}};
  const combatAction=type=>{if(type==='attack'){slashLife=.18;slash.rotation.z=-Math.atan2(game.player.aimY,game.player.aimX)-Math.PI*.45;}if(type==='skill'){shake=.3;emitParticles(world(game.player),game.player.momentum?0xffbd67:0xf1cf86,35);}if(type==='dodge')shake=.08;};
  const originalRun=game.runId;
  $('qualitySelect').addEventListener('change',event=>{const high=event.target.value==='high';renderer.setPixelRatio(high?Math.min(devicePixelRatio,1.75):1);renderer.shadowMap.enabled=high;renderer.setSize(innerWidth,innerHeight);});
  let cameraScale=1;$('cameraButton').addEventListener('click',()=>{wide=!wide;cameraScale=wide?1.25:1;$('cameraButton').textContent=wide?'镜头：远景':'镜头：标准';});
  function update(deltaTime){
    if(game.runId!==lastRun){lastRun=game.runId;particles.length=0;hitStop=0;shake=0;lastStats={kills:0,parries:0,skills:0,empoweredSkills:0};$('victoryPanel').classList.add('hidden');}
    if(game.stats.parries>lastStats.parries){hitStop=.1;shake=.32;emitParticles(world(game.player),0xffdd8e,28);$('combatBanner').classList.remove('hidden');void $('combatBanner').offsetWidth;$('combatBanner').style.animation='none';void $('combatBanner').offsetWidth;$('combatBanner').style.animation='banner .8s ease-out forwards';}
    if(game.stats.kills>lastStats.kills){hitStop=.065;shake=.18;const bot=game.bots.find(item=>!item.alive);if(bot)emitParticles(world(bot),0xf5b874,22);}
    if(game.stats.empoweredSkills>lastStats.empoweredSkills){hitStop=.075;shake=.4;}
    lastStats={kills:game.stats.kills,parries:game.stats.parries,skills:game.stats.skills,empoweredSkills:game.stats.empoweredSkills};
    const player=world(game.player);playerRing.position.set(player.x,.08,player.z);playerRing.material.opacity=.55+Math.sin(game.time*3)*.15;
    cape.position.set(player.x-game.player.aimX*.3,1.12,player.z-game.player.aimY*.3);cape.rotation.y=Math.atan2(game.player.aimX,game.player.aimY);cape.rotation.z=Math.sin(game.time*5)*.045;
    game.bots.forEach((bot,index)=>{if(!enemyRings[index]){const ring=mesh(new THREE.RingGeometry(.64,.71,24),new THREE.MeshBasicMaterial({color:bot.archer?0xe6b376:0xc77962,transparent:true,opacity:.45,side:THREE.DoubleSide,depthWrite:false}),scene);ring.rotation.x=-Math.PI/2;ring.castShadow=false;enemyRings.push(ring);}const ring=enemyRings[index];ring.visible=bot.alive;if(bot.alive){const position=world(bot);ring.position.set(position.x,.065,position.z);ring.material.opacity=bot.windup>0?.85:.35;}});
    flames.forEach(({flame,glow,phase})=>{const wave=Math.sin(game.time*9+phase);flame.scale.y=1+wave*.16;flame.rotation.y+=deltaTime*2;glow.intensity=3.6+wave*.6;});
    slashLife=Math.max(0,slashLife-deltaTime);slash.material.opacity=slashLife>0?slashLife/.18*.75:0;if(slashLife>0){slash.position.set(player.x,.75,player.z);slash.scale.setScalar(1+(.18-slashLife)*2);}
    for(let index=particles.length-1;index>=0;index--){const particle=particles[index];particle.age+=deltaTime;particle.x+=particle.vx*deltaTime;particle.y+=particle.vy*deltaTime;particle.z+=particle.vz*deltaTime;particle.vy-=8*deltaTime;if(particle.age>=particle.life)particles.splice(index,1);}
    particleMesh.count=particles.length;particles.forEach((particle,index)=>{temp.set(particle.x,particle.y,particle.z);matrix.makeTranslation(temp.x,temp.y,temp.z);particleMesh.setMatrixAt(index,matrix);});particleMesh.instanceMatrix.needsUpdate=true;
    shake=Math.max(0,shake-deltaTime*1.6);if(shake>0&&!$('motionToggle').checked&&!window.EmberHome?.comfortMode){camera.position.x+=(Math.random()-.5)*shake*.2;camera.position.y+=(Math.random()-.5)*shake*.08;}
    if(wide){temp.copy(camera.position).sub(player);camera.position.copy(player).add(temp.multiplyScalar(1.006));}
    $('victoryPanel').classList.toggle('hidden',!game.roundWon);if(game.roundWon)$('victoryStats').textContent=`${game.stats.kills} 次淘汰 · ${game.stats.parries} 次招架 · ${game.stats.empoweredSkills} 次强化战技`;
    context.clearRect(0,0,170,170);context.save();context.translate(85,85);context.fillStyle='#1b2b21';context.beginPath();context.arc(0,0,80,0,Math.PI*2);context.fill();context.strokeStyle='#98b383';context.lineWidth=1.5;context.beginPath();context.arc(0,0,game.zone.radius/1080*145,0,Math.PI*2);context.stroke();
    for(const chest of game.chests){context.fillStyle=chest.opened?'#54614c':'#e7bd72';context.fillRect((chest.x-540)/1080*145-2,(chest.y-350)/1080*145-2,4,4);}
    for(const bot of game.bots){if(!bot.alive)continue;context.fillStyle=bot.archer?'#e7aa74':'#c76e5d';context.beginPath();context.arc((bot.x-540)/1080*145,(bot.y-350)/1080*145,2.5,0,Math.PI*2);context.fill();}
    context.fillStyle='#fff1b4';context.beginPath();context.arc((game.player.x-540)/1080*145,(game.player.y-350)/1080*145,3.5,0,Math.PI*2);context.fill();context.restore();
    return hitStop>0?(hitStop=Math.max(0,hitStop-deltaTime),true):false;
  }
  $('victoryRestart').addEventListener('click',()=>$('restartButton').click());
  renderer.domElement.addEventListener('pointerdown',event=>{if(event.button===0)combatAction('attack');},true);
  window.addEventListener('keydown',event=>{if(event.code==='KeyQ')combatAction('skill');if(event.code==='ShiftLeft'||event.code==='ShiftRight')combatAction('dodge');},true);
  return { update, combatAction };
}
