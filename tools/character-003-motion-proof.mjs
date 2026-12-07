import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'proofs','character-003','poses');
fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8'};
const server=http.createServer((req,res)=>{
  let pathname;
  try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400).end('Bad request');return}
  const file=path.resolve(root,`.${pathname}`);
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end('Forbidden');return}
  fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end('Not found');return}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data)});
});
let browser;
const failures=[],errors=[],frames=[];
const directions=['dot','nori','zip'];
const poses=['walk','point','sit'];
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu']});
  const page=await browser.newPage();await page.setViewport({width:720,height:1280,deviceScaleFactor:1});
  page.on('console',message=>{if(message.type()==='error'){errors.push(message.text());console.error('Browser:',message.text())}});
  page.on('pageerror',error=>{errors.push(error.message);console.error('Page error:',error.message)});
  await page.goto(`http://127.0.0.1:${server.address().port}/test/character-003.html`,{waitUntil:'load'});
  await page.waitForFunction('window.character003Ready===true',{timeout:30000});
  for(const id of directions){
    for(const pose of poses){
      const samples=[];
      for(let i=0;i<2;i++)await page.evaluate(({id,pose})=>window.measureCharacter003Pose(id,pose),{id,pose});
      for(let i=0;i<5;i++)samples.push(await page.evaluate(({id,pose})=>window.measureCharacter003Pose(id,pose),{id,pose}));
      const maxMs=Math.max(...samples),meanMs=samples.reduce((a,b)=>a+b,0)/samples.length;
      const metrics=await page.evaluate(()=>window.readCharacter003Metrics());
      const record={direction:id,pose,maxMs,meanMs,...metrics};frames.push(record);
      console.log(`${id} ${pose}: max ${maxMs.toFixed(2)} ms/frame, mean ${meanMs.toFixed(2)}; blown ${metrics.blownPercent.toFixed(3)}%; mean luma ${metrics.meanLuma.toFixed(2)}/255`);
      if(metrics.width!==720||metrics.height!==1280)failures.push(`${id}-${pose}: expected 720x1280, got ${metrics.width}x${metrics.height}`);
      if(maxMs>700)failures.push(`${id}-${pose}: ${maxMs.toFixed(2)} ms/frame exceeds 700 ms`);
      if(metrics.blownPercent>12)failures.push(`${id}-${pose}: blown pixels ${metrics.blownPercent.toFixed(3)}% exceeds 12%`);
      await page.evaluate(({id,pose})=>window.renderCharacter003Pose(id,pose),{id,pose});
      await page.screenshot({path:path.join(out,`${id}-${pose}.png`),type:'png',fullPage:false});
    }
  }
  if(errors.length)failures.push(`browser errors: ${errors.join(' | ')}`);
  const report={task:'Character 003 motion-readiness proofs; 2D one-contour drawings, no final direction selected',renderer:'Canvas 2D, flat vector paths, 720x1280',directions,poses,frameCount:frames.length,frames,gates:{maxFrameMs:700,maxBlownPercent:12},failures,environment:{hostname:os.hostname(),platform:os.platform(),arch:os.arch(),node:process.version}};
  fs.writeFileSync(path.join(out,'motion-proof-report.json'),`${JSON.stringify(report,null,2)}\n`);
  fs.writeFileSync(path.join(out,'motion-proof-report.txt'),[
    'Character 003 motion-readiness proofs (local Canvas 2D measurements)',
    'Nine frames total: walk, point, and sit for Dot, Nori, and Zip. All are 720x1280 on the same background.',
    'Each pose is one closed outside Path2D using the same character palette, outline, face, and hair logic; no rig parts or primitive geometry.',
    `Environment: ${os.hostname()} (${os.platform()} ${os.arch()}, Node ${process.version})`,
    ...frames.map(({direction,pose,maxMs,meanMs,blownPercent,meanLuma})=>`${direction} ${pose}: max=${maxMs.toFixed(2)}ms mean=${meanMs.toFixed(2)}ms blown=${blownPercent.toFixed(3)}% luma=${meanLuma.toFixed(2)}/255`),
    `Gate result: ${failures.length?'FAIL':'PASS'}`,...failures.map(failure=>`- ${failure}`)
  ].join('\n')+'\n');
  if(failures.length)throw new Error(`Character 003 motion proof gates failed:\n- ${failures.join('\n- ')}`);
  console.log(`Character 003 motion proof passed. Nine frames and report: ${out}`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
