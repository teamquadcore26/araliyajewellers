import { config } from './config.js';
import { h, readStore, writeStore } from './ui.js';

const accepted=new Set(['image/jpeg','image/png','image/webp']);
const maxFiles=4;
let turnstileReady;

function challengeScript(){
  return turnstileReady??=new Promise((resolve,reject)=>{
    if(window.turnstile){resolve(window.turnstile);return;}
    const script=document.createElement('script');
    script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async=true;
    script.onload=()=>window.turnstile?resolve(window.turnstile):reject(new Error('Security check did not load.'));
    script.onerror=()=>reject(new Error('Security check did not load.'));
    document.head.append(script);
  });
}

function statusAt(element,text,state=''){
  element.textContent=text;element.dataset.state=state;
}

function prepareUpload(form){
  const input=form.querySelector('[data-upload]');
  if(!input)return {files:[]};
  const list=form.querySelector('[data-upload-list]'), note=form.querySelector('[data-upload-status]'), area=input.closest('.upload-area');
  const state={files:[]};
  const add=entries=>{
    const rejected=[];
    for(const file of entries){
      if(state.files.length>=maxFiles){rejected.push('You can choose up to four photos.');break;}
      if(!accepted.has(file.type)||file.size>12*1024*1024||file.size===0){rejected.push('Choose a JPG, PNG or WebP image up to 12 MB.');continue;}
      if(state.files.some(item=>item.file.name===file.name&&item.file.size===file.size))continue;
      state.files.push({file,url:URL.createObjectURL(file)});
    }
    render();
    statusAt(note,rejected[0]||state.files.length+' photo'+(state.files.length===1?'':'s')+' selected.',rejected.length?'error':'');
  };
  const remove=i=>{
    URL.revokeObjectURL(state.files[i].url);state.files.splice(i,1);
    render();statusAt(note,state.files.length+' photo'+(state.files.length===1?'':'s')+' selected.');
  };
  const render=()=>{
    list.innerHTML=state.files.map(({file,url},i)=>`<div class="upload-item"><img alt="Selected inspiration photo ${i+1}" src="${h(url)}" width="86" height="66"><button type="button" aria-label="Remove photo ${i+1}" data-remove-upload="${i}" title="${h(file.name)}">Remove</button></div>`).join('');
  };
  input.addEventListener('change',()=>{add(input.files);input.value='';});
  area.addEventListener('dragover',e=>{e.preventDefault();area.dataset.drag='true';});
  area.addEventListener('dragleave',()=>delete area.dataset.drag);
  area.addEventListener('drop',e=>{e.preventDefault();delete area.dataset.drag;add(e.dataTransfer.files);});
  list.addEventListener('click',e=>{
    const b=e.target.closest('[data-remove-upload]');
    if(b){remove(Number(b.dataset.removeUpload));(list.querySelector('button')||input).focus();}
  });
  state.clear=()=>{
    for(const {url} of state.files)URL.revokeObjectURL(url);
    state.files.length=0;render();statusAt(note,'');
  };
  return state;
}

async function optimisePhoto(source){
  const bitmap=await createImageBitmap(source);
  const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.82));
  if(!blob||blob.size>1250000)throw new Error('This photo could not be prepared. Try a smaller JPG or PNG.');
  return blob;
}
function redirectBrief(form){
  const from=new URLSearchParams(location.search).get('from');
  const field=form.querySelector('[name=selection]');
  if(!field||!['design','bag','piece','gemstone','portfolio','bridal'].includes(from))return;
  const stored=readStore('brief','',true);
  if(typeof stored==='string')field.value=stored.slice(0,3000);
}
function setMinimumDate(form){
  const field=form.querySelector('[name=date]');
  if(!field)return;
  const d=new Date();
  d.setMinutes(d.getMinutes()-d.getTimezoneOffset());
  field.min=d.toISOString().slice(0,10);
}

