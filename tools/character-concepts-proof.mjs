import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'proofs','character-002');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json'};
const server=http.createServer((req,res)=>{let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400).end('Bad request');return}const file=path.resolve(root,`.${pathname}`);if(!file.startsWith(root+path.sep)){res.writeHead(403).end('Forbidden');return}fs.readFile(file,(error,data)=>{if(error){res.writeHead(404).end('Not found');return}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data)})});
let browser;const failures=[],errors=[];const concepts=[{id:'pip',title:'Pip — the round pebble'},{id:'moss',title:'Moss — the soft pear'},{id:'skip',title:'Skip — the springy comma'}];const frames=[];
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await browser.newPage();await page.setViewport({width:720,height:1280,deviceScaleFactor:1});
  page.on('console',message=>{if(message.type()==='error'){errors.push(message.text());console.error('Browser:',message.text())}});page.on('pageerror',error=>{errors.push(error.message);console.error('Page error:',error.message)});
  await page.goto(`http://127.0.0.1:${server.address().port}/test/character-concepts.html`,{waitUntil:'load'});await page.waitForFunction('window.conceptReady===true',{timeout:30_000});
  for(const concept of concepts){
    for(const view of ['front','face']){
      const values=[];for(let warmup=0;warmup<2;warmup++)await page.evaluate(({id,view})=>window.measureConcept(id,view),{id:concept.id,view});
      for(let sample=0;sample<5;sample++)values.push(await page.evaluate(({id,view})=>window.measureConcept(id,view),{id:concept.id,view}));
      const maxMs=Math.max(...values),meanMs=values.reduce((sum,v)=>sum+v,0)/values.length;
      const metrics=await page.evaluate(()=>window.readConceptMetrics());
      const record={concept:concept.id,view,maxMs,meanMs,...metrics};frames.push(record);
      console.log(`${concept.id} ${view}: max ${maxMs.toFixed(2)} ms/frame, mean ${meanMs.toFixed(2)}; blown ${metrics.blownPercent.toFixed(3)}%; mean luma ${metrics.meanLuma.toFixed(2)}/255`);
      if(metrics.width!==720||metrics.height!==1280)failures.push(`${concept.id}-${view}: expected 720x1280, got ${metrics.width}x${metrics.height}`);
      if(maxMs>700)failures.push(`${concept.id}-${view}: ${maxMs.toFixed(2)} ms/frame exceeds 700 ms`);
      if(metrics.blownPercent>12)failures.push(`${concept.id}-${view}: ${metrics.blownPercent.toFixed(3)}% blown exceeds 12%`);
      await page.evaluate(({id,view})=>window.renderConcept(id,view),{id:concept.id,view});
      await page.screenshot({path:path.join(out,`${concept.id}-${view==='front'?'front':'face-close-up'}.png`),type:'png',fullPage:false,captureBeyondViewport:false});
    }
    const values=[];for(let warmup=0;warmup<2;warmup++)await page.evaluate(id=>window.measureConcept(id,'front',true),concept.id);
    for(let sample=0;sample<5;sample++)values.push(await page.evaluate(id=>window.measureConcept(id,'front',true),concept.id));
    const maxMs=Math.max(...values),meanMs=values.reduce((sum,v)=>sum+v,0)/values.length;
    const metrics=await page.evaluate(()=>window.readConceptMetrics());
    const record={concept:concept.id,view:'silhouette',maxMs,meanMs,...metrics};frames.push(record);
    console.log(`${concept.id} silhouette: max ${maxMs.toFixed(2)} ms/frame; black silhouette ${metrics.darkPixelPercent.toFixed(2)}% of frame`);
    if(metrics.width!==720||metrics.height!==1280)failures.push(`${concept.id}-silhouette: expected 720x1280`);
    if(maxMs>700)failures.push(`${concept.id}-silhouette: ${maxMs.toFixed(2)} ms/frame exceeds 700 ms`);
    if(metrics.blownPercent>12)failures.push(`${concept.id}-silhouette: ${metrics.blownPercent.toFixed(3)}% blown exceeds 12%`);
    if(metrics.darkPixelPercent<1||metrics.darkPixelPercent>28)failures.push(`${concept.id}: filled-black silhouette coverage ${metrics.darkPixelPercent.toFixed(2)}% is outside 1–28% readability band`);
    await page.evaluate(id=>window.renderConcept(id,'front',true),concept.id);
    await page.screenshot({path:path.join(out,`${concept.id}-silhouette.png`),type:'png',fullPage:false,captureBeyondViewport:false});
  }
  if(errors.length)failures.push(`browser errors: ${errors.join(' | ')}`);
  const report={task:'Character 002 appeal-first concept comparison; concept geometry only, not a production character',renderer:'Headless Chromium / SwiftShader, 720x1280, antialias on',concepts:concepts.map(({id,title})=>({id,title})),gates:{maxFrameMs:700,maxBlownPercent:12,silhouetteDarkPixelPercent:[1,28]},frames,failures,environment:{hostname:os.hostname(),platform:os.platform(),arch:os.arch(),node:process.version}};
  fs.writeFileSync(path.join(out,'concept-report.json'),`${JSON.stringify(report,null,2)}\n`);
  fs.writeFileSync(path.join(out,'concept-report.txt'),[
    'Character 002 appeal-first concept proofs (no selected/final character)',
    'All image files are 720x1280; color proofs: front + face close-up; separate filled-black silhouette diagnostic per concept.',
    `Environment: ${os.hostname()} (${os.platform()} ${os.arch()}, Node ${process.version})`,
    ...frames.map(({concept,view,maxMs,meanMs,blownPercent,meanLuma,darkPixelPercent})=>`${concept} ${view}: max=${maxMs.toFixed(2)}ms mean=${meanMs.toFixed(2)}ms blown=${blownPercent.toFixed(3)}% luma=${meanLuma.toFixed(2)}/255${view==='silhouette'?` black-fill=${darkPixelPercent.toFixed(2)}%`:''}`),
    `Gate result: ${failures.length?'FAIL':'PASS'}`,...failures.map(failure=>`- ${failure}`)
  ].join('\n')+'\n');
  if(failures.length)throw new Error(`Concept proof gates failed:\n- ${failures.join('\n- ')}`);
  console.log(`Character 002 concept mode passed. Frames and report: ${out}`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
