import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();await p.setViewport({width:720,height:1280});
p.on('console',m=>console.log('con',m.text()));p.on('pageerror',e=>console.log('err',e.message));
await p.goto('http://localhost:8123/scene.html');await p.waitForFunction('window.ready',{timeout:30000});
let t=Date.now();await p.evaluate('renderFrame(0.6)');await p.screenshot({path:'proof.png'});console.log('frame ms',Date.now()-t);
t=Date.now();for(let i=0;i<3;i++){await p.evaluate('renderFrame(0.6)');await p.screenshot({path:'/tmp/studio/t.png'})}console.log('avg ms',(Date.now()-t)/3);
await b.close();
