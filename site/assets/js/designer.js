import { config } from './config.js';
import { downloadText, h, sitePath } from './ui.js';
import { setBrief, whatsapp } from './common.js';

const fields={
  type:['Jewellery type',['Ring','Earrings','Pendant']],
  metal:['Metal',['Yellow gold','White gold','Rose gold']],
  stone:['Gemstone',['Diamond','Blue sapphire','Emerald']],
  shape:['Stone shape',['Round','Oval','Emerald cut']],
  budget:['Budget preference',['Prefer to discuss',...(config.budgetCurrency?config.budgetBands:[]),'I have a budget in mind']],
  setting:['Setting',['Solitaire','Halo','Bezel']],
  band:['Band style',['Plain','Pavé']],
  length:['Centre stone length',['6','7','8'],' mm'],
  width:['Band width',['1.7','2.1','2.6'],' mm']
};
const initial = {type:'Ring',metal:'Yellow gold',stone:'Blue sapphire',shape:'Oval',budget:'Prefer to discuss',setting:'Solitaire',band:'Plain',length:'7',width:'2.1',size:'6'};
const preset = new URLSearchParams(location.search);
const guides=['type','metal','stone','shape','budget'];
const names=['Piece','Metal','Stone','Cut','Budget'];
const views=['three-quarter','front','top','profile'];

function choices(key,state){
  const [label,options,unit='']=fields[key];
  return `<fieldset class="option-group"><legend>${h(label)}</legend><div class="option-row">${options.map(value=>`<label class="choice"><input type="radio" name="${key}" value="${h(value)}" ${value===state[key]?'checked':''}> ${h(value+unit)}</label>`).join('')}</div></fieldset>`;
}
function designText(state,advanced,engraving='',budget=''){
  const line=[state.type,state.metal,state.stone,state.shape].join(' · ');
  if(!advanced)return line+'\nSetting: '+state.setting+'\nBudget: '+(budget||state.budget);
  return `${line}\nSetting: ${state.setting} · ${state.band}\nCentre: ${state.length} mm · Band: ${state.width} mm · US ${state.size}${engraving?'\nEngraving: '+engraving:''}`;
}
function createViewer(root,cfg,onReady){
  let canvas=root.querySelector('canvas');
  const fallback=root.querySelector('.viewer-fallback');
  const status=root.querySelector('[data-preview-status]');
  const viewButtons=root.querySelectorAll('[data-view]');
  const setFallback=()=>{
    canvas.hidden=true;fallback.hidden=false;
    status.textContent='Image preview. Your design choices will still be included in your brief.';
    for(const button of viewButtons)button.disabled=true;
  };
  canvas.addEventListener('preview-unavailable',setFallback);
  import('./jewel-3d.js').then(({JewelViewer})=>{
    let viewer;
    try { viewer=new JewelViewer(canvas,cfg); }
    catch {
      const next=canvas.cloneNode();
      canvas.replaceWith(next);canvas=next;
      canvas.addEventListener('preview-unavailable',setFallback);
      viewer=new JewelViewer(canvas,cfg,true);
    }
    canvas.hidden=false;fallback.hidden=true;
    status.textContent='Drag to rotate. Pinch or use the zoom controls.';
    onReady(viewer);
  }).catch(setFallback);
}
function setControls(root,viewer){
  const spin=root.querySelector('[data-view=spin]');
  root.addEventListener('preview-spin-stop',()=>{
    if(spin){spin.setAttribute('aria-pressed','false');spin.textContent='360° spin';}
  });
  for(const b of root.querySelectorAll('[data-view]')){
    b.addEventListener('click',()=>{
      const view=b.dataset.view;
      if(view==='plus')viewer.zoom(-.4);
      else if(view==='minus')viewer.zoom(.4);
      else if(view==='reset')viewer.reset();
      else if(view==='spin'){
        const playing=viewer.spin();
        b.setAttribute('aria-pressed',String(playing));
        b.textContent=playing?'Pause spin':'360° spin';
      }else if(views.includes(view))viewer.setView(view);
    });
  }
}

