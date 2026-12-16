// Only presentation lives here. Every cue follows the saved spin or RUSH judgment.
const mythImages=new Map();
const mythScripts={
  dawn:{sign:'火の粉が舞う',lock:'炎の羽根が集まる',rush:'不死鳥乱舞',sp:'三重の封印を破れ',hint:'最後の一枚を燃やせ',trial:'封印を破れば',pass:'封印突破',fade:'炎が消えた…',back:'灰の中に火種が…'},
  abyss:{sign:'遠くで鯨の声がする',lock:'海底からの反響',rush:'深海遊泳',sp:'巨鯨の歌を探せ',hint:'深海に呼びかけろ',trial:'巨鯨が応えれば',pass:'巨鯨が応えた',fade:'反響が途絶えた…',back:'もう一度、鯨の声が…'}
};
function mythWords(){return mythScripts[machine().theme]}
// Cosmetic choices never consume the draw RNG. Each stage tracks how often it
// has shown each story so that quick reaches cannot exhaust the SP rotation.
const mythRoutes={
  dawn:[null,'eclipse','twins'],
  abyss:[null,'school','pearl']
};
const mythStories={
  eclipse:{title:'皆既日蝕',sign:'太陽に影が差す',lock:'日蝕が始まる',goal:'太陽を取り戻せ',trial:'太陽が戻れば',hold:'夜明けまで…',pass:'旭日再燃',fade:'闇に包まれた…'},
  twins:{title:'双鳳乱舞',sign:'蒼い羽根が舞う',lock:'紅と蒼の不死鳥',goal:'二羽の翼を重ねろ',trial:'二羽が重なれば',hold:'二羽の軌道が交わる…',pass:'双翼合翔',fade:'二羽は離れた…'},
  school:{title:'星海魚群',sign:'光る魚群が横切る',lock:'魚群の先に巨大な影',goal:'魚群を追う巨鯨を探せ',trial:'巨鯨が迫れば',hold:'海の奥から何かが…',pass:'大回遊',fade:'魚群が散った…'},
  pearl:{title:'深海秘宝',sign:'海底に眠る大貝',lock:'貝の隙間から光が漏れる',goal:'大貝から虹の真珠を取り出せ',trial:'真珠が浮かべば',hold:'貝が震えている…',pass:'虹珠出現',fade:'貝が閉じた…'}
};
function nextMythRoute(stage){
  const routes=mythRoutes[machine().theme];
  const history=s.mythHistory??={};
  const counts=history[stage]??=routes.map(()=>0);
  const options=routes.map((_,i)=>i).filter(i=>i!==history.previousIndex);
  const min=Math.min(...options.map(i=>counts[i]));
  let choices=options.filter(i=>counts[i]===min);
  // Introduce a new story the first time this stage appears.
  if(counts.every(n=>!n))choices=choices.filter(i=>i!==0);
  const index=crypto.getRandomValues(new Uint8Array(1))[0]%choices.length;
  history.previousIndex=choices[index];
  counts[history.previousIndex]++;
  return routes[history.previousIndex];
}
function storyFilm(route,part,cue,at){
  const duration={sign:1250,approach:3000,rise:2000,sink:2000};
  return playFilm(machine().theme+'-'+route+'-'+part,duration[part],cue,at);
}
async function mythSign(route){
  if(route)await storyFilm(route,'sign');
  else await mythFilm('sign');
}
// The cabinet cap, touch target and space key all use the same timed input.
async function twinBurst(){
  const cabinet=$('cabinet'),cap=$('pushCap'),target=$('screenPush');
  const buttons=[cap,target],labels=buttons.map(b=>b.getAttribute('aria-label'));
  const title=$('mythTitle');
  let count=0;
  function tap(){
    const level=Math.min(count++,7);
    railSound.cue('step',.52,.88*2**(level/10),level%2?.32:-.32);
    cabinet.style.setProperty('--flare',String(.24+.095*level));
    if(!reduced()){
      target.animate([{scale:'.81'},{scale:'1.12'},{scale:'1'}],190);
      title.animate([{filter:'brightness(2.1)'},{filter:'brightness(1)'}],240);
    }
  }
  try{
    cabinet.classList.add('twin-burst');
    mythTitle('burst','連打！');
    message('PUSH連打　◆　自動進行','reach');
    cap.firstElementChild.src='./assets/cutins/relay-ready.webp?v=8';
    for(const button of buttons){
      button.setAttribute('aria-label','PUSH連打');
      button.addEventListener('click',tap);
      button.disabled=false;
    }
    railSound.cue('prompt',.67);
    await rest(2500);
  }finally{
    buttons.forEach((button,i)=>{
      button.disabled=true;
      button.removeEventListener('click',tap);
      button.setAttribute('aria-label',labels[i]);
    });
    cap.firstElementChild.src='./assets/cutins/relay-rest.webp?v=8';
    cabinet.classList.remove('twin-burst');
    cabinet.style.removeProperty('--flare');
    mythTitle();
  }
}
async function eclipseCountdown(){
  message('日蝕が終わるまで','reach');
  const limited=reduced();
  for(let n=3;n>=0;n--){
    showCountdown(n,limited);
    railSound.cue(n?'stop':'lock',.58,1.22-.12*n);
    await rest(n?480:325);
  }
  $('countdown').textContent='';
}
async function shoalEcho(){
  const fx=$('mythFx');
  fx.hidden=false;
  message('巨鯨の鼓動に耳を澄ませ','reach');
  for(const pitch of [.74,.9,1.12]){
    railSound.cue('heartbeat',.61,pitch);
    await rest(405);
  }
  fx.hidden=true;
}
async function storyScene(route,win,stage){
  const text=mythStories[route];
  const trial=stage==='entry'||stage==='last';
  const titles=[route,route+'-rise'];
  if(route==='twins')titles.push('burst');
  for(const key of titles)new Image().src='./assets/myths/title-'+key+'.webp';
  if(route==='pearl')preparePush();
  reachIntensity('sp',.82);
  if(trial){
    const last=stage==='last';
    mythTitle(last?'final':'trial',last?'最終決戦':'突入挑戦');
    message(text.trial+(last?'RUSH継続':'RUSH突入'),'reach');
  }else message(text.goal,'reach');
  await storyFilm(route,'approach',()=>{
    mythTitle(route,text.title);
    message(text.goal,'reach');
  },1450);
  mythTitle();
  reachIntensity('final',.93);
  if(route==='twins')await twinBurst();
  else if(route==='eclipse')await eclipseCountdown();
  else if(route==='school')await shoalEcho();
  else await waitForPush();
  await storyResult(route,win);
}
async function storyResult(route,win){
  const text=mythStories[route];
  message(text.hold,'reach');
  await storyFilm(route,win?'rise':'sink',()=>{
    if(win)mythTitle(route+'-rise',text.pass);
    message(win?text.pass:text.fade,win?'hit':'reach');
    railSound.cue(win?'lock':'drain',.54);
  },1110);
  await rest(420);
  mythTitle();
}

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
  const route=p.mythRoute;
  $('fx').className='fx';
  if(route){
    const win=p.win&&!p.falseStop;
    if(full)return storyScene(route,win,p.wasRush?'rush':'sp');
    if(!p.express&&p.show?.preview!=='prism')await storyFilm(route,'sign');
    else await rest(580);
    reachIntensity('final',.85);
    return storyResult(route,win);
  }
  if(full)preparePush();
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
  const stage=last?'last':'entry',route=nextMythRoute(stage);
  const text=route?mythStories[route]:mythWords();
  if(route)await storyScene(route,win&&!reversal,stage);
  else await classicTrial(win&&!reversal,last);
  if(reversal)await mythReturn(true);
  if(!last&&!win){
    normalVerdict('local',text.fade,'RUSH突入失敗');
    await rest(2000);
  }
}
async function classicTrial(win,last){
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
  await mythOutcome(win);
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
