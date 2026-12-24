// still pictures of a 3D game: node tools/stills.js <game dir> <seed> <theme> <out.png> t1,t2,…   (contact sheet, 1 row of up to 8)
const {chromium}=require('/opt/npm-tools/node_modules/playwright'),fs=require('fs'),http=require('http'),path=require('path'),{execFileSync}=require('child_process');
const DIR=path.resolve(process.argv[2]),ts=process.argv[6].split(',').map(Number);
const s=http.createServer((q,r)=>{const f=path.join(DIR,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200);fs.createReadStream(f).pipe(r)}).listen(0,async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:600,height:1000}});
  p.on('pageerror',e=>console.log('PAGE ERROR',e.message));await p.route(/googleapis|gstatic/,r=>r.abort());await p.goto('http://localhost:'+s.address().port+'/index.html?rs=0.5'+(process.env.ROSTER?'&roster='+process.env.ROSTER:''));await p.waitForTimeout(1500);
  await p.evaluate(([sd,t])=>{HP.start(sd,t)},[+process.argv[3],process.argv[4]]);let n=0,k=0;const fs_=[];
  for(const t of ts){const want=Math.round(t*60);const d=await p.evaluate(m=>{for(let i=0;i<m-1;i++)HP.step();HP.frame();return document.getElementById('cv').toDataURL('image/jpeg',.9)},want-n);n=want;const f=process.argv[5]+'.'+(k++)+'.jpg';fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'));fs_.push(f)}
  execFileSync('ffmpeg',['-v','error','-y',...fs_.flatMap(f=>['-i',f]),'-filter_complex',fs_.map((_,i)=>`[${i}]scale=250:-1[a${i}]`).join(';')+';'+fs_.map((_,i)=>`[a${i}]`).join('')+`hstack=inputs=${fs_.length}`,process.argv[5]]);
  fs_.forEach(f=>fs.unlinkSync(f));await b.close();s.close()});