export function initDesigner(root){
  const advanced=root.dataset.designer==='ring';
  const state={...initial};
  for(const [key,[,options]] of Object.entries(fields)){
    const value=preset.get(key);
    if(options.includes(value)&&(!advanced||key!=='type'))state[key]=value;
  }
  if(['5','6','7','8','9','10'].includes(preset.get('size')))state.size=preset.get('size');
  let current=0, viewer, engraving='', budget='';
  const imageExport=root.querySelector('[data-preview-export]');
  const summary=root.querySelector('[data-summary]');
  const status=root.querySelector('[data-designer-status]');
  const panel=root.querySelector('[data-design-options]');
  const quote=root.querySelector('[data-design-quote]');
  const reference=root.querySelector('[data-add-inspiration]');
  const advancedLink=root.querySelector('[data-advanced-link]');
  const whats=root.querySelector('[data-design-whatsapp]');
  const before=root.querySelector('[data-step-back]');
  const after=root.querySelector('[data-step-next]');
  const updateLinks=()=>{
    const text=designText(state,advanced,engraving,budget);
    summary.textContent=text;
    const url=whatsapp(text);
    whats.hidden=!url;
    if(url){whats.href=url;whats.target='_blank';whats.rel='noopener';}
    if(advancedLink){
      const a=new URLSearchParams({metal:state.metal,shape:state.shape,stone:state.stone,setting:state.setting});
      advancedLink.href=sitePath('/design/ring/?'+a);
      advancedLink.hidden=state.type!=='Ring';
    }
    return text;
  };
  const renderOptions=()=>{
    if(advanced) {
      panel.innerHTML=['setting','shape','stone','metal','band','length','width'].map(k=>choices(k,state)).join('')+
        `<label class="field">Ring size<select name="size">${[5,6,7,8,9,10].map(s=>`<option value="${s}" ${String(s)===state.size?'selected':''}>US ${s}</option>`).join('')}</select></label>
         <label class="field engraving-field">Engraving request <small>Optional. Included in your inquiry.</small><input type="text" name="engraving" maxlength="40" value="${h(engraving)}" placeholder="Initials, a date or a short phrase"></label>`;
    }else{
      panel.innerHTML=choices(guides[current],state)+(current===4&&state.budget==='I have a budget in mind'?
        `<label class="field">Budget and currency<input type="text" name="customBudget" maxlength="80" value="${h(budget)}" placeholder="Optional"></label>`:'');
      for(const s of root.querySelectorAll('[data-step]')){
        if(Number(s.dataset.step)===current)s.setAttribute('aria-current','step');
        else s.removeAttribute('aria-current');
      }
      before.disabled=current===0;
      after.hidden=current===guides.length-1;
      root.querySelector('[data-design-position]').textContent='Step '+(current+1)+' of '+guides.length;
    }
    updateLinks();
  };
  if(!advanced){
    root.querySelector('[data-steps]').innerHTML=names.map((n,i)=>`<button type="button" data-step="${i}">${n}</button>`).join('');
    const changeStep=i=>{
      current=Math.max(0,Math.min(guides.length-1,i));
      renderOptions();
      root.querySelector('[data-step="'+current+'"]').focus();
    };
    root.querySelector('[data-steps]').addEventListener('click',e=>{const b=e.target.closest('[data-step]');if(b)changeStep(Number(b.dataset.step));});
    before.addEventListener('click',()=>changeStep(current-1));
    after.addEventListener('click',()=>changeStep(current+1));
  }
  panel.addEventListener('change',e=>{
    const {name,value}=e.target;
    if(name==='engraving'||name==='customBudget')return;
    if(name==='size'&&!['5','6','7','8','9','10'].includes(value))return;
    if(name!=='size'&&!fields[name]?.[1].includes(value))return;
    state[name]=value;
    if(name==='budget'){if(value!=='I have a budget in mind')budget='';renderOptions();panel.querySelector('input:checked')?.focus();}
    else{viewer?.setMesh(state);if(name==='type')viewer?.reset();}
    updateLinks();
  });
  panel.addEventListener('input',e=>{
    if(e.target.name==='engraving'){engraving=e.target.value.trim();updateLinks();}
    if(e.target.name==='customBudget'){budget=e.target.value.trim();updateLinks();}
  });
  root.querySelector('[data-design-reset]').addEventListener('click',()=>{
    Object.assign(state,initial);engraving='';budget='';current=0;
    renderOptions();viewer?.setMesh(state);viewer?.reset();status.textContent='Design reset.';
  });
  for(const link of [quote,reference])if(link)link.addEventListener('click',()=>setBrief(updateLinks()));
  root.querySelector('[data-design-download]').addEventListener('click',()=>downloadText('araliya-design-brief.txt','Araliya Jewellers · Design concept\n\n'+updateLinks()+'\n\nDimensions, materials and price to be confirmed at consultation.'));
  root.querySelector('[data-design-share]').addEventListener('click',async ()=>{
    const share=new URL(location.pathname,location.origin);
    for(const [key,value] of Object.entries(state))if(key!=='budget')share.searchParams.set(key,value);
    try{
      await navigator.clipboard.writeText(share.href);
      status.textContent='Design link copied.';
    }catch{
      const input=root.querySelector('[data-copy-fallback]');
      input.hidden=false;input.value=share.href;input.focus();input.select();
      status.textContent='Copy the selected design link.';
    }
  });
  imageExport.addEventListener('click',()=>{
    if(!viewer)return;
    viewer.draw();
    const model=viewer.canvas, capture=document.createElement('canvas');
    capture.width=model.width;capture.height=model.height;
    const context=capture.getContext('2d');
    const light=context.createRadialGradient(capture.width*.44,capture.height*.36,0,capture.width*.5,capture.height*.5,capture.width*.64);
    light.addColorStop(0,'#fffcf4');light.addColorStop(1,'#eee0ce');
    context.fillStyle=light;context.fillRect(0,0,capture.width,capture.height);
    context.drawImage(model,0,0);
    capture.toBlob(blob=>{
      if(!blob){status.textContent='Preview image could not be saved.';return;}
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=url;link.download='araliya-3d-preview.png';document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      status.textContent='3D preview image prepared.';
    },'image/png');
  });
  renderOptions();
  createViewer(root,state,v=>{viewer=v;setControls(root,viewer);imageExport.hidden=false;});
  root.addEventListener('preview-unavailable',()=>{imageExport.hidden=true;});
}

export function initInlinePreview(root,state){
  let viewer;
  createViewer(root,state,v=>{viewer=v;setControls(root,viewer);});
  return next=>{Object.assign(state,next);viewer?.setMesh(state);};
}
