// Self-hosted MediaPipe assets are loaded only after an explicit user action.
const ASSETS = new URL('./vendor/mediapipe/',import.meta.url);
const timeout=(promise,ms,message)=>{
  let timer; return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(new Error(message),{name:'HandInputTimeout'})),ms);})]).finally(()=>clearTimeout(timer));
};
export function createHandInput({video,onFrame,onStatus,onStop}) {
  let generation=0,stream=null,solver=null,frame=0,running=false,starting=false;
  const stale=id=>id!==generation;
  function stop(message='手势已关闭，可继续拖动调整。') {
    generation++;running=false;starting=false;cancelAnimationFrame(frame);
    stream?.getTracks().forEach(t=>t.stop());stream=null;
    video.pause();video.srcObject=null;solver?.close();solver=null;
    onFrame(null,performance.now());onStatus(message);onStop?.();
  }
  async function start() {
    if(running||starting)return;
    if(!globalThis.isSecureContext||!navigator.mediaDevices?.getUserMedia){onStatus('摄像头需要 HTTPS 或 localhost。仍可用鼠标、触屏或滑杆。');onStop?.();return;}
    const id=++generation;starting=true;onStatus('正在请求摄像头权限，可随时取消…');
    try {
      // A late permission grant after cancellation must never leave a live track.
      const request=navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:20,max:30}}});
      request.then(s=>{if(stale(id))s.getTracks().forEach(t=>t.stop());},()=>{});
      const media=await timeout(request,30000,'摄像头等待超时，请重试或继续拖动。');
      if(stale(id)){media.getTracks().forEach(t=>t.stop());return;}
      stream=media;video.srcObject=media;
      media.getVideoTracks()[0]?.addEventListener('ended',()=>{if(!stale(id))stop('摄像头已断开，可继续拖动调整。');});
      await timeout(video.play(),10000,'摄像头画面无法播放，可继续拖动。');
      if(stale(id))return;
      onStatus('正在加载本地手势模型，首次可能需要一些时间…');
      const loading=(async()=>{
        const {FilesetResolver,HandLandmarker}=await import(new URL('vision_bundle.mjs',ASSETS).href);
        if(stale(id))return null;
        const files=await FilesetResolver.forVisionTasks(new URL('wasm',ASSETS).href);
        if(stale(id))return null;
        const model=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('hand_landmarker.task',ASSETS).href,delegate:'CPU'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.65,minHandPresenceConfidence:.65,minTrackingConfidence:.65});
        if(stale(id)){model.close();return null;}return model;
      })();
      const model=await timeout(loading,45000,'模型加载超时，已切回拖动。');
      if(stale(id)){model?.close();return;}
      solver=model;running=true;starting=false;onStatus('手势已就绪：上下移动选任意高度，停稳后指尖开合调宽窄。');
      let last=-Infinity,videoTime=-1,lastFresh=performance.now();
      function tick(now) {
        if(stale(id)||!running)return;
        try {
          if(video.readyState>=2&&video.currentTime!==videoTime&&now-last>=60){
            videoTime=video.currentTime;last=now;lastFresh=now;
            const result=solver.detectForVideo(video,now);
            onFrame(result.landmarks?.[0]??null,now);
          }else if(now-lastFresh>250){onFrame(null,now);lastFresh=now;}
        }catch(error){console.warn('手势识别停止',error);stop('识别暂时不可用，已切回拖动。');return;}
        frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    }catch(error){if(!stale(id)){console.warn('摄像头启动失败',error);stop(error.name==='NotAllowedError'?'未获得摄像头权限，可继续拖动或直接选瓶。':error.name==='NotFoundError'?'没有找到摄像头，可继续拖动或直接选瓶。':error.name==='HandInputTimeout'?error.message:error.name==='NotReadableError'?'摄像头被占用或无法读取，可继续拖动。':'手势模型暂时不可用，可继续拖动或直接选瓶。');}}
  }
  return {start,stop,get active(){return running||starting;}};
}
