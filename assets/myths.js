// Only presentation lives here. Every cue follows the saved spin or RUSH judgment.
const mythImages=new Map();
const mythScripts={
  dawn:{sign:'火の粉が舞う',lock:'炎の羽根が集まる',rush:'不死鳥乱舞',sp:'三重の封印を破れ',hint:'最後の一枚を燃やせ',trial:'封印を破れば',pass:'封印突破',fade:'炎が消えた…',back:'灰の中に火種が…'},
  abyss:{sign:'遠くで鯨の声がする',lock:'海底からの反響',rush:'深海遊泳',sp:'巨鯨の歌を探せ',hint:'深海に呼びかけろ',trial:'巨鯨が応えれば',pass:'巨鯨が応えた',fade:'反響が途絶えた…',back:'もう一度、鯨の声が…'}
};
function mythWords(){return mythScripts[machine().theme]}
function mythScenery(rush){
  const key=machine().theme+(rush?'-glory':'-home');
  if(!mythImages.has(key)){
    const art=new Image();
    mythImages.set(key,art);
    art.onload=()=>{if(!reelPositions)paint()};
    art.src='./assets/myths/'+key+'.webp';
  }
  return mythImages.get(key);
}
function mythParticles(time){
  const fire=machine().theme==='dawn';
  c.save();
  c.globalCompositeOperation='lighter';
  for(let i=0;i<38;i++){
    const y=H-(i*137+time*(.06+i%7*.017))%H;
    const x=i*373%W+Math.sin(y*.025+i)*12;
    c.globalAlpha=.38+.3*Math.sin(y*.05+i);
    if(fire){
      c.fillStyle=i%2?'#ff8430':'#ffd858';
      c.fillRect(x,y,i%4+1,i%7+2);
    }else{
      c.strokeStyle='#83faff';c.lineWidth=1.6;
      c.beginPath();c.arc(x,y,i%6+2,0,Math.PI*2);c.stroke();
    }
  }
  c.restore();
}
const mythDuration={sign:1500,approach:4000,trial:3000,pass:2250,fade:2250,glory:2500,ascend:2500,renew:2000};
function mythFilm(shot,cue,at){
  return playFilm(machine().theme+'-'+shot,mythDuration[shot],cue,at);
}
function mythTitle(key,alt=''){
  const title=$('mythTitle');
  title.hidden=true;
  if(!key)return;
  title.src='./assets/myths/title-'+key+'.webp';
  title.alt=alt;
  title.hidden=false;
  if(!reduced())title.animate([
    {transform:'translate(-50%,-50%) scale(1.85)',opacity:0},
    {transform:'translate(-50%,-50%) scale(.9)',opacity:1,offset:.52},
    {transform:'translate(-50%,-50%) scale(1.07)',offset:.74},
    {transform:'translate(-50%,-50%) scale(1)'}
  ],360);
}
function mythLock(){
  const theme=machine().theme;
  railSound.cue(theme+'-call',.61);
  const keys=[theme,theme+'-pass',theme+'-back','jackpot','rush','renew','trial','final'];
  for(const key of keys)new Image().src='./assets/myths/title-'+key+'.webp';
}
async function mythOutcome(win){
  const text=mythWords();
  message(machine().theme==='dawn'?'最後の一撃…':'耳を澄ませ…','reach');
  await mythFilm(win?'pass':'fade',()=>{
    if(win)mythTitle(machine().theme+'-pass',text.pass);
    message(win?text.pass:text.fade,win?'hit':'reach');
    railSound.cue(win?'lock':'drain',.52);
  },1120);
  await rest(350);
  mythTitle();
}
async function mythReach(p){
  const theme=machine().theme,text=mythWords(),fx=$('mythFx');
  const full=p.special||p.wasRush;
  if(full)preparePush();
  $('fx').className='fx';
  fx.hidden=false;
  if(theme==='dawn'){
    for(let i=0;i<3;i++){
      fx.children[i].style.visibility='visible';
      railSound.cue('step',.55,.85+i*.27);
      await rest(p.wasRush?185:420);
    }
    for(const ring of fx.children)ring.style.visibility='';
  }else{
    await rest(p.wasRush?640:1160);
    railSound.cue('abyss-call',.5,.77);
  }
  fx.hidden=true;
  reachIntensity('final',.85);
  if(full){
    message(text.sp,'reach');
    reachIntensity('sp',.82);
    await mythFilm(p.wasRush?'trial':'approach',()=>{
      mythTitle(theme,theme==='dawn'?'紅蓮覚醒':'深海共鳴');
      message(text.hint,'reach');
    },p.wasRush?1570:2460);
    mythTitle();
    if(theme==='abyss'){
      await darkCabinet(false);
      playTableMusic(p.wasRush);
    }
    await waitForPush();
  }
  await mythOutcome(p.win&&!p.falseStop);
}
async function mythReturn(rush=false){
  await rest(500);
  message(mythWords().back,'reach');
  railSound.cue(machine().theme+'-call',.72,.8);
  await rest(950);
  playTableMusic(true);
  await mythFilm('pass',()=>{
    mythTitle(machine().theme+'-back',machine().theme==='dawn'?'再臨':'再浮上');
    message(rush?'逆転　◆　RUSH突入':'復活大当り！','hit');
  },1100);
  mythTitle();
}
async function mythTrial(win,last,reversal){
  const text=mythWords();
  preparePush();
  const label=last?'最終決戦':'突入挑戦';
  message(text.trial+(last?'RUSH継続':'RUSH突入'),'reach');
  mythTitle(last?'final':'trial',label);
  await mythFilm('trial',()=>{
    mythTitle();
    railSound.cue(machine().theme+'-call',.44);
  },1420);
  await waitForPush();
  await mythOutcome(win&&!reversal);
  if(reversal)await mythReturn(true);
  if(!last&&!win){
    normalVerdict('local',text.fade,'RUSH突入失敗');
    await rest(2000);
  }
}
async function mythCelebrate(key,caption){
  const cabinet=$('cabinet');
  message(caption,'hit');
  const film={jackpot:'glory',rush:'ascend',renew:'renew'}[key];
  await mythFilm(film,()=>{
    cabinet.classList.add('prism-lit');
    mythTitle(key,{jackpot:'大当り',rush:'RUSH突入',renew:'RUSH継続'}[key]);
  },650);
  mythTitle();
}
