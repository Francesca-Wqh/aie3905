const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const url=process.env.PREVIEW_URL||'http://127.0.0.1:8765';
const output=process.env.QA_DIR||'/private/tmp/spring-vase-qa';fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--enable-webgl','--ignore-gpu-blocklist','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],external=[],modelRequests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(url))external.push(r.url());if(r.url().includes('/mediapipe/'))modelRequests.push(r.url());});
  await page.addInitScript(()=>{
   const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);window.cameraCalls=0;window.cameraStreams=[];
   navigator.mediaDevices.getUserMedia=async options=>{window.cameraCalls++;const stream=await original(options);window.cameraStreams.push(stream);return stream;};
  });
  await page.goto(url);await page.waitForSelector('#vaseIntro');
  assert.equal(await page.getAttribute('body','data-vase-stage'),'vase-choose');assert.equal(await page.evaluate(()=>window.cameraCalls),0);assert.deepEqual(modelRequests,[]);
  assert.equal(await page.evaluate(()=>document.querySelector('.toolbar').inert),true);
  await page.evaluate(()=>{document.querySelector('#scene canvas').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,clientX:200,clientY:200,pointerId:1}));});
  assert.equal(await page.locator('#lead').evaluate(el=>el.classList.contains('fade-out')),false);
  await page.screenshot({path:`${output}/choose-desktop.png`});
  for(const id of ['bamboo','cloud','quiet','spring']){await page.click(`[data-vase="${id}"]`);assert.equal(await page.getAttribute(`[data-vase="${id}"]`,'aria-pressed'),'true');}
  await page.click('#editVase');await page.click('[data-vase="bamboo"]');
  const slider=page.locator('#vaseWidth');
  const original=Number(await slider.inputValue());await slider.fill('0.6');await slider.dispatchEvent('change');assert.ok(Number(await slider.inputValue())>.55);
  await page.click('#undoVase');assert.ok(Math.abs(Number(await slider.inputValue())-original)<.006);
  const pad=await page.locator('#vaseSculptPad').boundingBox();
  await page.mouse.move(pad.x+pad.width*.55,pad.y+pad.height*.56);
  const atPointer=Number(await slider.inputValue());await page.mouse.down();await page.mouse.move(pad.x+pad.width*.68,pad.y+pad.height*.56,{steps:8});await page.mouse.up();assert.ok(Number(await slider.inputValue())>atPointer+.05);
  await page.click('#undoVase');assert.ok(Math.abs(Number(await slider.inputValue())-atPointer)<.006);
  // Multiple arbitrary heights, including the previously locked neck, persist together.
  for(const h of ['0.25','0.7','1.25']){await page.locator('#vaseHeight').fill(h);await slider.fill('0.55');await slider.dispatchEvent('change');assert.ok(Number(await slider.inputValue())>.50);}
  await page.locator('#vaseHeight').fill('0.25');assert.ok(Number(await slider.inputValue())>.50);
  await page.click('#resetVase');await page.locator('#vaseHeight').fill('0.65');assert.ok(Math.abs(Number(await slider.inputValue())-original)<.006);
  await page.locator('#vaseHeight').fill('1.2');await slider.fill('0.45');await slider.dispatchEvent('change');
  await page.screenshot({path:`${output}/edit-desktop.png`});
  await page.click('#confirmVase');assert.equal(await page.getAttribute('body','data-vase-stage'),'creating');assert.equal(await page.locator('#vaseDock').isVisible(),true);
  const saved=await page.evaluate(()=>localStorage.getItem('spring-mountains:vase:v1'));assert.equal(JSON.parse(saved).shape.preset,'bamboo');assert.equal(JSON.parse(saved).version,2);assert.ok(JSON.parse(saved).shape.radii.length>80);
  await page.mouse.move(250,500);await page.mouse.down();await page.mouse.move(580,460,{steps:20});await page.mouse.up();
  assert.equal(await page.locator('#lead').evaluate(el=>el.classList.contains('fade-out')),true);
  await page.click('#demoBtn');await page.waitForTimeout(1200);
  await page.evaluate(async()=>{const a=await import('/app.js?v=vasefree3'),T=await import('/vendor/three.module.min.js');a.selectMaterial('flower');a.placeAt({x:8,z:8},new T.Vector3(.5,2.8,0));});
  assert.notEqual(await page.locator('#count-flower').textContent(),'00');
  await page.click('#clearBtn');assert.equal(await page.locator('#count-flower').textContent(),'00');assert.equal(await page.locator('#vaseDock').isVisible(),true);assert.equal(await page.evaluate(()=>localStorage.getItem('spring-mountains:vase:v1')),saved);
  await page.click('#reselectVase');await page.click('#vaseRestartDialog button[value="cancel"]');assert.equal(await page.getAttribute('body','data-vase-stage'),'creating');
  await page.click('#reselectVase');await page.click('#vaseRestartDialog button[value="confirm"]');await page.waitForFunction(()=>document.body.dataset.vaseStage==='vase-choose');assert.equal(await page.getAttribute('body','data-vase-stage'),'vase-choose');
  await page.reload();await page.waitForSelector('#vaseIntro');assert.equal(await page.getAttribute('[data-vase="bamboo"]','aria-pressed'),'true');
  await page.click('#editVase');await page.locator('#vaseHeight').fill('1.2');assert.ok(Number(await slider.inputValue())>.40);await page.click('#chooseVase');
  console.log('PASS preset path, arbitrary-height mouse shaping, undo/reset, scene gating, drawing, planting, demo, clear, restart and persistence');

  assert.equal(await page.locator('#vaseIntro').count(),1);await page.setViewportSize({width:390,height:844});await page.waitForTimeout(350);await page.screenshot({path:`${output}/choose-mobile.png`});
  assert.equal(await page.evaluate(()=>document.querySelector('#vaseIntro').scrollWidth<=innerWidth),true);
  await page.click('#editVase');await page.locator('#confirmVase').scrollIntoViewIfNeeded();await page.screenshot({path:`${output}/edit-mobile.png`});await page.locator('#vaseIntro').evaluate(el=>el.scrollTop=0);await page.screenshot({path:`${output}/edit-mobile-top.png`});
  assert.equal(await page.evaluate(()=>document.querySelector('#vaseIntro').scrollWidth<=innerWidth),true);
  await page.locator('#vaseSculptPad').scrollIntoViewIfNeeded();await page.waitForTimeout(350);
  const mobilePad=await page.locator('#vaseSculptPad').boundingBox();
  await page.mouse.move(mobilePad.x+mobilePad.width*.55,mobilePad.y+mobilePad.height*.56);
  const mobileWidth=Number(await slider.inputValue());
  await page.mouse.down();await page.mouse.move(mobilePad.x+mobilePad.width*.63,mobilePad.y+mobilePad.height*.56,{steps:6});await page.mouse.up();
  assert.ok(Number(await slider.inputValue())>mobileWidth+.04);
  await page.screenshot({path:`${output}/edit-mobile-sculpt.png`});
  await page.locator('#vaseWidth').focus();const before=Number(await slider.inputValue());await page.keyboard.press('ArrowRight');assert.ok(Number(await slider.inputValue())>before);
  await page.click('#confirmVase');assert.equal(await page.getAttribute('body','data-vase-stage'),'creating');
  console.log('PASS mobile scroll layout and keyboard slider');

  await page.setViewportSize({width:1440,height:1000});await page.reload();await page.click('#editVase');
  // Real bundled WASM/model, synthetic camera only: no access to the user's camera.
  await page.click('#startVaseCamera');await page.waitForFunction(()=>document.querySelector('#vaseCameraStatus').textContent.includes('手势已就绪'),null,{timeout:60000});
  await page.waitForTimeout(1200);assert.ok(modelRequests.some(x=>x.includes('hand_landmarker.task')));assert.equal(await page.evaluate(()=>window.cameraStreams.at(-1).getTracks()[0].readyState),'live');
  await page.screenshot({path:`${output}/camera-ready.png`});await page.click('#confirmVase');assert.equal(await page.evaluate(()=>window.cameraStreams.every(s=>s.getTracks().every(t=>t.readyState==='ended'))),true);
  console.log('PASS real local MediaPipe model + WASM load and inference with synthetic camera; tracks stopped after confirmation');
  await page.click('#reselectVase');await page.click('#vaseRestartDialog button[value="confirm"]');await page.waitForFunction(()=>document.body.dataset.vaseStage==='vase-choose');await page.click('#editVase');await page.click('#startVaseCamera');await page.waitForFunction(()=>document.querySelector('#vaseCameraStatus').textContent.includes('手势已就绪'),null,{timeout:60000});
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));assert.equal(await page.evaluate(()=>window.cameraStreams.every(s=>s.getTracks().every(t=>t.readyState==='ended'))),true);assert.equal(await page.locator('#vaseCameraPanel').isVisible(),false);
  console.log('PASS leaving the active window releases camera tracks');

  const failed=await browser.newPage();failed.on('pageerror',e=>errors.push(e.message));
  await failed.addInitScript(()=>{const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async o=>{window.failedStream=await original(o);return window.failedStream;};});
  await failed.route('**/hand_landmarker.task',route=>route.abort());await failed.goto(url);await failed.click('#editVase');await failed.click('#startVaseCamera');await failed.waitForFunction(()=>window.failedStream?.getTracks().every(t=>t.readyState==='ended'),null,{timeout:60000});assert.equal(await failed.locator('#vaseCameraPanel').isVisible(),false);await failed.click('#confirmVase');assert.equal(await failed.getAttribute('body','data-vase-stage'),'creating');await failed.close();
  console.log('PASS failed model download releases camera and preserves manual fallback');

  const denied=await browser.newPage();denied.on('pageerror',e=>errors.push(e.message));
  await denied.addInitScript(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError');};});
  await denied.goto(url);await denied.click('#editVase');await denied.click('#startVaseCamera');await denied.waitForFunction(()=>document.querySelector('#vaseCameraStatus').textContent.includes('未获得'));
  assert.equal(await denied.locator('#vaseCameraPanel').isVisible(),false);await denied.click('#confirmVase');assert.equal(await denied.getAttribute('body','data-vase-stage'),'creating');await denied.close();
  console.log('PASS camera permission rejection gracefully falls back');

  const migrated=await browser.newPage();migrated.on('pageerror',e=>errors.push(e.message));
  await migrated.addInitScript(()=>localStorage.setItem('spring-mountains:vase:v1',JSON.stringify({version:1,shape:{preset:'cloud',belly:.8,shoulder:-.2}})));
  await migrated.goto(url);await migrated.click('#editVase');await migrated.locator('#vaseHeight').fill('0.53');
  assert.ok(Number(await migrated.locator('#vaseWidth').inputValue())>.65);await migrated.click('#confirmVase');
  assert.equal(await migrated.evaluate(()=>JSON.parse(localStorage.getItem('spring-mountains:vase:v1')).version),2);await migrated.close();
  console.log('PASS original saved shapes migrate to full free-form profiles');

  const late=await browser.newPage();late.on('pageerror',e=>errors.push(e.message));
  await late.addInitScript(()=>{
   navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{window.grantLate=()=>{window.lateStopped=false;resolve({getTracks:()=>[{stop:()=>{window.lateStopped=true;}}]});};});
  });
  await late.goto(url);await late.click('#editVase');await late.click('#startVaseCamera');await late.click('#startVaseCamera');await late.evaluate(()=>window.grantLate());
  await late.waitForFunction(()=>window.lateStopped);assert.equal(await late.locator('#vaseCameraPanel').isVisible(),false);await late.close();
  console.log('PASS cancelled permission request releases a late camera grant');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);console.log('PASS no external network calls or uncaught browser errors');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
