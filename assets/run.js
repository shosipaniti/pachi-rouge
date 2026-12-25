// Track revealed results only. A queued draw must never give away a hit.
const challenges=[
  {key:'holds',name:'保留を2個ためる',goal:2},
  {key:'reaches',name:'リーチを3回見る',goal:3},
  {key:'rushWin',name:'RUSH中に当てる',goal:1}
];
function runStats(){
  return s.run??={partial:s.spin>0||s.round>1,wins:0,largest:0,highest:0,streak:0,earned:0,rounds:{}};
}
function roundStats(){
  return runStats().rounds[s.round]??={holds:0,reaches:0,rushWin:0};
}
let challengeTimer;
function updateChallenge(key,value){
  const r=roundStats(),task=challenges.find(t=>t.key===key);
  if(r[key]>=task.goal)return;
  r[key]=Math.min(task.goal,value);
  if(r[key]<task.goal)return;
  runStats().earned++;
  s.tickets++;
  log('GET',task.name+' 達成！ チケット＋1枚');
  const notice=$('missionNotice');
  clearTimeout(challengeTimer);
  notice.textContent='達成！ '+task.name+'　＋1枚';
  notice.hidden=false;
  challengeTimer=setTimeout(()=>notice.hidden=true,2300);
  railSound.cue('step',.48,1.32);
}
function recordSpin(spin,{gain,rate,payout,base,parts}){
  const stats=runStats();
  if(spin.reach)updateChallenge('reaches',roundStats().reaches+1);
  if(!spin.win)return;
  stats.wins++;
  if(gain>stats.largest){
    stats.largest=gain;
    stats.breakdown={payout,base,rate,parts:parts.map(({name,factor})=>({name,factor}))};
  }
  stats.highest=Math.max(stats.highest,rate);
  if(spin.wasRush){
    stats.streak=Math.max(stats.streak,s.rushStreak);
    updateChallenge('rushWin',1);
  }
}
function missionList(){
  const progress=roundStats();
  return '<section class="missions"><header>ラウンド課題<span>'+icon('ticket')+' 各＋1枚</span></header>'+
    challenges.map(({key,name,goal})=>{
      const n=progress[key],done=n>=goal;
      return '<div class="task'+(done?' done':'')+'"><i aria-hidden="true">'+(done?'✓':'')+'</i>'+
        name+'<b>'+(done?'獲得済み':n+' / '+goal)+'</b></div>';
    }).join('')+'</section>';
}
function updateRunHUD(pct){
  const done=s.goalReached||s.phase==='clear'||s.phase==='next'||s.phase==='shop';
  const label=done?'目標達成':'あと '+fmt(Math.max(0,s.goal-s.cash))+' 円';
  $('remaining').textContent=done?label:label+'　'+pct+'%';
  $('runInfo').style.setProperty('--pct',(done?100:pct)+'%');
  $('runInfo').classList.toggle('met',done);
  $('runInfo').disabled=busy;
  $('runInfo').setAttribute('aria-label',label+'、達成率'+(done?100:pct)+'%、課題と成績を見る');
  const stats=runStats();
  $('liveRecord').innerHTML='<span>大当り<b>'+stats.wins+'回</b></span><span>最高倍率<b>'+
    (stats.highest?mx(stats.highest):'—')+'</b></span><span>最高連チャン<b>'+
    (stats.streak?stats.streak+'連':'—')+'</b></span>';
  $('missions').innerHTML=missionList();
}
function runEnded(){
  return s.phase==='over'||(s.phase==='clear'&&!canResumeOldClear());
}
function finishRun(){
  if(!runEnded()||runStats().recorded)return;
  const stats=runStats(),scores=s.book.scores??={};
  stats.recorded=true;
  const previous=scores[s.machine];
  stats.newBest=previous!=null&&s.cash>previous;
  scores[s.machine]=Math.max(previous??0,s.cash);
  persist();
  if(!$('dialog').open)showRunReport();
}
function showRunReport(){
  if(busy)return;
  stopFeed();
  const stats=runStats(),ended=runEnded(),clear=s.phase==='clear';
  const banner=clear?'全ラウンド制覇':ended?'遊技終了':'今回の遊技';
  const missing=Math.max(0,s.goal-s.cash);
  const hint=clear?'全5ラウンドの目標を達成しました':
    ended?(s.cash<shotCost(0)?'発射資金が不足':'通常の玉を打ち切りました')+'　目標まであと '+fmt(missing)+' 円':
    s.goalReached?'目標達成！ 自分のタイミングで終了できます':'目標まであと '+fmt(missing)+' 円';
  const best=s.book.scores?.[s.machine];
  const checkpoints=Array.from({length:5},(_,i)=>{
    const completed=i+1<s.round||(i+1===s.round&&(clear||s.goalReached));
    return '<span class="'+(completed?'passed':i+1===s.round?'here':'')+'">'+(completed?'✓ ':'')+'R'+(i+1)+'</span>';
  }).join('');
  const values=[['大当り',fmt(stats.wins)+'回'],['最高連チャン',stats.streak?stats.streak+'連':'—'],
    ['最高倍率',stats.highest?mx(stats.highest):'—'],['最大配当',fmt(stats.largest)+'円']];
  const combos=lines.pairs.filter(pair=>lines.ready(pair,s.gear)).map(pair=>pair.name);
  const rounds=Object.values(stats.rounds);
  const charges=rounds.reduce((total,r)=>total+(r.charges||0),0);
  const chargeTotal=rounds.reduce((total,r)=>total+(r.chargeTotal||0),0);
  const reward=ended?'<p class="carry">次の挑戦はチケット<b>'+ (5+s.bestClear)+'枚</b>で開始。遊技記録と解放した能力は残ります。</p>'+
    '<button type="button" data-retry>台と装備を選んでもう一度</button>':'';
  showDialog(banner,'<div class="report" style="--ink:'+machine().color+'">'+
    '<div class="score-art" style="--photo:url(./'+machine().art+'.webp)">'+
    '<span>'+machine().name+'　／　ROUND '+pad(s.round)+'</span>'+
    '<strong>'+fmt(s.cash)+' <small>円</small></strong>'+
    (ended&&stats.newBest?'<b>自己ベスト更新</b>':best?'<small>この台の最高終了額　'+fmt(best)+'円</small>':'')+'</div>'+
    '<div class="checkpoints">'+checkpoints+'</div><p class="outcome">'+hint+'</p>'+
    '<div class="run-values">'+values.map(([key,value])=>'<div>'+key+'<b>'+value+'</b></div>').join('')+'</div>'+
    (stats.breakdown?'<details class="breakdown"><summary>最大配当の内訳</summary><div></div></details>':'')+
    (stats.partial?'<small>成績はこの更新後の遊技分です。</small>':'')+
    '<p class="run-build">課題報酬　計＋'+stats.earned+'枚　／　装備 '+s.gear.filter(Boolean).length+'種'+
    (charges?'<br>チャージ '+charges+'回　＋'+fmt(chargeTotal)+'円':'')+
    (combos.length?'<br>覚醒　'+combos.join('・'):'')+'</p>'+
    (ended?reward:missionList())+'</div>',ended?'盤面を見る':'戻る');
  if(stats.breakdown){
    const {payout,base,rate,parts}=stats.breakdown;
    const body=$('dialogbody').querySelector('.breakdown div');
    const rows=[['基本配当',fmt(payout)+' 円'],['基礎倍率',mx(base)],
      ...parts.map(({name,factor})=>[name,mx(factor)]),['合計倍率',mx(rate)]];
    for(const [label,value] of rows){
      const row=document.createElement('div'),number=document.createElement('b');
      number.textContent=value;
      row.append(label,number);
      body.append(row);
    }
  }
}
