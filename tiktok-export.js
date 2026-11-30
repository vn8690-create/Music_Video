'use strict';
/*
 * NVS 5.10 TikTok export clock.
 * MediaRecorder is still a real-time browser encoder. We disable automatic
 * canvas capture and request frames from the same AudioContext timeline used
 * by the audio source, rather than letting the browser sample the canvas on
 * its own schedule.
 */
(function(){
  const TARGET_FPS=30;
  function capture(canvas,fps=TARGET_FPS){
    const stream=canvas.captureStream(0);
    const track=stream.getVideoTracks()[0];
    if(!track||typeof track.requestFrame!=='function'){
      stream.getTracks().forEach(t=>t.stop());
      throw new Error('Safari không hỗ trợ điều khiển frame xuất. Hãy cập nhật iOS/Safari.');
    }
    stream.__nvsFrameTrack=track;
    stream.__nvsTargetFps=fps;
    return stream;
  }
  function cancel(r){
    if(r&&r.exportTimer){clearTimeout(r.exportTimer);r.exportTimer=0;}
  }
  function tick(){
    const r=window.run;
    if(!r||r.stopping||r.paused)return;
    if(r.mode!=='record'){
      const t=window.currentTime();
      window.position=t;
      window.drawFrame(t);
      window.updateClock(t);
      if(t>=window.buf.duration-.015){window.stop(true);return;}
      window.raf=requestAnimationFrame(tick);
      return;
    }
    const fps=r.stream?.__nvsTargetFps||TARGET_FPS;
    const frameMs=1000/fps;
    const step=()=>{
      if(window.run!==r||r.stopping||r.paused)return;
      const t=window.currentTime();
      window.position=t;
      window.drawFrame(t);
      try{r.stream.__nvsFrameTrack.requestFrame();}
      catch(e){window.saveInterruptedExport(r,'Không thể gửi frame tới bộ mã hóa: '+e.message);return;}
      window.updateClock(t);
      if(t>=window.buf.duration-.015){window.stop(true);return;}
      // Schedule from the audio clock. Never render duplicate catch-up frames:
      // the next frame always represents the current musical timestamp.
      const elapsed=(window.currentTime()-r.offset)*1000;
      const nextBoundary=(Math.floor(elapsed/frameMs)+1)*frameMs;
      const delay=Math.max(1,nextBoundary-elapsed);
      r.exportTimer=setTimeout(step,delay);
    };
    step();
  }
  window.NVSTikTokExport={capture,cancel,targetFps:TARGET_FPS};
  // Replace the rAF playback loop with an audio-clocked loop. Preview remains
  // rAF-driven; recording uses explicit requestFrame() at 30 fps.
  window.tick=tick;
  const originalPause=window.pauseExport;
  window.pauseExport=function(reason){
    if(window.run?.mode==='record')cancel(window.run);
    return originalPause.call(this,reason);
  };
  const originalStop=window.stop;
  window.stop=function(save=false,error=''){
    if(window.run?.mode==='record')cancel(window.run);
    return originalStop.call(this,save,error);
  };
  const originalFinish=window.finishRecording;
  window.finishRecording=function(r,save){
    cancel(r);
    return originalFinish.call(this,r,save);
  };
  const originalResume=window.resumeExport;
  window.resumeExport=async function(manual=false){
    const result=await originalResume.call(this,manual);
    if(window.run?.mode==='record'&&!window.run.paused&&!window.run.stopping){
      cancel(window.run);
      tick();
    }
    return result;
  };
})();
