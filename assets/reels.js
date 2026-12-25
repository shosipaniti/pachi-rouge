// Stops are indices of the middle row. Positive offsets point down the screen.
const reels=(()=>{
  const paths=[[0,0,0],[-1,-1,-1],[1,1,1],[-1,0,1],[1,0,-1]];
  const names=['中段','上段','下段','右下がり','右上がり'];
  const cache=new Map();
  const pick=list=>list[Math.floor(Math.random()*list.length)];
  const at=(strip,i)=>strip[(i+strip.length)%strip.length];
  function layout(code){
    if(cache.has(code))return cache.get(code);
    // Lv.1 adds a physical stop to the left reel, Lv.2 right, Lv.3 center.
    if(code===-1){
      const [left,center,right]=layout(0).strips;
      const legacy={strips:[left,center,right.slice().reverse()]};
      cache.set(code,legacy);
      return legacy;
    }
    const levels=[Math.floor(code/4),code%4];
    const strips=[1,2,4].map((step,lane)=>{
      const strip=Array.from({length:9},(_,i)=>1+(i*step)%9);
      for(const [i,n] of [7,3].entries()){
        if(levels[i]>=[1,3,2][lane])strip.splice((strip.indexOf(n)+2)%strip.length,0,n);
      }
      return strip;
    });
    // Each symbol's weight is the number of ways to select one copy on each reel.
    const weights=[],wins=Array.from({length:10},()=>[]),misses=[];
    for(let n=1;n<=9;n++){
      const count=strips.reduce((w,strip)=>w*strip.filter(d=>d===n).length,1);
      for(let i=0;i<count;i++)weights.push(n);
    }
    // Bucket legal stops once. A single paid line must never display a second
    // accidental win, including the near miss shown before a revival.
    for(let l=0;l<strips[0].length;l++)for(let r=0;r<strips[2].length;r++){
      const pairs=paths.map((_,i)=>i).filter(i=>at(strips[0],l+paths[i][0])===at(strips[2],r+paths[i][2]));
      for(let m=0;m<strips[1].length;m++){
        const stops=[l,m,r];
        if(!pairs.length){misses.push(stops);continue}
        const match=(i,mid)=>at(strips[0],l+paths[i][0])===at(strips[1],mid+paths[i][1]);
        const hits=pairs.filter(i=>match(i,m));
        if(hits.length!==1)continue;
        const line=hits[0],n=at(strips[0],l+paths[line][0]);
        const near=[-1,1].map(d=>(m+d+strips[1].length)%strips[1].length)
          .filter(mid=>!pairs.some(i=>match(i,mid)));
        if(near.length)wins[n].push({stops,line,near});
      }
    }
    const result={strips,weights,wins,misses};
    cache.set(code,result);
    return result;
  }
  function draw(code,reach,win){
    const {weights,wins,misses}=layout(code);
    if(!reach)return {code,stops:pick(misses),line:-1};
    const {stops,line,near}=pick(wins[pick(weights)]);
    const miss=pick(near);
    return {code,line,stops:win?stops:[stops[0],miss,stops[2]],target:stops[1],miss};
  }
  function values(board,row=paths[board.line]||paths[0]){
    const strips=layout(board.code).strips;
    return board.stops.map((stop,i)=>at(strips[i],stop+row[i]));
  }
  // Saves from the single-row game retain the three original symbols.
  function legacy(result){
    const {strips}=layout(0);
    const stops=result.map((n,i)=>strips[i].indexOf(n));
    const board={code:0,stops,line:result[0]===result[2]?0:-1,target:strips[1].indexOf(result[0])};
    // Keep all three saved digits, reversing the right strip only when a
    // newly visible line would otherwise show a win on an old losing spin.
    if(paths.slice(1).some(row=>new Set(values(board,row)).size===1)){
      board.code=-1;
      stops[2]=strips[2].length-1-stops[2];
    }
    return board;
  }
  return {paths,names,layout,draw,values,legacy,at};
})();
