// loads a 3D game's simulation (no graphics) into Node from its index.html
const fs=require('fs');
module.exports=function(file){const s=fs.readFileSync(file,'utf8');
  const a=s.indexOf('const ALL_KINDS='),b=s.indexOf("if(typeof module!=='undefined'");
  const pre=s.slice(s.indexOf('const TAU='),s.indexOf('\n',s.indexOf('function RNG'))+1);
  const helpers=[];for(const n of ['clamp','lerp','add','sub','mulS','lerp3','norm','dot','cross','len'])
    {const m=s.match(new RegExp('\\n(?:const '+n+'=|function '+n+'\\()[^\\n]*'));if(m&&!pre.includes(m[0].trim()))helpers.push(m[0])}
  return new Function(pre+helpers.join('\n')+'\n'+s.slice(a,b)+'\nreturn{createGame,previewGame,findSeed,KINDS,ALL_KINDS,BAL,TRAIT};')()}
