export function createEmberHome({game,onStart,onRestart,comfort}){
  const style=document.createElement('link');style.rel='stylesheet';style.href='./ember-home.css';document.head.appendChild(style);
  const root=document.createElement('div');root.innerHTML=`
  <section id="homeScreen" aria-label="游戏主页">
    <header class="home-header"><div class="home-brand"><span>ᚱ</span><div><b>EMBER RING</b><small>AN ORIGINAL COMBAT PROTOTYPE</small></div></div><span class="home-version">V3.1 / LOCAL BUILD</span></header>
    <main class="home-content"><div class="home-kicker">ASHEN FIELD AWAITS</div><h1>余烬环场<span>为最后一簇火而战</span></h1><p class="home-description">搜刮武器，读懂攻击，在终圈之前完成你的构筑。<br><b>招架</b>普通攻击积攒破势，<b>闪避</b>精英重击。<br>每一次回收与出手，都将改变这场试炼。</p>
      <div class="home-actions"><button id="startGame" class="start">进入环场 <span>↗</span></button><button id="guideButton" class="secondary">作战指南</button></div>
      <div class="home-options"><label>鼠标灵敏度 <output id="sensitivityValue">55%</output><input id="sensitivityInput" type="range" min="15" max="100" step="5" value="55" aria-label="鼠标灵敏度"></label><label class="home-check"><input id="comfortInput" type="checkbox" checked> 舒缓镜头</label></div>
    </main>
    <aside class="home-feature"><small>FIELD NOTES / 01</small><p><b>固定移动调校</b><br>已优化移动、转向与镜头跟随，专注判断而非对抗视角。</p><p><b>三阶段试炼</b><br>长剑 · 手弩<br>六种祝福 · 精英围猎</p></aside>
    <footer class="home-footer"><span>◉ 单人训练 · 无限体力 · 随时重开</span><span>THREE.JS / CANVAS 2D / 本地运行</span></footer>
  </section>
  <section id="homeGuide" class="home-guide hidden" role="dialog" aria-modal="true" aria-label="作战指南"><button id="closeGuide" class="close-guide" aria-label="关闭">×</button><h2>环场生存指南</h2><p><strong>WASD</strong> 移动，鼠标瞄准，左键攻击。移动速度已经过固定调校，无需设置。</p><p><strong>右键 / F</strong> 招架琥珀色普通攻击，积累破势；<strong>Shift</strong> 闪避红色精英重击；<strong>Q</strong> 释放战技。</p><p><strong>E</strong> 开箱或激活祭坛；<strong>1 / 2</strong> 切换长剑、手弩。拾取余烬后可选择局内祝福。</p><p>建议先用长剑熟悉招架，再尝试手弩远程消耗；强化震击可以快速击破精英护盾。训练模式不会死亡。</p><button id="guideStart">准备好了，进入环场 ↗</button></section>
  <button id="homeBack" class="home-back hidden">⌂ 返回主页</button>`;document.body.appendChild(root);
  const $=id=>document.getElementById(id);const state={playing:false,comfortMode:true};
  const sensitivity=$('sensitivityInput');sensitivity.value=String(Math.round(comfort.sensitivity*100));$('sensitivityValue').textContent=`${sensitivity.value}%`;
  sensitivity.addEventListener('input',()=>{comfort.sensitivity=Number(sensitivity.value)/100;$('sensitivityValue').textContent=`${sensitivity.value}%`;save();});
  $('comfortInput').addEventListener('change',()=>{state.comfortMode=$('comfortInput').checked;save();});
  function save(){try{localStorage.setItem('ember-comfort',JSON.stringify({sensitivity:comfort.sensitivity}));}catch(_) {}}
  function start(){if(state.playing)return;state.playing=true;$('homeScreen').classList.add('leaving');$('homeGuide').classList.add('hidden');$('homeBack').classList.remove('hidden');onStart();}
  function home(){state.playing=false;onRestart();$('homeScreen').classList.remove('leaving');$('homeBack').classList.add('hidden');}
  $('startGame').addEventListener('click',start);$('guideStart').addEventListener('click',start);$('guideButton').addEventListener('click',()=>$('homeGuide').classList.remove('hidden'));$('closeGuide').addEventListener('click',()=>$('homeGuide').classList.add('hidden'));$('homeBack').addEventListener('click',home);
  window.addEventListener('keydown',event=>{if(event.code==='Enter'&&!state.playing&&!$('homeGuide').classList.contains('hidden'))start();else if(event.code==='Enter'&&!state.playing)start();if(event.code==='Escape'&&!$('homeGuide').classList.contains('hidden'))$('homeGuide').classList.add('hidden');},true);
  return state;
}
