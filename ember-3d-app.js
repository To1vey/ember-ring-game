import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { clone as cloneSkeleton } from './vendor/SkeletonUtils.js';
import { polishEmber } from './ember-3d-polish.js';
import { createExpansionUI } from './ember-expansion-ui.js';
import { createEmberHome } from './ember-home.js';

const game = new window.EmberExpansion.ExpandedGame();
const $ = id => document.getElementById(id);
const ids = ['aliveCount','timer','zoneStatus','weaponIcon','weaponName','weaponDescription','crossbowSlot','potionSlot','skillStatus','skillFill','skillDescription','momentumText','parryStatus','skillButton','parryStats','reflectionStats','skillStats','chestStats','blockedStats','toast','bufferPrompt','interactPrompt','helpOverlay','helpButton','closeHelp','startPlaying','restartButton','soundToggle','motionToggle','parryInput','skillInput','radiusInput','momentumInput','parryOutput','skillOutput','radiusOutput','momentumOutput','defaultsButton'];
const ui = Object.fromEntries(ids.map(id => [id,$(id)]));
const controlsHint=document.querySelector('.controls');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1d302b);
scene.fog = new THREE.FogExp2(0x253a31,0.013);
const camera = new THREE.PerspectiveCamera(44,innerWidth/innerHeight,.1,400);
const renderer = new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
$('viewport').appendChild(renderer.domElement);
const hemi = new THREE.HemisphereLight(0xdbe5c4,0x1d2923,2.1);scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffdb9b,3.5);sun.position.set(-35,65,30);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-70;sun.shadow.camera.right=70;sun.shadow.camera.top=70;sun.shadow.camera.bottom=-70;sun.shadow.normalBias=.04;scene.add(sun);
const rim = new THREE.DirectionalLight(0x7cbeb0,1.2);rim.position.set(40,25,-35);scene.add(rim);
const materials = {};
function material(color,options={}) { const key=`${color}-${JSON.stringify(options)}`;return materials[key] ||= new THREE.MeshStandardMaterial({color,roughness:.88,flatShading:true,...options}); }
function mesh(geometry,color,parent,position=[0,0,0],options={}) { const item=new THREE.Mesh(geometry,typeof color==='object'?color:material(color,options));item.position.set(...position);item.castShadow=true;item.receiveShadow=true;parent.add(item);return item; }
const scale=.065;
const world = point => new THREE.Vector3((point.x-540)*scale,0,(point.y-350)*scale);
const terrain = new THREE.Group();scene.add(terrain);
const ground = mesh(new THREE.CylinderGeometry(45,48,1.5,64),0x405641,terrain,[0,-.9,0]);ground.receiveShadow=true;
mesh(new THREE.CylinderGeometry(49,52,1,64),0x26372d,terrain,[0,-1.9,0]);
const under = mesh(new THREE.CircleGeometry(180,64),0x1b2c25,scene,[0,-2.45,0]);under.rotation.x=-Math.PI/2;
const grid = new THREE.GridHelper(72,36,0x617157,0x52654c);grid.position.y=-.12;grid.material.opacity=.1;grid.material.transparent=true;terrain.add(grid);
let seed=431;function random(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646;}
function rock(x,z,size=1){const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=random()*Math.PI;terrain.add(group);const body=mesh(new THREE.DodecahedronGeometry(size,0),0x69745b,group,[0,size*.45,0]);body.scale.set(1.2,.75,1);mesh(new THREE.DodecahedronGeometry(size*.65,0),0x7c8264,group,[size*.55,size*.65,-size*.15]);}
function tree(x,z,size=1){const group=new THREE.Group();group.position.set(x,0,z);terrain.add(group);mesh(new THREE.CylinderGeometry(.17*size,.28*size,2.5*size,6),0x4a4934,group,[0,1.15*size,0]);mesh(new THREE.ConeGeometry(1.5*size,3.6*size,7),0x3d5d43,group,[0,3.2*size,0]);mesh(new THREE.ConeGeometry(1.1*size,2.8*size,7),0x4f6a47,group,[0,4.4*size,0]);}
for(let index=0;index<90;index++){const angle=random()*Math.PI*2,radius=20+random()*23;const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;if(index%3===0)tree(x,z,.7+random()*.6);else rock(x,z,.4+random()*.65);}
for(let index=0;index<180;index++){const angle=random()*Math.PI*2,radius=Math.sqrt(random())*31;const tuft=mesh(new THREE.ConeGeometry(.09+random()*.06,.25+random()*.4,3),random()>.5?0x7a8958:0x5f784d,terrain,[Math.cos(angle)*radius,.05,Math.sin(angle)*radius]);tuft.rotation.z=(random()-.5)*.5;}
for(const[x,z]of[[-12,-9],[14,-6],[-13,12],[11,13]]){rock(x,z,1.3);const ruin=new THREE.Group();ruin.position.set(x+1,0,z+1);terrain.add(ruin);mesh(new THREE.CylinderGeometry(.6,.72,3.7,6),0x82816b,ruin,[0,1.7,0]);mesh(new THREE.BoxGeometry(1.5,.45,1.5),0x999079,ruin,[0,3.5,0]);}

