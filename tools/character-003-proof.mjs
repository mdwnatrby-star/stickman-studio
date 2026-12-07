import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'proofs','character-003');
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
const directions=[{id:'dot',title:'Dot — the curious comma'},{id:'nori',title:'Nori — the soft hill'},{id:'zip',title:'Zip — the bright zigzag'}];
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu']});
  const page=await browser.newPage();await page.setViewport({width:720,height:1280,deviceScaleFactor:1});
  page.on('console',message=>{if(message.type()==='error'){errors.push(message.text());console.error('Browser:',message.text())}});
  page.on('pageerror',error=>{errors.push(error.message);console.error('Page error:',error.message)});
  await page.goto(`http://127.0.0.1:${server.address().port}/test/character-003.html`,{waitUntil:'load'});
  await page.waitForFunction('window.character003Ready===true',{timeout:30000});
  for(const direction of directions){
    for(const view of ['front','face']){
      const samples=[];
      for(let i=0;i<2;i++)await page.evaluate(({id,view})=>window.measureCharacter003(id,view),{id:direction.id,view});
      for(let i=0;i<5;i++)samples.push(await page.evaluate(({id,view})=>window.measureCharacter003(id,view),{id:direction.id,view}));
      const maxMs=Math.max(...samples),meanMs=samples.reduce((a,b)=>a+b,0)/samples.length;
      const metrics=await page.evaluate(()=>window.readCharacter003Metrics());
      const record={direction:direction.id,view,maxMs,meanMs,...metrics};frames.push(record);
      console.log(`${direction.id} ${view}: max ${maxMs.toFixed(2)} ms/frame, mean ${meanMs.toFixed(2)}; blown ${metrics.blownPercent.toFixed(3)}%; mean luma ${metrics.meanLuma.toFixed(2)}/255`);
      if(metrics.width!==720||metrics.height!==1280)failures.push(`${direction.id}-${view}: expected 720x1280, got ${metrics.width}x${metrics.height}`);
      if(maxMs>700)failures.push(`${direction.id}-${view}: ${maxMs.toFixed(2)} ms/frame exceeds 700 ms`);
      if(metrics.blownPercent>12)failures.push(`${direction.id}-${view}: blown pixels ${metrics.blownPercent.toFixed(3)}% exceeds 12%`);
      await page.evaluate(({id,view})=>window.renderCharacter003(id,view),{id:direction.id,view});
      await page.screenshot({path:path.join(out,`${direction.id}-${view==='front'?'front':'face-close-up'}.png`),type:'png',fullPage:false});
    }
    const samples=[];
    for(let i=0;i<2;i++)await page.evaluate(id=>window.measureCharacter003(id,'front',true),direction.id);
    for(let i=0;i<5;i++)samples.push(await page.evaluate(id=>window.measureCharacter003(id,'front',true),direction.id));
    const maxMs=Math.max(...samples),meanMs=samples.reduce((a,b)=>a+b,0)/samples.length;
    const metrics=await page.evaluate(()=>window.readCharacter003Metrics());
    frames.push({direction:direction.id,view:'silhouette',maxMs,meanMs,...metrics});
    console.log(`${direction.id} silhouette: max ${maxMs.toFixed(2)} ms/frame; black fill ${metrics.darkPixelPercent.toFixed(2)}%`);
    if(metrics.width!==720||metrics.height!==1280)failures.push(`${direction.id}-silhouette: expected 720x1280`);
    if(maxMs>700)failures.push(`${direction.id}-silhouette: ${maxMs.toFixed(2)} ms/frame exceeds 700 ms`);
    if(metrics.blownPercent>12)failures.push(`${direction.id}-silhouette: blown pixels ${metrics.blownPercent.toFixed(3)}% exceeds 12%`);
    if(metrics.darkPixelPercent<1||metrics.darkPixelPercent>28)failures.push(`${direction.id}: silhouette fill ${metrics.darkPixelPercent.toFixed(2)}% is outside the 1–28% readability band`);
    await page.evaluate(id=>window.renderCharacter003(id,'front',true),direction.id);
    await page.screenshot({path:path.join(out,`${direction.id}-silhouette.png`),type:'png',fullPage:false});
  }
  if(errors.length)failures.push(`browser errors: ${errors.join(' | ')}`);
  const report={task:'Character 003 foundation redesign; 2D vector-style concept proofs only, no direction selected',brief:'docs/character/003-foundation-brief.md',renderer:'Canvas 2D, flat vector paths, 720x1280',directions,directFrames:frames.filter(frame=>frame.view!=='silhouette').length,frames,gates:{maxFrameMs:700,maxBlownPercent:12,silhouetteDarkPixelPercent:[1,28]},failures,environment:{hostname:os.hostname(),platform:os.platform(),arch:os.arch(),node:process.version}};
  fs.writeFileSync(path.join(out,'proof-report.json'),`${JSON.stringify(report,null,2)}\n`);
  fs.writeFileSync(path.join(out,'proof-report.txt'),[
    'Character 003 foundation redesign — flat 2D vector-style proof (no selected/final character)',
    'Six concept frames: full-body front + face close-up for Dot, Nori, and Zip; three extra filled-black silhouette diagnostics.',
    'All frames are 720x1280. Renderer: browser Canvas 2D, antialiasing, flat paths.',
    `Environment: ${os.hostname()} (${os.platform()} ${os.arch()}, Node ${process.version})`,
    ...frames.map(({direction,view,maxMs,meanMs,blownPercent,meanLuma,darkPixelPercent})=>`${direction} ${view}: max=${maxMs.toFixed(2)}ms mean=${meanMs.toFixed(2)}ms blown=${blownPercent.toFixed(3)}% luma=${meanLuma.toFixed(2)}/255${view==='silhouette'?` black-fill=${darkPixelPercent.toFixed(2)}%`:''}`),
    `Gate result: ${failures.length?'FAIL':'PASS'}`,...failures.map(failure=>`- ${failure}`)
  ].join('\n')+'\n');
  if(failures.length)throw new Error(`Character 003 proof gates failed:\n- ${failures.join('\n- ')}`);
  console.log(`Character 003 concept proof passed. Frames and report: ${out}`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
