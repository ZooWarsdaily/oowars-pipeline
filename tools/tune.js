// Balance tuner for the three 3D games: node tools/tune.js <index.html> <games per pass> <passes> [exponent] [balance json]
// 8 animals drawn among the 15; each pass measures the win rates, then corrects BAL; prints the last measure (untouched BAL) and the best BAL.
const {fork}=require('child_process'),path=require('path');
if(process.send){process.on('message',({file,from,to,bal})=>{const S=require('./sim-load.js')(file),win={},play={},dur=[];
  for(let g=from;g<to;g++){let x=(g*2654435761+99)>>>0;const r=()=>((x=(x*1103515245+12345)>>>0)/4294967296),ks=S.ALL_KINDS.map(k=>[r(),k]).sort((a,b)=>a[0]-b[0]).slice(0,8).map(q=>q[1]);
    const q=S.previewGame((g*2246822519+7)>>>0,{kinds:ks,bal});for(const k of ks)play[k]=(play[k]||0)+1;if(q.winner)win[q.winner]=(win[q.winner]||0)+1;dur.push(q.dur)}
  process.send({win,play,dur});process.exit(0)});return}
const file=path.resolve(process.argv[2]),N=+process.argv[3],P=+process.argv[4],EX=+(process.argv[5]||.3);let bal=process.argv[6]?JSON.parse(process.argv[6]):require('./sim-load.js')(file).BAL,off=1e6;
const measure=b=>new Promise(ok=>{const W=2,acc={win:{},play:{},dur:[]};let n=0;for(let w=0;w<W;w++){const c=fork(__filename);c.on('message',m=>{for(const k in m.win)acc.win[k]=(acc.win[k]||0)+m.win[k];for(const k in m.play)acc.play[k]=(acc.play[k]||0)+m.play[k];acc.dur.push(...m.dur);if(++n===W)ok(acc)});c.send({file,from:off+Math.floor(N*w/W),to:off+Math.floor(N*(w+1)/W),bal:b})}off+=N});
(async()=>{let best=null;for(let p=0;p<P;p++){const m=await measure(bal),rate={};for(const k in m.play)rate[k]=(m.win[k]||0)/m.play[k]*100;const v=Object.values(rate),spread=Math.max(...v)-Math.min(...v);m.dur.sort((a,b)=>a-b);
  console.log('pass',p+1,'min',Math.min(...v).toFixed(1),'max',Math.max(...v).toFixed(1),'dur p10/50/90',[.1,.5,.9].map(q=>m.dur[m.dur.length*q|0].toFixed(1)).join('/'),'55-68:',(m.dur.filter(d=>d>=55&&d<=68).length/m.dur.length*100).toFixed(0)+'%',JSON.stringify(Object.fromEntries(Object.entries(rate).map(([k,x])=>[k,+x.toFixed(1)]))));
  if(!best||spread<best.spread)best={spread,bal:{...bal}};const nb={};for(const k in bal)nb[k]=+(bal[k]*Math.min(1.12,Math.max(.88,Math.pow(12.5/Math.max(1,rate[k]),EX)))).toFixed(3);bal=nb}
  console.log('BEST spread',best.spread.toFixed(1),JSON.stringify(best.bal))})();