export function initForms(){
  for(const form of document.querySelectorAll('[data-form]')){
    const kind=form.dataset.form;
    const output=form.querySelector('[data-form-status]');
    const submit=form.querySelector('button[type=submit]');
    const upload=prepareUpload(form);
    let opened=Date.now(), widget=null, service=null;
    redirectBrief(form);setMinimumDate(form);
    const topic=form.querySelector('[name=topic]');
    if(topic){
      const picked=new URLSearchParams(location.search).get('topic');
      if(picked==='gift')topic.value='Gift consultation';
      if(picked==='bridal'||new URLSearchParams(location.search).get('from')==='bridal')topic.value='Engagement & bridal';
    }
    if(kind==='quote'){
      const selection=form.querySelector('[name=selection]').value;
      const first=selection.split(' · ')[0];
      const type=form.querySelector('[name=type]');
      if(Array.from(type.options).some(option=>option.value===first))type.value=first;
    }
    if(kind==='newsletter'&&!config.newsletterEnabled){
      form.hidden=true;
      form.closest('.footer-newsletter').querySelector('[data-newsletter-offline]').hidden=false;
      continue;
    }
    if(config.turnstileSiteKey){
      const node=form.querySelector('.turnstile');
      let started=false;
      const start=()=>{
        if(started)return;started=true;
        challengeScript().then(api=>{
          service=api;
          widget=api.render(node,{sitekey:config.turnstileSiteKey,theme:'light',appearance:'interaction-only'});
        }).catch(()=>statusAt(output,'The security check is unavailable. Please refresh and try again.','error'));
      };
      form.addEventListener('focusin',start,{once:true});
      if(form.matches(':focus-within'))start();
    }
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      if(!form.reportValidity()||submit.disabled)return;
      submit.disabled=true;form.setAttribute('aria-busy','true');
      const label=submit.textContent;
      statusAt(output,'Sending…');submit.textContent='Sending…';
      let timer;
      try{
        if(config.turnstileSiteKey&&(widget==null||!service?.getResponse(widget))){
          throw new Error('Please complete the security check and try again.');
        }
        const formData=new FormData(form);
        for(const key of ['photos','cf-turnstile-response'])formData.delete(key);
        formData.set('openTime',String(opened));
        if(widget!=null)formData.set('challenge',service.getResponse(widget));
        for(let i=0;i<upload.files.length;i++){
          let blob;
          try{blob=await optimisePhoto(upload.files[i].file);}
          catch{throw new Error('Photo '+(i+1)+' could not be prepared. Try a smaller JPG, PNG or WebP.');}
          formData.append('photos',blob,'inspiration-'+(i+1)+'.jpg');
        }
        const controller=new AbortController();
        timer=setTimeout(()=>controller.abort(),30000);
        let response;
        try{
          response=await fetch(config.apiBase.replace(/\/$/,'')+'/'+kind,{
            method:'POST',body:formData,headers:{Accept:'application/json'},signal:controller.signal
          });
        }catch{throw new Error('We couldn’t reach the form service. Your details are still here. Please try again.');}
        const result=await response.json().catch(()=>null);
        if(!response.ok||result?.ok!==true){
          throw new Error(result?.message||'Online delivery is currently unavailable. Your details are still here.');
        }
        const confirmation=kind==='newsletter'?'Check your inbox for a link to confirm your subscription.':
          kind==='consultation'?'Your request was sent. Araliya will contact you to confirm an appointment.':
          'Your inquiry was sent. Araliya will contact you about your piece.';
        form.reset();upload.clear?.();writeStore('brief','',true);opened=Date.now();
        statusAt(output,confirmation,'success');
      }catch(error){statusAt(output,error.message,'error');}
      finally{
        clearTimeout(timer);
        if(widget!=null)service.reset(widget);
        submit.disabled=false;submit.textContent=label;form.removeAttribute('aria-busy');
      }
    });
  }
}