function createCharacter(player=false,archer=false){
  const group=new THREE.Group(),body=new THREE.Group();group.add(body);
  const procedural=new THREE.Group();body.add(procedural);
  const armor=player?0xb3b99b:archer?0x825b48:0x864d44,cloth=player?0x425d52:0x393f35;
  mesh(new THREE.CylinderGeometry(.48,.6,.95,6),armor,procedural,[0,1.2,0]);
  mesh(new THREE.CylinderGeometry(.53,.53,.16,6),0x4d4533,procedural,[0,.91,0]);
  mesh(new THREE.DodecahedronGeometry(.4,0),0xb99c76,procedural,[0,1.95,0]);
  mesh(new THREE.CylinderGeometry(.44,.49,.4,6),player?0x62766c:0x46423a,procedural,[0,2.1,0]);
  mesh(new THREE.BoxGeometry(.62,.09,.13),player?0xe4c378:0xe19665,procedural,[0,2.02,.35]);
  const leftLeg=mesh(new THREE.CylinderGeometry(.17,.21,.65,5),cloth,procedural,[-.26,.43,0]);
  const rightLeg=mesh(new THREE.CylinderGeometry(.17,.21,.65,5),cloth,procedural,[.26,.43,0]);
  mesh(new THREE.BoxGeometry(.36,.19,.54),0x33392f,leftLeg,[0,-.29,.1]);mesh(new THREE.BoxGeometry(.36,.19,.54),0x33392f,rightLeg,[0,-.29,.1]);
  mesh(new THREE.SphereGeometry(.26,6,4),armor,procedural,[-.59,1.52,0]);mesh(new THREE.SphereGeometry(.26,6,4),armor,procedural,[.59,1.52,0]);
  const weapon=new THREE.Group();weapon.position.set(.68,1.27,.18);body.add(weapon);
  const sword=new THREE.Group();weapon.add(sword);
  const blade=mesh(new THREE.BoxGeometry(.12,1.05,.07),0xd2d9c2,sword,[0,.32,.35]);blade.rotation.x=Math.PI/2;
  mesh(new THREE.BoxGeometry(.42,.09,.1),0x9a8353,sword,[0,0,.14]);mesh(new THREE.CylinderGeometry(.06,.06,.4,6),0x544731,sword,[0,-.15,0]);
  const crossbow=new THREE.Group();weapon.add(crossbow);mesh(new THREE.BoxGeometry(.12,.12,.95),0x72553b,crossbow,[0,0,.35]);const bow=mesh(new THREE.TorusGeometry(.44,.04,4,8,Math.PI),0xb99b62,crossbow,[0,0,.76]);bow.rotation.z=Math.PI/2;crossbow.visible=false;
  const ring=mesh(new THREE.RingGeometry(.85,1,32),new THREE.MeshBasicMaterial({color:player?0xe7bd72:0xefb665,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}),group,[0,.035,0]);ring.rotation.x=-Math.PI/2;ring.castShadow=false;
  const shield=mesh(new THREE.SphereGeometry(1.05,16,8),new THREE.MeshBasicMaterial({color:0xffd783,transparent:true,opacity:0,wireframe:true}),group,[0,1.15,0]);shield.castShadow=false;
  const alert=makeText('!', '#ffd080',100,100);alert.position.set(0,3.2,0);alert.scale.set(.65,.65,1);alert.visible=false;group.add(alert);
  const hp=makeText('', '#e9eccf',200,32);hp.position.set(0,2.75,0);hp.scale.set(1.6,.26,1);group.add(hp);
  const momentum=new THREE.Group();group.add(momentum);for(let index=0;index<2;index++){const pip=mesh(new THREE.OctahedronGeometry(.15),new THREE.MeshBasicMaterial({color:0xffd17d}),momentum,[0,0,0]);pip.userData.index=index;pip.visible=false;}
  return{group,body,procedural,leftLeg,rightLeg,weapon,sword,blade,crossbow,ring,shield,alert,hp,momentum,isPlayer:player};
}
function makeText(text,color='#ffffff',width=256,height=64){const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));sprite.userData={canvas,context,texture};setText(sprite,text,color);return sprite;}
function setText(sprite,text,color='#ffffff'){if(sprite.userData.text===`${text}${color}`)return;const{canvas,context,texture}=sprite.userData;context.clearRect(0,0,canvas.width,canvas.height);context.font=`bold ${Math.floor(canvas.height*.72)}px Segoe UI,Microsoft YaHei`;context.textAlign='center';context.textBaseline='middle';context.fillStyle='rgba(8,18,12,.75)';context.fillText(text,canvas.width/2+2,canvas.height/2+2);context.fillStyle=color;context.fillText(text,canvas.width/2,canvas.height/2);texture.needsUpdate=true;sprite.userData.text=`${text}${color}`;}
const playerModel=createCharacter(true);scene.add(playerModel.group);
const botModels=[];
const CHARACTER_ASSET_URLS={knight:'assets/models/Knight.glb',warrior:'assets/models/Skeleton_Warrior.glb',rogue:'assets/models/Skeleton_Rogue.glb',mage:'assets/models/Skeleton_Mage.glb'};
const characterAssets={},pendingCharacterModels=[];
function setLoopAnim(model,name,timeScale=1){
  if(!model.clipActions)return;
  const next=model.clipActions[name]||model.clipActions.Idle;if(!next)return;
  if(model.loopName===name){next.setEffectiveTimeScale(timeScale);return;}
  const previous=model.curLoop&&model.curLoop!==next?model.curLoop:model.fadingOut;
  next.reset();next.setLoop(THREE.LoopRepeat,Infinity);next.clampWhenFinished=false;next.setEffectiveTimeScale(timeScale);next.setEffectiveWeight(1);next.play();
  if(previous&&previous!==next&&!model.oneShot)previous.fadeOut(.2);
  next.fadeIn(.15);
  model.fadingOut=null;
  model.curLoop=next;model.loopName=name;
}
function playOneShotAnim(model,name,timeScale=1,duration=0){
  if(!model.clipActions)return;
  const action=model.clipActions[name]||model.clipActions.Idle;if(!action)return;
  if(model.oneShot&&model.oneShot!==action)model.oneShot.stop();
  if(model.curLoop)model.curLoop.fadeOut(.08);
  model.loopName=null;model.fadingOut=null;
  action.reset();action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.setEffectiveTimeScale(timeScale);action.setEffectiveWeight(1);action.fadeIn(.06).play();
  model.oneShot=action;model.oneShotLeft=duration||action.getClip().duration/timeScale;
}
function releaseOneShot(model){
  if(!model.oneShot)return;
  const finished=model.oneShot;
  model.oneShot=null;model.oneShotLeft=0;
  if(model.curLoop){model.curLoop.stop();model.curLoop=null;model.loopName=null;}
  model.fadingOut=model.dead?null:finished;
}
function attachCharacterAsset(model,asset){
  if(!asset||model.assetRoot)return;
  const root=cloneSkeleton(asset.scene);
  root.traverse(object=>{if(object.isMesh||object.isSkinnedMesh){object.castShadow=true;object.receiveShadow=true;object.frustumCulled=false;if(object.material)object.material=object.material.clone();}});
  model.body.add(root);
  model.procedural.visible=false;
  model.assetRoot=root;
  model.gltfWeaponNodes={};
  const gltfWeaponPattern=/^(1H_Sword|2H_Sword|1H_Sword_Offhand|Badge_Shield|Rectangle_Shield|Round_Shield|Spike_Shield)$/;
  root.traverse(object=>{if(object.name&&gltfWeaponPattern.test(object.name))model.gltfWeaponNodes[object.name]=object;});
  for(const[name,node]of Object.entries(model.gltfWeaponNodes))node.visible=name==='1H_Sword'||name==='Round_Shield';
  model.mixer=new THREE.AnimationMixer(root);
  model.clipActions={};
  for(const clip of asset.animations)model.clipActions[clip.name]=model.mixer.clipAction(clip);
  const slot=root.getObjectByName('handslot.r')||root.getObjectByName('hand.r');
  if(slot){model.body.remove(model.weapon);slot.add(model.weapon);model.weapon.position.set(0,0,0);model.weapon.rotation.set(0,0,0);model.weapon.scale.setScalar(.92);}
  model.curLoop=null;model.loopName=null;model.oneShot=null;model.oneShotLeft=0;model.dead=false;
  setLoopAnim(model,model.isPlayer?'Idle':'Idle_Combat',1);
}
function requestCharacterAsset(model,key){
  model.assetKey=key;
  if(characterAssets[key])attachCharacterAsset(model,characterAssets[key]);
  else pendingCharacterModels.push(model);
}
for(const[key,url]of Object.entries(CHARACTER_ASSET_URLS)){
  new GLTFLoader().load(url,asset=>{characterAssets[key]=asset;for(const model of pendingCharacterModels)if(model.assetKey===key)attachCharacterAsset(model,asset);},undefined,()=>{});
}
requestCharacterAsset(playerModel,'knight');
let attackVariant=0;
function playPlayerAnim(type){
  if(!playerModel.clipActions)return;
  if(type==='attack'){
    if(game.player.weapon==='crossbow')playOneShotAnim(playerModel,'1H_Ranged_Shoot',1.9,.30);
    else{const clips=['1H_Melee_Attack_Slice_Horizontal','1H_Melee_Attack_Chop','1H_Melee_Attack_Slice_Diagonal'];playOneShotAnim(playerModel,clips[attackVariant++%clips.length],2.1,.28);}
  }else if(type==='dodge')playOneShotAnim(playerModel,'Dodge_Forward',1.8,.32);
  else if(type==='skill')playOneShotAnim(playerModel,'2H_Melee_Attack_Spin',1.6,.5);
  else if(type==='interact')playOneShotAnim(playerModel,'Interact',1.6,.35);
}
function syncBotModels(){while(botModels.length<game.bots.length){const index=botModels.length,bot=game.bots[index],model=createCharacter(false,bot.archer);if(bot.elite){model.group.scale.setScalar(1.18);model.alert.scale.set(.85,.85,1);const crown=mesh(new THREE.ConeGeometry(.32,.35,5),0xd7a45e,model.body,[0,2.55,0]);crown.rotation.y=Math.PI;}scene.add(model.group);botModels.push(model);requestCharacterAsset(model,bot.elite?'warrior':bot.archer?'mage':index%4===2?'warrior':'rogue');}}syncBotModels();
function chestModel(chest){const group=new THREE.Group();const base=mesh(new THREE.BoxGeometry(1.15,.6,.8),0x745334,group,[0,.4,0]);mesh(new THREE.BoxGeometry(1.19,.09,.84),0xb69853,group,[0,.42,0]);const lid=new THREE.Group();lid.position.set(0,.72,-.35);group.add(lid);mesh(new THREE.BoxGeometry(1.17,.34,.8),0x967146,lid,[0,0,.35]);mesh(new THREE.BoxGeometry(.17,.35,.1),0xe7bd72,group,[0,.57,.43]);const glow=new THREE.PointLight(0xffc667,1.3,4);glow.position.set(0,1.2,0);group.add(glow);const pos=world(chest);group.position.copy(pos);scene.add(group);return{group,lid,glow};}
const chestModels=game.chests.map(chestModel);
const expansionUI=createExpansionUI({game,scene,world,THREE,toast,tone});
const zoneMaterial=new THREE.MeshBasicMaterial({color:0xc7e7a7,transparent:true,opacity:.65,depthWrite:false});
const zoneRing=mesh(new THREE.TorusGeometry(1,.035,6,128),zoneMaterial,scene,[0,.1,0]);zoneRing.rotation.x=Math.PI/2;zoneRing.castShadow=false;
const zoneWall=mesh(new THREE.CylinderGeometry(1,1,5,128,1,true),new THREE.MeshBasicMaterial({color:0x9acbb6,transparent:true,opacity:.055,side:THREE.DoubleSide,depthWrite:false}),scene,[0,2.5,0]);zoneWall.castShadow=false;
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),aimPoint=new THREE.Vector3();
const comfort={sensitivity:.55,moveSpeed:155,cameraSmoothing:.08};
let smoothedAim=Math.atan2(game.player.aimY,game.player.aimX);
try{const saved=JSON.parse(localStorage.getItem('ember-comfort')||'{}');if(Number.isFinite(saved.sensitivity))comfort.sensitivity=Math.max(.15,Math.min(1,saved.sensitivity));if(Number.isFinite(saved.moveSpeed))comfort.moveSpeed=Math.max(90,Math.min(220,saved.moveSpeed));game.config.playerSpeed=comfort.moveSpeed;}catch(_){}
const aimMarker=mesh(new THREE.RingGeometry(.28,.36,24),new THREE.MeshBasicMaterial({color:0xe7cf93,transparent:true,opacity:.75,side:THREE.DoubleSide}),scene,[0,.04,0]);aimMarker.rotation.x=-Math.PI/2;aimMarker.castShadow=false;
const polish=polishEmber({game,scene,camera,renderer,world,scale});
const effects=[],projectileModels=new Map();
function spawnBurst(position,color=0xf6c773,count=18){if(ui.motionToggle.checked)return;for(let index=0;index<count;index++){const particle=mesh(new THREE.TetrahedronGeometry(.045+Math.random()*.04),new THREE.MeshBasicMaterial({color}),scene,[position.x,1,position.z]);const angle=index/count*Math.PI*2;effects.push({kind:'particle',mesh:particle,age:0,life:.45+Math.random()*.3,vx:Math.cos(angle)*(2+Math.random()*3),vy:2+Math.random()*3,vz:Math.sin(angle)*(2+Math.random()*3)});}}
function floatingText(position,text,color='#ffe1a0'){const sprite=makeText(text,color);sprite.position.set(position.x,2.7,position.z);sprite.scale.set(1.6,.4,1);scene.add(sprite);effects.push({kind:'text',mesh:sprite,age:0,life:.8});}
let audioContext;
function tone(frequency,duration=.07,type='sine',volume=.025,delay=0){if(!ui.soundToggle.checked)return;try{audioContext||=new(window.AudioContext||window.webkitAudioContext)();if(audioContext.state==='suspended')audioContext.resume();const oscillator=audioContext.createOscillator(),gain=audioContext.createGain(),start=audioContext.currentTime+delay;oscillator.type=type;oscillator.frequency.value=frequency;gain.gain.setValueAtTime(volume,start);gain.gain.exponentialRampToValueAtTime(.001,start+duration);oscillator.connect(gain).connect(audioContext.destination);oscillator.start(start);oscillator.stop(start+duration);}catch(_) {}}
let toastTimeout;function toast(message){clearTimeout(toastTimeout);ui.toast.textContent=message;ui.toast.classList.add('visible');toastTimeout=setTimeout(()=>ui.toast.classList.remove('visible'),1500);}
function processEvents(){for(const event of game.consumeEvents()){const bot=event.botId?game.bots.find(item=>item.id===event.botId):null;
if(event.type==='parrySuccess'){tone(740,.1,'square',.04);tone(1100,.15,'triangle',.04,.05);toast(`完美招架 · 破势 ${event.momentum} / ${game.config.maxMomentum}`);spawnBurst(world(game.player),0xffdc8c,24);if(bot)floatingText(world(bot),'PARRY');}
else if(event.type==='reflect'){const target=game.bots.find(item=>item.id===event.targetId);toast('完美招架 · 弩箭弹反！');if(target)floatingText(world(target),'REFLECT','#9de7ef');tone(1280,.14,'triangle',.045,.05);}
else if(event.type==='shieldBreak'){toast('护盾破碎 · 精英失衡 1.6 秒');if(bot){floatingText(world(bot),'破盾','#f8d48a');spawnBurst(world(bot),0xf6d18c,30);}tone(190,.18,'square',.04);}
else if(event.type==='swing')tone(180,.07,'sawtooth');else if(event.type==='shoot')tone(390,.06,'square');
else if(event.type==='hit'&&bot){spawnBurst(world(bot),event.source==='skill'?0xf3b76b:event.source==='reflect'?0x9de7ef:0xd7e4bd,12);floatingText(world(bot),String(event.amount));tone(260,.05,'square',.02);}
else if(event.type==='skill'){const ring=mesh(new THREE.RingGeometry(.8,1,64),new THREE.MeshBasicMaterial({color:event.empowered?0xffcc79:0xdfbd79,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}),scene,[game.player.x?world(game.player).x:0,.08,world(game.player).z]);ring.rotation.x=-Math.PI/2;effects.push({kind:'skill',mesh:ring,age:0,life:.45,radius:(event.empowered?game.config.empoweredRadius:game.config.skillRadius)*scale});tone(event.empowered?110:160,.2,'sawtooth',.04);toast(event.empowered?'破势释放 · 强化余烬震击':'余烬震击');}
else if(event.type==='loot'){const names={crossbow:'获得手弩 · 左键射击',potion:'获得药剂 ×1',rune:'符文共鸣 · 战技冷却重置'};toast(names[event.kind]);tone(523,.12,'triangle');tone(784,.2,'triangle',.04,.1);}
else if(event.type==='blocked')toast(bufferedInput?`${event.reason} · 已预输入`:event.reason);else if(event.type==='hurt')toast('受击 · 训练模式体力无限');else if(event.type==='momentumExpired')toast('破势消散 · 可通过招架重新积累');else if(event.type==='dodge')tone(240,.08);
else if(event.type==='evade'){toast('闪避成功');tone(540,.06,'triangle');}
else if(event.type==='win'){tone(392,.15,'triangle');tone(523,.15,'triangle',.04,.13);tone(659,.3,'triangle',.04,.26);toast('环场制霸 · 按 R 再次部署');}
}}
function updateUI(){const alive=game.bots.filter(bot=>bot.alive).length,p=game.player;ui.aliveCount.textContent=String(alive).padStart(2,'0');ui.timer.textContent=`${Math.floor(game.time/60).toString().padStart(2,'0')}:${Math.floor(game.time%60).toString().padStart(2,'0')}`;ui.zoneStatus.textContent=game.zone.phase==='探索阶段'?`安全区稳定 · ${Math.max(0,Math.ceil(game.config.zoneShrinkStart-game.time))} 秒后收缩`:`${game.zone.phase} · ${Math.round(game.zone.radius)}`;
ui.weaponIcon.textContent=p.weapon==='crossbow'?'⌖':'†';ui.weaponName.textContent=p.weapon==='crossbow'?'游侠手弩':'佣兵长剑';ui.weaponDescription.textContent=p.weapon==='crossbow'?'远程直线射击 · 2 点伤害':'近战扇形攻击 · 2 点伤害';ui.crossbowSlot.textContent=p.weapon==='crossbow'?'已装备':'未获取';ui.potionSlot.textContent=`×${p.potions}`;
ui.skillStatus.textContent=p.skillCooldown>0?`${p.skillCooldown.toFixed(1)}s`:p.momentum>=game.config.maxMomentum?'EMPOWERED':'READY';ui.skillFill.style.width=`${Math.max(0,1-p.skillCooldown/game.config.skillCooldown)*100}%`;ui.skillDescription.textContent=p.momentum>=game.config.maxMomentum?'破势已满 · 4 点伤害 + 眩晕':'范围冲击 · 2 点伤害';ui.momentumText.textContent=`${p.momentum} / ${game.config.maxMomentum}`;document.querySelectorAll('.passive i').forEach((pip,index)=>pip.classList.toggle('active',index<p.momentum));ui.parryStatus.textContent=p.parryLeft>0?'招架判定中':p.parryCooldown>0?`右键 / F · ${p.parryCooldown.toFixed(1)}s`:'右键 / F 招架 · 就绪';ui.skillButton.disabled=p.skillCooldown>0||game.roundWon||paused;
ui.parryStats.textContent=game.stats.parries;ui.reflectionStats.textContent=game.stats.reflections;ui.skillStats.textContent=game.stats.empoweredSkills;ui.chestStats.textContent=`${game.stats.chests} / 3`;ui.blockedStats.textContent=game.stats.blocked;ui.interactPrompt.classList.toggle('hidden',!game.chests.some(chest=>!chest.opened&&Math.hypot(chest.x-p.x,chest.y-p.y)<58));ui.bufferPrompt.classList.toggle('hidden',!bufferedInput);if(bufferedInput)ui.bufferPrompt.textContent=`预输入 · ${({attack:'攻击',parry:'招架',dodge:'闪避',skill:'战技'})[bufferedInput.type]}`;controlsHint?.classList.toggle('tips-hidden',game.time>12);}
const keys=new Set(),COOLDOWN_ACTIONS=new Set(['attack','parry','dodge','skill']),INPUT_BUFFER=.15;let paused=false,helpOpen=false,lastTime=0,accumulator=0,previousFocus,attackAnimation=0,bufferedInput=null;
function actionReady(type){const p=game.player;return type==='attack'?p.attackCooldown<=0:type==='parry'?p.parryCooldown<=0:type==='dodge'?p.dodgeCooldown<=0:type==='skill'?p.skillCooldown<=0:false;}
function action(type,fromBuffer=false){if(paused||helpOpen||game.pendingChoices)return;const result=game[type]();if(result?.ok!==false){bufferedInput=null;polish.combatAction(type);playPlayerAnim(type);if(type==='attack')attackAnimation=.2;}else if(!fromBuffer&&COOLDOWN_ACTIONS.has(type)&&/冷却|恢复中|尚未恢复/.test(result.reason||'')){bufferedInput={type,left:INPUT_BUFFER};}processEvents();updateUI();expansionUI.refresh();}
function consumeBufferedInput(deltaTime){if(!bufferedInput||!home.playing||paused||helpOpen||game.pendingChoices)return;bufferedInput.left-=deltaTime;if(bufferedInput.left<=0){bufferedInput=null;return;}if(actionReady(bufferedInput.type))action(bufferedInput.type,true);}
function restart(){game.reset();syncBotModels();keys.clear();bufferedInput=null;effects.splice(0).forEach(effect=>{scene.remove(effect.mesh);effect.mesh.geometry?.dispose();if(effect.mesh.material){const materials=Array.isArray(effect.mesh.material)?effect.mesh.material:[effect.mesh.material];for(const material of materials){material.map?.dispose();material.dispose();}}});for(const model of projectileModels.values()){scene.remove(model);model.geometry.dispose();model.material.dispose();}projectileModels.clear();paused=false;accumulator=0;processEvents();updateUI();expansionUI.refresh();toast('3D 环场部署完成 · 搜刮并击败敌人获取强化');}
const home=createEmberHome({game,comfort,onStart:()=>{keys.clear();bufferedInput=null;accumulator=0;lastTime=0;},onRestart:()=>restart()});
window.EmberHome=home;
const qualityRow=document.querySelector('.quality');if(qualityRow){for(const label of document.querySelectorAll('.controls label'))qualityRow.appendChild(label);}
const topBar=document.querySelector('.top');if(topBar&&$('homeBack'))topBar.appendChild($('homeBack'));
function setHelp(open){helpOpen=open;ui.helpOverlay.classList.toggle('hidden',!open);keys.clear();if(open){previousFocus=document.activeElement;ui.closeHelp.focus();}else(previousFocus||renderer.domElement).focus?.();}
renderer.domElement.addEventListener('pointermove',event=>{pointer.x=event.clientX/innerWidth*2-1;pointer.y=-(event.clientY/innerHeight)*2+1;raycaster.setFromCamera(pointer,camera);if(raycaster.ray.intersectPlane(groundPlane,aimPoint)){aimMarker.position.lerp(new THREE.Vector3(aimPoint.x,.04,aimPoint.z),.25);}});
renderer.domElement.addEventListener('pointerdown',event=>{if(event.button===0)action('attack');else if(event.button===2)action('parry');});renderer.domElement.addEventListener('contextmenu',event=>event.preventDefault());
window.addEventListener('keydown',event=>{if(helpOpen){if(event.code==='Escape')setHelp(false);if(event.code==='Tab'){if(event.shiftKey&&document.activeElement===ui.closeHelp){event.preventDefault();ui.startPlaying.focus();}else if(!event.shiftKey&&document.activeElement===ui.startPlaying){event.preventDefault();ui.closeHelp.focus();}}return;}if(event.target instanceof HTMLInputElement)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code))event.preventDefault();if(event.repeat&&['KeyQ','KeyF','KeyE','KeyR','ShiftLeft','ShiftRight','Escape'].includes(event.code))return;keys.add(event.code);if(event.code==='KeyF'||event.code==='Space')action('parry');if(event.code==='KeyQ')action('skill');if(event.code==='KeyE')action('interact');if(event.code==='ShiftLeft'||event.code==='ShiftRight')action('dodge');if(event.code==='KeyR')restart();if(event.code==='Escape'){paused=!paused;keys.clear();updateUI();}if(event.key==='?')setHelp(true);});window.addEventListener('keyup',event=>keys.delete(event.code));window.addEventListener('blur',()=>keys.clear());
ui.restartButton.addEventListener('click',restart);ui.skillButton.addEventListener('click',()=>action('skill'));ui.helpButton.addEventListener('click',()=>setHelp(true));ui.closeHelp.addEventListener('click',()=>setHelp(false));ui.startPlaying.addEventListener('click',()=>setHelp(false));ui.helpOverlay.addEventListener('click',event=>{if(event.target===ui.helpOverlay)setHelp(false);});
const bindings=[['parryWindow','parryInput','parryOutput',value=>`${value.toFixed(2)} s`],['skillCooldown','skillInput','skillOutput',value=>`${value.toFixed(1)} s`],['empoweredRadius','radiusInput','radiusOutput',value=>String(value)],['momentumDuration','momentumInput','momentumOutput',value=>`${value} s`]];for(const[key,input,output,format]of bindings)ui[input].addEventListener('input',()=>{const value=Number(ui[input].value);game.setConfig({[key]:value});ui[output].textContent=format(value);updateUI();});ui.defaultsButton.addEventListener('click',()=>{game.setConfig(window.EmberProtocol.DEFAULT_CONFIG);for(const[key,input,output,format]of bindings){ui[input].value=game.config[key];ui[output].textContent=format(game.config[key]);}updateUI();});
function updateModels(deltaTime){
  if(window.EmberHome?.playing&&!game.pendingChoices){raycaster.setFromCamera(pointer,camera);if(raycaster.ray.intersectPlane(groundPlane,aimPoint)){const desiredAngle=Math.atan2(aimPoint.z/scale+350-game.player.y,aimPoint.x/scale+540-game.player.x);let difference=Math.atan2(Math.sin(desiredAngle-smoothedAim),Math.cos(desiredAngle-smoothedAim));smoothedAim+=difference*Math.min(1,deltaTime*(2+comfort.sensitivity*8));game.aim(game.player.x+Math.cos(smoothedAim)*100,game.player.y+Math.sin(smoothedAim)*100);}}
  const playerPosition=world(game.player);playerModel.group.position.copy(playerPosition);playerModel.group.rotation.y=Math.atan2(game.player.aimX,game.player.aimY);playerModel.shield.material.opacity=game.player.parryLeft>0?.25:0;
  const usingCrossbow=game.player.weapon==='crossbow';
  if(playerModel.assetRoot){for(const[name,node]of Object.entries(playerModel.gltfWeaponNodes))node.visible=!usingCrossbow&&(name==='1H_Sword'||name==='Round_Shield');playerModel.sword.visible=false;playerModel.crossbow.visible=usingCrossbow;}
  else{playerModel.sword.visible=!usingCrossbow;playerModel.crossbow.visible=usingCrossbow;}
  playerModel.momentum.children.forEach((pip,index)=>{pip.visible=index<game.player.momentum;const angle=game.time*2+index*Math.PI;pip.position.set(Math.cos(angle),2.45,Math.sin(angle));});
  const moving=[...keys].some(key=>['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key));
  attackAnimation=Math.max(0,attackAnimation-deltaTime);
  if(playerModel.assetRoot){
    playerModel.body.position.y=0;
    if(playerModel.oneShotLeft>0){playerModel.oneShotLeft-=deltaTime;if(playerModel.oneShotLeft<=0&&deltaTime>0)releaseOneShot(playerModel);}
    if(playerModel.oneShotLeft<=0){if(game.player.parryLeft>0)setLoopAnim(playerModel,'Block',1.7);else if(moving)setLoopAnim(playerModel,'Running_A',1.3);else setLoopAnim(playerModel,'Idle',1);}
    playerModel.mixer.update(deltaTime);
  }else{
    playerModel.weapon.rotation.x=attackAnimation>0?-Math.sin(attackAnimation/.2*Math.PI)*1.5:0;
    const swing=moving?Math.sin(game.time*11)*.4:0;playerModel.leftLeg.rotation.x=swing;playerModel.rightLeg.rotation.x=-swing;playerModel.body.position.y=moving?Math.abs(Math.sin(game.time*11))*.06:Math.sin(game.time*2)*.025;
  }
  game.bots.forEach((bot,index)=>{
    const model=botModels[index];
    if(bot.alive&&model.dead){model.dead=false;model.deathLeft=0;model.windupPrev=0;model.flashPrev=0;model.lastX=bot.x;model.lastY=bot.y;if(model.mixer)model.mixer.stopAllAction();model.curLoop=null;model.loopName=null;model.oneShot=null;model.oneShotLeft=0;model.fadingOut=null;model.group.visible=true;}
    if(!bot.alive){
      if(!model.dead){model.dead=true;model.group.visible=true;playOneShotAnim(model,'Death_A',1.25);model.deathLeft=1.05;}
      if(model.dead){if(model.oneShotLeft>0){model.oneShotLeft-=deltaTime;if(model.oneShotLeft<=0&&deltaTime>0){model.oneShot=null;model.oneShotLeft=0;}}if(model.deathLeft>0){model.deathLeft-=deltaTime;if(model.deathLeft<=0)model.group.visible=false;}if(model.mixer)model.mixer.update(deltaTime);}
      return;
    }
    model.group.visible=true;model.group.position.copy(world(bot));model.group.rotation.y=Math.atan2(game.player.x-bot.x,game.player.y-bot.y);model.alert.visible=bot.windup>0;setText(model.alert,bot.attackType==='heavy'?'✦':'!',bot.attackType==='heavy'?'#ff7969':'#ffd080');model.ring.material.color.setHex(bot.attackType==='heavy'?0xff695b:0xefb665);model.ring.material.opacity=bot.windup>0?.65:0;model.ring.scale.setScalar(bot.windup>0?1+(1-bot.windup/(bot.archer?.75:bot.elite?1.05:.6))*.4:1);const shieldActive=bot.elite&&bot.shield>0;model.shield.material.color.setHex(0x93ddd2);model.shield.material.opacity=shieldActive?.075+Math.sin(game.time*4+bot.phase)*.025:0;const state=bot.elite?(bot.shield>0?' ◈'+bot.shield:bot.stun>0?' · 失衡':''):'';setText(model.hp,`${bot.elite?'精英 ':''}${Math.ceil(bot.hp)} / ${bot.maxHp}${state}`,bot.elite?'#ffc17b':bot.archer?'#efbb82':'#d2dfae');
    const botMoved=deltaTime>0&&model.lastX!==undefined&&Math.hypot(bot.x-model.lastX,bot.y-model.lastY)>.02;model.lastX=bot.x;model.lastY=bot.y;
    if(model.assetRoot){
      model.body.position.y=0;model.body.rotation.z=bot.stun>0?.16:0;
      if(bot.stun>0){if(model.oneShot)releaseOneShot(model);setLoopAnim(model,'Idle',.3);}
      else if(bot.windup>0){if(model.windupPrev<=0)playOneShotAnim(model,bot.archer?'1H_Ranged_Shoot':bot.attackType==='heavy'?'2H_Melee_Attack_Chop':'1H_Melee_Attack_Chop',bot.attackType==='heavy'?1.05:1.55,bot.windup);}
      else{
        if(model.oneShotLeft>0){model.oneShotLeft-=deltaTime;if(model.oneShotLeft<=0&&deltaTime>0)releaseOneShot(model);}
        if(model.oneShotLeft<=0){if(bot.flash>0&&model.flashPrev<=0)playOneShotAnim(model,'Hit_A',2.2,.2);else setLoopAnim(model,botMoved?'Running_A':'Idle_Combat',botMoved?1.15:1);}
      }
      model.windupPrev=bot.windup;model.flashPrev=bot.flash;model.mixer.update(deltaTime);
    }else{
      model.body.position.y=bot.stun>0?-.25:Math.sin(game.time*3+bot.phase)*.025;model.body.rotation.z=bot.stun>0?.2:0;
    }
  });
  game.chests.forEach((chest,index)=>{const model=chestModels[index];model.lid.rotation.x=THREE.MathUtils.lerp(model.lid.rotation.x,chest.opened?-1.3:0,.08);model.glow.intensity=chest.opened?0:1+Math.sin(game.time*3)*.3;});
  zoneRing.scale.set(game.zone.radius*scale,game.zone.radius*scale,1);zoneWall.scale.set(game.zone.radius*scale,1,game.zone.radius*scale);
  for(const projectile of game.projectiles){if(!projectileModels.has(projectile.id)){const model=mesh(new THREE.CylinderGeometry(.035,.035,.65,5),new THREE.MeshBasicMaterial({color:0xef896b}),scene);model.rotation.x=Math.PI/2;projectileModels.set(projectile.id,model);}const model=projectileModels.get(projectile.id);model.material.color.setHex(projectile.reflected?0x9de7ef:projectile.owner==='player'?0xffd58b:0xef896b);model.position.copy(world(projectile));model.position.y=1;model.rotation.y=Math.atan2(projectile.vx,projectile.vy);}
  for(const[id,model]of projectileModels)if(!game.projectiles.some(projectile=>projectile.id===id)){scene.remove(model);projectileModels.delete(id);}
  for(let index=effects.length-1;index>=0;index--){const effect=effects[index];effect.age+=deltaTime;const progress=effect.age/effect.life;if(effect.kind==='particle'){effect.mesh.position.x+=effect.vx*deltaTime;effect.mesh.position.y+=effect.vy*deltaTime;effect.mesh.position.z+=effect.vz*deltaTime;effect.vy-=8*deltaTime;effect.mesh.material.opacity=1-progress;effect.mesh.material.transparent=true;}else if(effect.kind==='text'){effect.mesh.position.y+=deltaTime;effect.mesh.material.opacity=1-progress;}else if(effect.kind==='skill'){effect.mesh.scale.setScalar(effect.radius*(.2+.8*progress));effect.mesh.material.opacity=1-progress;}if(effect.age>=effect.life){scene.remove(effect.mesh);effects.splice(index,1);}}
  const target=new THREE.Vector3(playerPosition.x,0,playerPosition.z);const desired=new THREE.Vector3(playerPosition.x+13,20,playerPosition.z+18);camera.position.lerp(desired,1-Math.pow(comfort.cameraSmoothing,deltaTime));camera.lookAt(target.x,1,target.z-1);
}
function frame(timestamp){const deltaTime=lastTime?Math.min((timestamp-lastTime)/1000,.08):0;lastTime=timestamp;if(home.playing&&!paused&&!helpOpen&&!document.hidden){accumulator+=deltaTime;while(accumulator>=1/120){game.update(1/120,{x:Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),y:Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))});accumulator-=1/120;}consumeBufferedInput(deltaTime);processEvents();updateUI();}syncBotModels();updateModels(paused||helpOpen?0:deltaTime);polish.update(paused||helpOpen?0:deltaTime);expansionUI.update(deltaTime);renderer.render(scene,camera);requestAnimationFrame(frame);}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
updateModels(.016);updateUI();renderer.render(scene,camera);$('loading').remove();requestAnimationFrame(frame);
window.__EMBER3D__={game,scene,renderer,camera,restart,expansionUI};
