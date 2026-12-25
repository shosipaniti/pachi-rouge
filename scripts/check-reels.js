// Run with node scripts/check-reels.js from any directory.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const reels=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/reels.js'),'utf8')+'\nreels');
function winners(code,stops){
  const hits=[];
  reels.paths.forEach((row,i)=>{
    if(new Set(reels.values({code,stops},row)).size===1)hits.push(i);
  });
  return hits;
}
let tested=0;
for(let code=0;code<16;code++){
  const {weights,wins,misses}=reels.layout(code);
  assert.equal(weights.length,7+2**Math.floor(code/4)+2**(code%4));
  for(const stops of misses){
    assert.deepEqual(winners(code,stops),[]);
    tested++;
  }
  for(let n=1;n<=9;n++){
    assert.equal(new Set(wins[n].map(x=>x.line)).size,5);
    for(const {line,stops,near} of wins[n]){
      assert.deepEqual(winners(code,stops),[line]);
      assert.equal(reels.values({code,line,stops})[0],n);
      tested++;
      for(const m of near){
        assert.deepEqual(winners(code,[stops[0],m,stops[2]]),[]);
        tested++;
      }
    }
  }
}
for(let l=1;l<=9;l++)for(let m=1;m<=9;m++)for(let r=1;r<=9;r++){
  const board=reels.legacy([l,m,r]);
  assert.deepEqual(Array.from(reels.values(board)),[l,m,r]);
  assert.deepEqual(winners(board.code,board.stops),l===m&&m===r?[0]:[]);
}
console.log('PASS',tested,'stops across 16 equipment configurations and all 729 legacy results');
