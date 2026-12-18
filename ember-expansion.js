(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.EmberExpansion=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const { Game, distance }=globalThis.EmberProtocol;
const UPGRADES=Object.freeze({
  riposte:{name:'处决节奏',icon:'⚔',description:'招架成功额外获得 1 层破势；强化震击伤害 +1。'},
  tempo:{name:'猎手节拍',icon:'⌁',description:'武器攻击间隔缩短 25%，移动速度提高 12%。'},
  blast:{name:'余烬扩容',icon:'✦',description:'战技范围 +20%，战技冷却缩短 20%。'},
  edge:{name:'磨利刃口',icon:'†',description:'近战与手弩伤害 +1。'},
  ward:{name:'回旋护符',icon:'◈',description:'闪避恢复缩短 35%，闪避结束对附近敌人造成 2 点伤害。'},
  magnet:{name:'磁石徽记',icon:'◇',description:'拾取范围扩大；拾取余烬时减少 0.35 秒战技冷却。'}
});
const UPGRADE_ORDER=['riposte','tempo','blast','edge','ward','magnet'];
class ExpandedGame extends Game{
  reset(){
    super.reset();
    this.wave=1;this.phase='搜刮阶段';this.embers=0;this.level=1;this.nextLevel=4;this.upgrades=[];this.pendingChoices=null;this.choiceCount=0;this.eliteSpawned=false;this.waveTwoSpawned=false;this.waveThreeSpawned=false;this.totalEmbers=0;this.nextUpgradeAt=4;
    this.player.weapons=['blade'];this.player.dodgeBaseCooldown=1.2;this.player.dodgeWasActive=false;
    this.altars=[{id:1,x:180,y:175,used:false},{id:2,x:920,y:510,used:false}];
    this.hazards=[{id:1,x:385,y:365,active:true,fuse:0},{id:2,x:700,y:405,active:true,fuse:0}];
    this.pickups=[];this.nextPickupId=1;this.stats.elites=0;this.stats.waves=1;this.stats.upgrades=0;this.stats.hazards=0;
    this.bots.forEach((bot,index)=>{bot.rewarded=false;if(index===0){bot.elite=true;bot.maxHp=12;bot.hp=12;bot.archer=false;bot.shield=3;this.stats.elites++;}});
  }
  switchWeapon(slot){
    const weapon={1:"blade",2:"crossbow"}[Number(slot)];
    if(!weapon)return this.block('按 1 / 2 切换武器');
    if(!this.player.weapons.includes(weapon))return this.block("尚未获得手弩 · 搜寻宝箱");
    this.player.weapon=weapon;this.emit('weaponSwitch',{weapon});return{ok:true,weapon};
  }
  grantWeapon(weapon){if(!this.player.weapons.includes(weapon))this.player.weapons.push(weapon);this.player.weapon=weapon;this.emit('loot',{kind:weapon});}
  interact(){
    const p=this.player;
    const altar=this.altars.find(item=>!item.used&&distance(p,item)<62);
    if(altar){altar.used=true;p.skillCooldown=0;p.dodgeCooldown=0;p.parryCooldown=0;p.potions++;this.embers+=2;this.emit('altar',{id:altar.id});return{ok:true,loot:'altar'};}
    const result=super.interact();
    if(result.ok&&result.loot==='crossbow')this.grantWeapon('crossbow');
    return result;
  }
  attack(){
    return super.attack();
  }
  dodge(){
    const result=super.dodge();
    if(result.ok){this.player.dodgeCooldown=this.player.dodgeBaseCooldown*(this.upgrades.includes('ward')?.65:1);this.player.dodgeWasActive=true;}
    return result;
  }
  skill(){
    const oldCooldown=this.config.skillCooldown,oldRadius=this.config.skillRadius,oldEmpowered=this.config.empoweredRadius;
    if(this.upgrades.includes('blast')){this.config.skillCooldown*=.8;this.config.skillRadius*=1.2;this.config.empoweredRadius*=1.2;}
    const result=super.skill();this.config.skillCooldown=oldCooldown;this.config.skillRadius=oldRadius;this.config.empoweredRadius=oldEmpowered;
    if(result.ok&&result.empowered&&this.upgrades.includes('riposte')){
      for(const bot of this.bots){if(bot.alive&&distance(this.player,bot)<this.config.empoweredRadius*1.2)this.damageBot(bot,1,'riposte');}
    }
    return result;
  }
  parry(){const result=super.parry();return result;}
  receiveAttack(source,heavy=false){
    const result=super.receiveAttack(source,heavy);
    if(result==='parried'&&this.upgrades.includes('riposte')){this.player.momentum=Math.min(this.config.maxMomentum,this.player.momentum+1);this.player.momentumLeft=this.config.momentumDuration;this.emit('momentumBonus');}
    return result;
  }
  damageBot(bot,amount,source){
    if(bot.elite&&bot.shield>0&&source!=='skill'&&source!=='hazard'){bot.shield=Math.max(0,bot.shield-1);amount*=.5;this.emit('armorBreak',{botId:bot.id,shield:bot.shield});if(bot.shield===0){bot.stun=Math.max(bot.stun,1.6);this.emit('shieldBreak',{botId:bot.id});}}
    return super.damageBot(bot,amount,source);
  }
  killRewards(){
    for(const bot of this.bots){
      if(!bot.alive&&!bot.rewarded){bot.rewarded=true;const count=bot.elite?3:1;for(let index=0;index<count;index++)this.pickups.push({id:this.nextPickupId++,x:bot.x+(index-1)*16,y:bot.y+(index%2)*15,kind:"ember",value:1,age:0});this.emit('drop',{botId:bot.id,elite:!!bot.elite});}
    }
  }
  collectPickups(deltaTime){
    const p=this.player,radius=this.upgrades.includes('magnet')?180:55;
    for(const pickup of this.pickups){pickup.age+=deltaTime;if(pickup.collected)continue;const separation=distance(p,pickup);if(separation<radius&&separation>2){const speed=this.upgrades.includes('magnet')?420:220;pickup.x+=(p.x-pickup.x)/separation*Math.min(speed*deltaTime,separation);pickup.y+=(p.y-pickup.y)/separation*Math.min(speed*deltaTime,separation);}if(distance(p,pickup)<27){pickup.collected=true;this.embers+=pickup.value;this.totalEmbers+=pickup.value;if(this.upgrades.includes('magnet'))p.skillCooldown=Math.max(0,p.skillCooldown-.35);this.emit('ember',{total:this.embers});}}
    this.pickups=this.pickups.filter(pickup=>!pickup.collected);
    if(this.totalEmbers>=this.nextUpgradeAt&&!this.pendingChoices){this.level++;this.nextUpgradeAt+=5+this.level*2;this.offerUpgrades();}
  }
  offerUpgrades(){
    const available=UPGRADE_ORDER.filter(id=>!this.upgrades.includes(id));
    const start=(this.choiceCount*2+this.level)%Math.max(1,available.length);
    this.pendingChoices=[0,1,2].map(offset=>available[(start+offset)%available.length]).filter(Boolean);
    this.emit('upgradeOffer',{choices:this.pendingChoices.map(id=>({id,...UPGRADES[id]}))});
  }
  chooseUpgrade(id){
    if(!this.pendingChoices?.includes(id))return this.block('当前不可选择该强化');
    this.upgrades.push(id);this.pendingChoices=null;this.choiceCount++;this.stats.upgrades++;
    if(id==='tempo'){this.config.attackCooldown*=.75;this.config.playerSpeed*=1.12;}
    this.emit('upgradeChosen',{id,name:UPGRADES[id].name});return{ok:true,id};
  }
  spawnWave(wave){
    this.wave=wave;this.stats.waves=Math.max(this.stats.waves,wave);this.phase=wave===2?'精英围猎':'终圈乱斗';
    const additions=wave===2?[{x:850,y:170,archer:false,elite:true,hp:14},{x:170,y:500,archer:true,elite:false,hp:5}]:[{x:810,y:530,archer:false,elite:true,hp:16},{x:290,y:145,archer:true,elite:true,hp:10}];
    for(const item of additions){const id=Math.max(...this.bots.map(bot=>bot.id))+1;this.bots.push({id,x:item.x,y:item.y,hp:item.hp,maxHp:item.hp,alive:true,archer:item.archer,elite:item.elite,shield:item.elite?3:0,attackCooldown:1.2,windup:0,attackType:null,stun:0,flash:0,parryable:true,phase:id*1.4,lastHitSkill:null,rewarded:false});if(item.elite)this.stats.elites++;}
    this.pickups.push({id:this.nextPickupId++,x:this.player.x+45,y:this.player.y,kind:"ember",value:1,age:0});this.emit('wave',{wave,elite:additions.filter(item=>item.elite).length});
  }
  update(deltaTime,input={}){
    const beforeAlive=new Set(this.bots.filter(bot=>bot.alive).map(bot=>bot.id));
    const pendingBefore=this.pendingChoices;
    if(!pendingBefore)super.update(deltaTime,input);
    this.killRewards();
    if(this.wave===1&&!this.waveTwoSpawned&&(this.stats.kills>=2||this.time>=35)){this.waveTwoSpawned=true;this.spawnWave(2);}
    if(this.wave===2&&!this.waveThreeSpawned&&(this.stats.kills>=6||this.time>=70)){this.waveThreeSpawned=true;this.spawnWave(3);if(this.bots.every(bot=>!bot.alive)){this.roundWon=true;this.emit('win',{time:this.time});}}
    if(this.pendingChoices){this.collectPickupsOnly(deltaTime);return;}
    this.collectPickups(deltaTime);
    if(this.pendingChoices||this.roundWon)return;
    const p=this.player;
    if(p.dodgeWasActive&&p.dodgeLeft===0){p.dodgeWasActive=false;if(this.upgrades.includes('ward')){for(const bot of this.bots)if(bot.alive&&distance(p,bot)<90)this.damageBot(bot,2,'ward');this.emit('wardPulse');}}
    for(const bot of this.bots){if(bot.alive&&bot.elite&&bot.shield===undefined)bot.shield=3;}
    for(const hazard of this.hazards){
      if(!hazard.active)continue;
      if(hazard.fuse>0){hazard.fuse=Math.max(0,hazard.fuse-deltaTime);if(hazard.fuse===0){hazard.active=false;this.stats.hazards++;for(const bot of this.bots)if(bot.alive&&distance(hazard,bot)<140)this.damageBot(bot,4,'hazard');this.emit('explosion',{x:hazard.x,y:hazard.y});}}
    }
  }
  collectPickupsOnly(deltaTime){
    const p=this.player;
    for(const pickup of this.pickups){if(distance(p,pickup)<30){pickup.collected=true;if(pickup.kind==='ember')this.embers+=pickup.value;}}
    this.pickups=this.pickups.filter(pickup=>!pickup.collected);
  }
}
return{ExpandedGame,UPGRADES,UPGRADE_ORDER};});
