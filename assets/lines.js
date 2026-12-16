// Machine and equipment IDs are persisted. Append new entries rather than reordering.
const lines = (() => {
  const machines = [
    {name:'夜光都市', kind:'保留連', color:'#74ebd4', art:'films/express-pass', odds:18,
      detail:'初当たり1/18。特急が普通線に勝てばRUSH突入。', gift:'特急増結', effect:'保留連の2回目以降は配当2倍',
      needs:'R1突破', open:s=>s.bestClear>=1, boost:({spin})=>spin.linked?2:1},
    {name:'暁ノ不死鳥', kind:'復活', theme:'dawn', color:'#ff9860', art:'myths/dawn-home', odds:20,
      detail:'初当たり1/20。赤図柄の配当2倍。復活対応リーチの当選時は復活演出の割合が2倍。', revival:2,
      factor:({red})=>red?2:1, gift:'輪廻の炎', effect:'復活当たりの配当3倍',
      needs:'復活当たりかR2突破', open:s=>s.book.revival||s.bestClear>=2, boost:({spin})=>spin.falseStop&&!spin.wasRush?3:1},
    {name:'深海ノア', kind:'継続', theme:'abyss', color:'#75eaff', art:'myths/abyss-home', odds:18,
      detail:'初当たり1/18。保留上限＋4個。RUSHの右打ち回数＋2回。', stock:4, extra:2,
      gift:'潮の加護', effect:'RUSH中の配当1.5倍', needs:'シナジー完成かR3突破',
      open:s=>s.book.pairs.length>0||s.bestClear>=3, boost:({spin})=>spin.wasRush?1.5:1}
  ];
  const pairs = [
    {name:'赤染め', ids:[8,9], detail:'赤図柄の当たりに追加で×10', factor:({red})=>red?10:1},
    {name:'雷鳴共振', ids:[0,1], detail:'振動予告の当たりに×2・×3・×5のいずれか', factor:({spin})=>spin.vib?(spin.surge||2):1},
    {name:'無限連鎖', ids:[6,7], detail:'RUSH継続ごとに倍率＋0.5。初継続は×1.5', factor:({spin,streak})=>spin.wasRush?1+Math.max(1,streak)*.5:1},
    {name:'虹の奇跡', ids:[10,18], detail:'復活時、発動した配当装備の倍率をもう一度掛ける', factor:({spin,gearRate})=>spin.falseStop&&!spin.wasRush?gearRate:1},
    {name:'保留爆発', ids:[11,12], detail:'当たり判定時の残り保留1個につき倍率＋0.5', factor:({holds})=>1+holds*.5},
    {name:'一撃必殺', ids:[13,17], detail:'初当たり確率が半分。通常時の当たりに×30', factor:({spin})=>spin.wasRush?1:30}
  ];
  const ready=(pair,gear)=>pair.ids.every(id=>gear[id]>0);
  const opened=s=>machines.map(m=>!m.open||m.open(s));
  const record=()=>({pairs:[],revival:false,highest:0,streak:0,wins:0,cleared:[]});
  const goal=round=>1800*3**(round-1);
  const scale=round=>2**(round-1);
  return {machines,pairs,ready,opened,record,goal,scale};
})();
