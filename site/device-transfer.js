(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const modal=$("deviceTransferModal"),status=$("transferStatus"),qr=$("transferQr"),qrWrap=$("transferQrWrap"),video=$("transferCamera"),paste=$("transferPaste");
  let pc=null,channel=null,role=null,expires=0,scanStream=null,parts=[],partCount=0,closed=false;
  const MAX_BYTES=24*1024*1024,CHUNK=24000;
  const say=s=>{status.textContent=s;};
  const show=()=>{modal.hidden=false;modal.setAttribute("aria-hidden","false");};
  const hide=()=>{cancel();modal.hidden=true;modal.setAttribute("aria-hidden","true");};
  const stopCamera=()=>{if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null;}video.pause();video.srcObject=null;video.classList.add("hide");};
  const cleanup=()=>{stopCamera();if(channel){channel.close();channel=null;}if(pc){pc.close();pc=null;}qrWrap.classList.add("hide");};
  function cancel(){closed=true;cleanup();role=null;parts=[];partCount=0;paste.value="";say("Transfer cancelled. No source data was deleted.");}
  function fresh(){cleanup();closed=false;role=null;expires=Date.now()+5*60*1000;paste.value="";}
  function expire(){return Date.now()>expires;}
  function showQr(value,hint){qr.src="https://api.qrserver.com/v1/create-qr-code/?size=640x640&margin=12&data="+encodeURIComponent(value);qrWrap.classList.remove("hide");$("transferQrHint").textContent=hint;paste.value=value;}
  function waitIce(peer){return new Promise(resolve=>{if(peer.iceGatheringState==="complete")return resolve();const timer=setTimeout(done,12000);function done(){clearTimeout(timer);peer.removeEventListener("icegatheringstatechange",check);resolve();}function check(){if(peer.iceGatheringState==="complete")done();}peer.addEventListener("icegatheringstatechange",check);});}
  const signalText=()=>JSON.stringify({app:"aimonster-p2p-v1",expires,description:pc.localDescription});
  function peer(){pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}]});pc.onconnectionstatechange=()=>{if(["failed","disconnected"].includes(pc?.connectionState))say("Peer connection failed. Try both devices on a different network.");};}
  function bindChannel(ch){
    channel=ch;channel.binaryType="arraybuffer";
    channel.onopen=()=>{if(role==="send")sendPackage();else say("Secure peer connection established. Receiving migration data…");};
    channel.onmessage=async e=>{
      if(typeof e.data==="string"){try{const m=JSON.parse(e.data);if(m.type==="start"){partCount=m.total;if(!Number.isInteger(partCount)||partCount<1||partCount>1500)throw new Error("Invalid transfer block count");parts=new Array(partCount);say("Receiving "+m.total+" encrypted-channel data blocks…");}else if(m.type==="chunk"){if(!Number.isInteger(m.index)||m.index<0||m.index>=partCount||typeof m.data!=="string")throw new Error("Invalid transfer block");parts[m.index]=m.data;}else if(m.type==="end"){if(parts.some(x=>typeof x!=="string"))throw new Error("Transfer is incomplete");const joined=parts.join("");const raw=decodeURIComponent(escape(atob(joined)));if(raw.length>MAX_BYTES)throw new Error("Migration package is too large");const pack=JSON.parse(raw);say("Importing browser data and local Router configuration…");await window.MonsterApi.importDeviceMigration(pack);}else if(m.type==="complete"){say("Migration imported successfully on the new device.");window.MonsterNotifications?.notify("transfer","Migration complete","Your chats, models and browser data were imported.");}else if(m.type==="error")say(m.message);}catch(err){say("Transfer error: "+err.message);}}else{ /* payload blocks are sent as base64 text to keep cross-browser framing deterministic */ }
    };
  }
  async function sendPackage(){
    try{
      say("Collecting browser and local Router data…");
      const pack=await window.MonsterApi.exportDeviceMigration();
      const raw=JSON.stringify(pack);if(raw.length>MAX_BYTES)throw new Error("Migration package exceeds 24 MB");
      const encoded=btoa(unescape(encodeURIComponent(raw))),chunks=[];for(let i=0;i<encoded.length;i+=CHUNK)chunks.push(encoded.slice(i,i+CHUNK));
      channel.send(JSON.stringify({type:"start",total:chunks.length}));
      for(let i=0;i<chunks.length;i++){if(closed||expire())throw new Error("The five-minute transfer session expired");while(channel.bufferedAmount>256*1024)await new Promise(r=>setTimeout(r,40));channel.send(JSON.stringify({type:"chunk",index:i,data:chunks[i]}));}
      channel.send(JSON.stringify({type:"end"}));say("All data sent. Waiting for the new device to finish importing…");
    }catch(error){say("Could not send migration: "+error.message);}
  }
  window.addEventListener("aimonster:migration-imported",()=>{try{channel?.send(JSON.stringify({type:"complete"}));}catch{}});
  $("transferSend").addEventListener("click",async()=>{
    fresh();role="send";expires=Date.now()+5*60*1000;peer();bindChannel(pc.createDataChannel("aimonster-migration",{ordered:true}));
    const offer=await pc.createOffer();await pc.setLocalDescription(offer);await waitIce(pc);
    showQr(signalText(),"Scan this offer QR on the new device. It expires in five minutes.");
    say("Offer ready. On the new device choose “This is the new device” and scan this QR.");
  });
  async function acceptOffer(text){
    if(expire())throw new Error("This QR code has expired");
    const signal=JSON.parse(text);if(signal.app!=="aimonster-p2p-v1"||signal.expires<Date.now()||signal.description?.type!=="offer")throw new Error("Invalid or expired offer QR");
    fresh();role="receive";expires=signal.expires;peer();
    pc.ondatachannel=e=>bindChannel(e.channel);
    await pc.setRemoteDescription(signal.description);const answer=await pc.createAnswer();await pc.setLocalDescription(answer);await waitIce(pc);
    showQr(signalText(),"Show this answer QR to the old device and scan it there.");
    say("Answer ready. Show this QR to the old device; it must scan it to finish pairing.");
  }
  async function acceptAnswer(text){
    if(role!=="send"||expire())throw new Error("No active transfer offer, or it has expired");
    const signal=JSON.parse(text);if(signal.app!=="aimonster-p2p-v1"||signal.expires<Date.now()||signal.description?.type!=="answer")throw new Error("Invalid or expired answer QR");
    await pc.setRemoteDescription(signal.description);say("Pairing complete. Waiting for secure channel…");
  }
  $("transferReceive").addEventListener("click",()=>{fresh();role="receive";say("Scan the old device's offer QR or paste its contents below.");});
  $("transferApplyPaste").addEventListener("click",async()=>{try{const value=paste.value.trim();if(!value)throw new Error("Paste a QR payload first");const parsed=JSON.parse(value);if(parsed.description?.type==="offer")await acceptOffer(value);else if(parsed.description?.type==="answer")await acceptAnswer(value);else throw new Error("This is not an AI Monster transfer QR");}catch(error){say(error.message);}});
  $("transferCameraStart").addEventListener("click",async()=>{
    try{if(!("BarcodeDetector"in window))throw new Error("QR camera scanning is not supported in this browser. Paste the QR text instead.");const detector=new BarcodeDetector({formats:["qr_code"]});scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});video.srcObject=scanStream;video.classList.remove("hide");await video.play();const scan=async()=>{if(!scanStream||closed)return;try{const codes=await detector.detect(video);if(codes[0]?.rawValue){paste.value=codes[0].rawValue;stopCamera();$("transferApplyPaste").click();return;}}catch{}requestAnimationFrame(scan);};scan();}catch(error){say(error.message);}
  });
  $("deviceTransferOpen").addEventListener("click",()=>{show();fresh();});
  $("deviceTransferClose").addEventListener("click",hide);$("transferCancel").addEventListener("click",cancel);
  modal.addEventListener("click",e=>{if(e.target===modal)hide();});
  window.addEventListener("beforeunload",cleanup);
})();
