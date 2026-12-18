const { UPGRADES } = window.EmberExpansion;

export function createExpansionUI({game,scene,world,THREE,toast,tone}){
  const style=document.createElement('style');style.textContent=`.run-panel{position:fixed;z-index:3;left:50%;bottom:104px;transform:translateX(-50%);width:330px;padding:7px 12px 8px;background:#121b15cc;border:1px solid #6f7d5e44;backdrop-filter:blur(8px)}
  .run-panel>small{font:7px Consolas;color:#83957a;letter-spacing:1.5px}
  .run-panel .stage{display:flex;align-items:baseline;justify-content:space-between;margin-top:2px;font-size:11px;color:#c8d2b8}
  .run-panel .stage b{font:600 17px Georgia;color:#e5bd72;letter-spacing:.5px}
  .run-panel .xp{height:3px;background:#3b4934;margin:5px 0 4px}
  .run-panel .xp i{display:block;height:100%;background:#e5bd72;transition:width .25s}
  .run-panel p{font-size:9px;color:#91a383;margin:2px 0 0;line-height:1.5}
  .run-panel .build-list{color:#d4bd82;font-size:9px}
  .run-panel .build-list:empty{display:none}
  .weapon-bar{position:fixed;z-index:4;left:50%;bottom:44px;transform:translateX(-50%);display:flex;gap:6px}
  .weapon-bar button{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:6px;align-items:center;width:96px;padding:5px 8px;background:#14201ad9;border:1px solid #6d7c5f55;color:#a4b497;font-size:11px;text-align:left}
  .weapon-bar button.active{border-color:#e7bd72;color:#f5d591;background:#3f3a24e6}
  .weapon-bar button:disabled{opacity:.38}
  .weapon-bar kbd{grid-row:1/3;display:inline-block;margin:0;font-size:9px;padding:2px 4px}
  .weapon-bar small{grid-column:2;display:block;font-size:8px;margin-top:1px;opacity:.72;line-height:1}
  .upgrade-overlay{position:fixed;z-index:12;inset:0;background:#08100cdd;display:grid;place-content:center;text-align:center}
  .upgrade-overlay>small{font:10px Consolas;color:#e7bd72;letter-spacing:3px}
  .upgrade-overlay h2{font:30px Georgia,"Microsoft YaHei";margin:15px}
  .upgrade-cards{display:flex;gap:14px}
  .upgrade-card{width:210px;min-height:225px;padding:22px 18px;background:linear-gradient(145deg,#283425,#17221b);border:1px solid #718260;color:#dce4cb;cursor:pointer}
  .upgrade-card:hover{border-color:#f0c77b;transform:translateY(-5px)}
  .upgrade-card .icon{display:block;font-size:36px;color:#e7bd72;margin-bottom:15px}
  .upgrade-card b{display:block;font-size:17px;color:#efd59c}
  .upgrade-card p{font-size:11px;line-height:1.9;color:#9cad90}
  .upgrade-card kbd{margin-top:12px;display:inline-block}
  .expansion-prompt{position:fixed;left:50%;bottom:30%;transform:translateX(-50%);z-index:4;color:#e8c27b;background:#18231adc;padding:8px 14px;font-size:11px;border:1px solid #aa925b;white-space:nowrap}
  .buffer-prompt{position:fixed;z-index:5;left:50%;bottom:176px;transform:translateX(-50%);padding:4px 10px;border:1px solid #d5b67788;background:#172019e8;color:#f0d89e;font-size:9px;letter-spacing:1px;box-shadow:0 4px 16px #0005;white-space:nowrap}
  .hidden{display:none!important}
  @media(max-width:1100px){.run-panel{bottom:96px;width:300px}.weapon-bar{bottom:42px}.buffer-prompt{bottom:166px}.upgrade-cards{gap:8px}.upgrade-card{width:180px;padding:15px 10px}}
  @media(max-width:650px){.run-panel{bottom:92px;width:240px;padding:6px 10px}.weapon-bar{bottom:40px}.weapon-bar button{width:82px}.weapon-bar small{display:none}.buffer-prompt{bottom:156px}.upgrade-card{width:110px;min-height:210px;padding:14px 7px}.upgrade-card p{font-size:10px}.upgrade-card b{font-size:14px}.upgrade-overlay h2{font-size:23px}}
  `;document.head.appendChild(style);
  const root=document.createElement('div');root.innerHTML=`<section class="run-panel"><small>RUN PROGRESSION</small><div class="stage"><span id="phaseName">搜刮阶段</span><b id="levelText">Lv.1</b></div><div class="xp"><i id="xpFill"></i></div><p>余烬 <b id="emberText">0</b> · 下一阶段 <span id="nextWaveText">击败 2 名敌人</span></p><p class="build-list" id="buildList">尚未选择强化</p></section><div class="weapon-bar"><button data-weapon="blade"><kbd>1</kbd>长剑<small>均衡连击</small></button><button data-weapon="crossbow" disabled><kbd>2</kbd>手弩<small>远程狙击</small></button></div><div id="upgradeOverlay" class="upgrade-overlay hidden"><small>EMBER BOON / 局内强化</small><h2>选择一项余烬祝福</h2><div class="upgrade-cards" id="upgradeCards"></div><p>战斗已暂停 · 按 1 / 2 / 3 选择</p></div><div id="expansionPrompt" class="expansion-prompt hidden"></div>`;document.body.appendChild(root);
  const $=id=>document.getElementById(id);
  const particleGroup=new THREE.Group();scene.add(particleGroup);
  const pickupModels=new Map(),altarModels=[],hazardModels=[];
  const glowMaterial=new THREE.MeshStandardMaterial({color:0xffc86d,emissive:0xdb7a27,emissiveIntensity:1.5,roughness:.5});
  const shardGeometry=new THREE.OctahedronGeometry(.18);
  for(const altar of game.altars){const group=new THREE.Group();group.position.copy(world(altar));const base=new THREE.Mesh(new THREE.CylinderGeometry(.7,.85,.25,8),new THREE.MeshStandardMaterial({color:0x79836b,flatShading:true}));base.position.y=.13;group.add(base);const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.4),glowMaterial);crystal.position.y=1;group.add(crystal);particleGroup.add(group);altarModels.push({group,crystal,used:false});}
  for(const hazard of game.hazards){const group=new THREE.Group();group.position.copy(world(hazard));const base=new THREE.Mesh(new THREE.CylinderGeometry(.5,.7,.7,7),new THREE.MeshStandardMaterial({color:0x584c39,flatShading:true}));base.position.y=.35;group.add(base);const fire=new THREE.Mesh(new THREE.ConeGeometry(.28,.8,6),new THREE.MeshBasicMaterial({color:0xff9c52}));fire.position.y=1;group.add(fire);particleGroup.add(group);hazardModels.push({group,fire});}
  let offerVisible=false;
  function refresh(){
    $('phaseName').textContent=game.phase;$('levelText').textContent=`Lv.${game.level}`;$('emberText').textContent=game.embers;$('xpFill').style.width=`${Math.min(100,game.embers/game.nextLevel*100)}%`;$('nextWaveText').textContent=game.wave===1?'击败 2 名敌人':game.wave===2?'击败 6 名敌人':'终圈';
    $('buildList').textContent=game.upgrades.length?game.upgrades.map(id=>UPGRADES[id].name).join(' · '):'';
    document.querySelectorAll('[data-weapon]').forEach(button=>{const weapon=button.dataset.weapon;button.disabled=!game.player.weapons.includes(weapon);button.classList.toggle('active',game.player.weapon===weapon);});
    if(game.pendingChoices&&!offerVisible){offerVisible=true;$('upgradeCards').innerHTML=game.pendingChoices.map((id,index)=>`<button class="upgrade-card" data-upgrade="${id}"><span class="icon">${UPGRADES[id].icon}</span><b>${UPGRADES[id].name}</b><p>${UPGRADES[id].description}</p><kbd>${index+1}</kbd></button>`).join('');document.querySelectorAll('[data-upgrade]').forEach(button=>button.addEventListener('click',()=>choose(button.dataset.upgrade)));$('upgradeOverlay').classList.remove('hidden');}
    if(!game.pendingChoices&&offerVisible){offerVisible=false;$('upgradeOverlay').classList.add('hidden');}
    const altar=game.altars.find(item=>!item.used&&Math.hypot(item.x-game.player.x,item.y-game.player.y)<62);
    $('expansionPrompt').classList.toggle('hidden',!altar);if(altar)$('expansionPrompt').textContent='E · 激活补给祭坛（刷新技能 + 余烬）';
  }
  function choose(id){const result=game.chooseUpgrade(id);if(result.ok){toast(`获得祝福 · ${UPGRADES[id].name}`);tone(650,.15,'triangle');refresh();}}
  document.querySelectorAll('[data-weapon]').forEach(button=>button.addEventListener('click',()=>{const result=game.switchWeapon({blade:1,crossbow:2}[button.dataset.weapon]);if(result.ok){toast(`切换 · ${button.textContent.slice(1,3)}`);refresh();}else toast('该武器尚未解锁');}));
  window.addEventListener('keydown',event=>{
    if(event.repeat)return;
    if(game.pendingChoices&&['Digit1','Digit2','Digit3'].includes(event.code)){choose(game.pendingChoices[Number(event.code.slice(-1))-1]);event.stopImmediatePropagation();return;}
    if(["Digit1","Digit2"].includes(event.code)){const result=game.switchWeapon(Number(event.code.slice(-1)));if(!result.ok)toast(result.reason||'武器尚未解锁');refresh();}
    if(event.code==='KeyE'&&game.altars.some(item=>!item.used&&Math.hypot(item.x-game.player.x,item.y-game.player.y)<62)){game.interact();refresh();event.stopImmediatePropagation();}
  },true);
  function update(deltaTime){
    refresh();
    for(const pickup of game.pickups){if(!pickupModels.has(pickup.id)){const mesh=new THREE.Mesh(shardGeometry,glowMaterial);particleGroup.add(mesh);pickupModels.set(pickup.id,mesh);}const mesh=pickupModels.get(pickup.id);mesh.position.copy(world(pickup));mesh.position.y=.45+Math.sin(game.time*4+pickup.id)*.12;mesh.rotation.y+=deltaTime*2;}
    for(const[id,mesh]of pickupModels)if(!game.pickups.some(pickup=>pickup.id===id)){particleGroup.remove(mesh);pickupModels.delete(id);}
    game.altars.forEach((altar,index)=>{const model=altarModels[index];model.crystal.rotation.y+=deltaTime;model.crystal.material=altar.used?new THREE.MeshStandardMaterial({color:0x495444}):glowMaterial;});
    game.hazards.forEach((hazard,index)=>{const model=hazardModels[index];model.group.visible=hazard.active;model.fire.scale.y=hazard.fuse>0?1+Math.sin(game.time*30)*.3:1+Math.sin(game.time*8)*.15;model.fire.material.color.setHex(hazard.fuse>0?0xff553c:0xff9c52);});
  }
  refresh();return{refresh,update,choose};
}
