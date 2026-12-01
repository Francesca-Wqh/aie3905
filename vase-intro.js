import {VASE_PRESETS,normalizeVase,silhouettePath,clamp,sculptVase,radiusAt,SCULPT_MIN,SCULPT_MAX} from './vase-shape.js';
import {HandGesture} from './hand-gesture.js';
import {createHandInput} from './hand-input.js';

const STORAGE='spring-mountains:vase:v1';
export function initVaseIntro({onShape,onStage,onFocus,pointAt,onRestart}) {
  const $=s=>document.querySelector(s);
  let state=normalizeVase(),history=[],focus=.65,brush=.27,drag=null,transaction=null,handTransaction=false,handBase=null,handStroke=null;
  try{const saved=JSON.parse(localStorage.getItem(STORAGE));if([1,2].includes(saved?.version))state=normalizeVase(saved.shape);}catch{}
  const root=document.createElement('section');root.id='vaseIntro';root.setAttribute('aria-labelledby','vaseIntroTitle');
  root.innerHTML=`
    <div class="vase-intro-top"><span>一 瓶 春 山 <small> · 先 成 器，再 造 境</small></span><span class="vase-step">01 / 选一只瓶</span></div>
    <div class="vase-intro-layout">
      <div class="vase-intro-copy"><p class="vase-eyebrow">把春天，放进自己的瓶子里</p><h1 id="vaseIntroTitle">先选一只瓶，<br>盛下你的春山。</h1><p class="vase-description">取一只素瓷，也可亲手改一改它的轮廓。<br>不必完美，自有你的模样。</p>
        <div class="vase-paths" aria-label="选择制作方式"><button id="chooseVase" aria-pressed="true">选一只喜欢的瓶子</button><button id="editVase" aria-pressed="false">亲手捏一只</button></div>
        <div id="vasePresets" class="vase-presets" aria-label="基础瓶型">${VASE_PRESETS.map(p=>`<button data-vase="${p.id}" aria-pressed="false"><svg viewBox="0 0 100 110" aria-hidden="true"><path d="${silhouettePath({preset:p.id})}"/></svg><span>${p.name}</span></button>`).join('')}</div>
        <p class="vase-preset-note" id="vasePresetNote"></p>
      </div>
      <div class="vase-preview-column"><div id="introVaseSlot"></div><p id="vasePreviewCaption">素青瓷 · 四种轮廓，同一份春意</p></div>
      <div class="vase-intro-controls">
        <div id="vaseChooseHelp"><span class="vase-section-number">一器，一方天地</span><h2>喜欢，就从它开始。</h2><p>选好瓶子后，落笔起山，<br>再拾一枝春色，让花木与屋舍<br>在山水中慢慢生长。</p><p class="vase-small">无需摄像头，也能完成整幅作品。</p></div>
        <div id="vaseEditControls" hidden><span class="vase-section-number">不设部位，自由成器</span><h2>想捏哪里，就从哪里开始。</h2>
          <p class="vase-small">在瓶身任意高度拖动，向外撑开、向内收窄。<br>上下移动换位置，也可用滑杆细调。</p>
          <label class="vase-slider">塑形高度 <output id="heightValue"></output><input id="vaseHeight" type="range" min=".07" max="1.50" step=".01" value=".65"></label>
          <label class="vase-slider">这一圈的宽窄 <output id="widthValue"></output><input id="vaseWidth" type="range" min=".10" max=".85" step=".005" value=".5"></label>
          <label class="vase-slider">影响范围 <output id="brushValue"></output><input id="vaseBrush" type="range" min=".12" max=".48" step=".01" value=".27"></label>
          <div class="vase-edit-actions"><button id="undoVase" disabled>撤回上一步</button><button id="resetVase">恢复这个瓶型</button></div>
          <button id="startVaseCamera" class="vase-camera-button" aria-pressed="false">开启摄像头手势</button>
          <div id="vaseCameraPanel" hidden><video id="vaseCamera" muted playsinline aria-label="仅本机处理的摄像头预览"></video><span id="vaseTracking">等待手部进入画面</span></div>
          <p id="vaseCameraStatus" role="status" aria-live="polite" class="vase-small">摄像头可选，也可以继续拖动。</p><p class="vase-small">画面只在本机识别，不上传或录制。</p>
        </div>
        <button id="confirmVase" class="vase-confirm">就用这只，开始造境 <span aria-hidden="true">→</span></button><p class="vase-small vase-constraint">瓶身自由塑形 · 仅保留小段瓶口与底足，防止捏穿。</p>
      </div>
    </div>
    <div class="vase-intro-bottom"><span>青瓷为器 · 山水为境</span><span>选瓶不需要摄像头 · 手捏也可用鼠标与触屏</span></div>`;
  document.body.append(root);
  const view=$('#vaseView'),home=view.parentNode,anchor=view.nextSibling;
  const overlay=document.createElement('div');overlay.id='vaseSculptPad';overlay.setAttribute('aria-label','在瓶身任意高度向外或向内拖动塑形，也可使用高度与宽窄滑杆');overlay.hidden=true;view.append(overlay);
  const dialog=document.createElement('dialog');dialog.id='vaseRestartDialog';dialog.innerHTML='<form method="dialog"><h2>重新选一只瓶？</h2><p>这会清空当前山水和花材。现有瓶型会保留，供你继续调整。</p><div><button value="cancel" autofocus>保留当前作品</button><button value="confirm">清空并重新选瓶</button></div></form>';document.body.append(dialog);
  const background=[...document.querySelectorAll('body > header,#scene,#vaseDock,.toolbar,#panel,#lead,.bottom-note,#status')];
  const gesture=new HandGesture();
  function save(){try{localStorage.setItem(STORAGE,JSON.stringify({version:2,shape:state}));}catch{}}
  function snapshot(){return normalizeVase(state);}
  function pushHistory(before){if(JSON.stringify(before)===JSON.stringify(state))return;history.push(before);if(history.length>30)history.shift();$('#undoVase').disabled=false;}
  function render(){
    const p=VASE_PRESETS.find(p=>p.id===state.preset);
    root.querySelectorAll('[data-vase]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vase===state.preset)));
    $('#vasePresetNote').textContent=p.note;
    updateControls();
    $('#undoVase').disabled=!history.length;onShape(snapshot());
  }
  function updateControls(){
    $('#vaseHeight').value=focus;$('#heightValue').textContent=`距瓶底 ${Math.round(focus/1.61*100)}%`;
    $('#vaseWidth').value=radiusAt(focus,state);$('#widthValue').textContent=`${Math.round(radiusAt(focus,state)*100)} / 85`;
    $('#vaseBrush').value=brush;$('#brushValue').textContent=brush<.22?'局部细捏':brush>.35?'大片塑形':'柔和过渡';
  }
  function setFocus(next){focus=clamp(next,SCULPT_MIN,SCULPT_MAX);updateControls();onFocus(focus,document.body.dataset.vaseStage==='vase-edit');}
  const camera=createHandInput({video:$('#vaseCamera'),onStatus:message=>{$('#vaseCameraStatus').textContent=message;},onStop:()=>{
    $('#startVaseCamera').textContent='开启摄像头手势';$('#startVaseCamera').setAttribute('aria-pressed','false');$('#vaseCameraPanel').hidden=true;gesture.reset();handTransaction=false;handBase=null;handStroke=null;
  },onFrame:(points,now)=>{
    if(document.body.dataset.vaseStage!=='vase-edit')return;
    const result=gesture.update(points,now);
    if(!result){$('#vaseTracking').textContent='未检测到手 · 瓶型已暂停';handTransaction=false;handBase=null;handStroke=null;return;}
    if(handStroke!==result.stroke){handStroke=result.stroke;handBase=snapshot();handTransaction=false;}
    setFocus(result.height);
    $('#vaseTracking').textContent=`高度 ${Math.round(focus/1.61*100)}% · ${result.stable?'指尖开合调整宽窄，上下移动换位置':'保持片刻，正在定位'}`;
    if(result.stable){
      const before=snapshot(),next=sculptVase(handBase,focus,result.amount,brush);
      if(next.radii.some((r,i)=>Math.abs(r-state.radii[i])>.0001)){
        state=next;if(!handTransaction){pushHistory(before);handTransaction=true;}render();
      }
    }
  }});
  function stopManual(){if(camera.active)camera.stop('已切换到手动调整。需要时可重新开启手势。');gesture.reset();handTransaction=false;handBase=null;handStroke=null;}
  function settle(){if(transaction){pushHistory(transaction);transaction=null;}drag=null;overlay.classList.remove('dragging');}
  function stage(next){
    settle();camera.stop();document.body.dataset.vaseStage=next;
    const creating=next==='creating',editing=next==='vase-edit';
    root.hidden=creating; background.forEach(el=>{el.inert=!creating;});
    if(creating){home.insertBefore(view,anchor);save();}else{$('#introVaseSlot').append(view);$('#panel').hidden=true;$('#setBtn').setAttribute('aria-expanded','false');}
    $('#vaseEditControls').hidden=!editing;$('#vaseChooseHelp').hidden=editing;overlay.hidden=!editing;
    $('#chooseVase').setAttribute('aria-pressed',String(!editing));$('#editVase').setAttribute('aria-pressed',String(editing));
    $('.vase-step').textContent=editing?'01 / 亲手成器':'01 / 选一只瓶';
    $('#confirmVase').innerHTML=editing?'捏好了，开始造境 <span aria-hidden="true">→</span>':'就用这只，开始造境 <span aria-hidden="true">→</span>';
    $('#vasePreviewCaption').textContent=editing?'光圈跟随位置 · 向外撑开，向内收窄':'素青瓷 · 四种轮廓，同一份春意';
    onStage(next);setFocus(focus);
    requestAnimationFrame(()=>creating?$('#drawMode').focus():$(editing?'#editVase':'#chooseVase').focus());
  }
  $('#chooseVase').onclick=()=>stage('vase-choose');$('#editVase').onclick=()=>stage('vase-edit');
  $('#confirmVase').onclick=()=>stage('creating');
  root.querySelectorAll('[data-vase]').forEach(button=>button.onclick=()=>{settle();stopManual();const before=snapshot();state=normalizeVase({preset:button.dataset.vase});pushHistory(before);render();});
  $('#vaseHeight').addEventListener('input',e=>{settle();stopManual();setFocus(Number(e.target.value));});
  $('#vaseBrush').addEventListener('input',e=>{settle();stopManual();brush=Number(e.target.value);updateControls();});
  const widthInput=$('#vaseWidth');
  widthInput.addEventListener('input',()=>{
    stopManual();if(!transaction)transaction=snapshot();
    state=sculptVase(transaction,focus,Number(widthInput.value)-radiusAt(focus,transaction),brush);render();
  });
  widthInput.addEventListener('change',settle);widthInput.addEventListener('blur',settle);
  overlay.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    const hit=pointAt(e.clientX,e.clientY,true);if(!hit)return;
    stopManual();settle();setFocus(hit.y);transaction=snapshot();
    const plane=pointAt(e.clientX,e.clientY,false);
    drag={id:e.pointerId,x:plane.x,offset:hit.y-plane.y,side:plane.x<0?-1:1};
    overlay.setPointerCapture(e.pointerId);overlay.classList.add('dragging');e.preventDefault();
  });
  overlay.addEventListener('pointermove',e=>{
    if(drag){
      if(drag.id!==e.pointerId)return;
      const hit=pointAt(e.clientX,e.clientY,false);if(!hit)return;
      setFocus(hit.y+drag.offset);
      state=sculptVase(state,focus,(hit.x-drag.x)*drag.side,brush);drag.x=hit.x;render();
    }else if(!camera.active){const hit=pointAt(e.clientX,e.clientY,true);if(hit)setFocus(hit.y);}
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])overlay.addEventListener(event,settle);
  $('#undoVase').onclick=()=>{settle();stopManual();if(history.length){state=history.pop();render();}};
  $('#resetVase').onclick=()=>{settle();stopManual();const before=snapshot();state=normalizeVase({preset:state.preset});pushHistory(before);render();};
  $('#startVaseCamera').onclick=()=>{
    if(camera.active){camera.stop();return;}
    settle();gesture.reset();handTransaction=false;handBase=null;handStroke=null;$('#vaseCameraPanel').hidden=false;$('#startVaseCamera').textContent='关闭 / 取消手势';$('#startVaseCamera').setAttribute('aria-pressed','true');
    void camera.start();
  };
  $('#reselectVase').onclick=()=>dialog.showModal();
  dialog.addEventListener('close',()=>{if(dialog.returnValue==='confirm'){onRestart();history=[];render();stage('vase-choose');}});
  const pauseCamera=()=>{settle();if(camera.active)camera.stop('手势已暂停，可重新开启；也可继续拖动。');};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseCamera();});
  window.addEventListener('pagehide',()=>camera.stop());window.addEventListener('blur',pauseCamera);
  render();stage('vase-choose');
  return {getState:()=>snapshot()};
}
