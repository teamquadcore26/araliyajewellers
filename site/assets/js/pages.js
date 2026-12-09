import catalogue from './catalogue-data.js';
import portfolio from './portfolio-data.js';
import posts from './blog-data.js';
import { gemstones, birthstones, shapes } from './gemstones-data.js';
import { config } from './config.js';
import {
  h, media, button, card, categories, stones, metals, styles, empty, matches, pathFor, sitePath, slug, updateMeta
} from './ui.js';
import { articleCard, articleBody, portfolioCard, portfolioBody } from './entries.js';
import { openDialog, addToBag, refreshFavourites, setBrief } from './common.js';
import { initForms } from './forms.js';

const main=document.querySelector('main');
const params=new URLSearchParams(location.search);
const productSlug=decodeURI(location.pathname).split('/').filter(Boolean).pop();
const lookup=(array,key)=>array.find(entry=>entry.slug===key);
const detailHeader=(trail,title)=>`<nav class="crumb" aria-label="Breadcrumb"><a href="${sitePath('/')}">Home</a><span aria-hidden="true">/</span><a href="${sitePath('/'+trail+'/')}">${h(title)}</a></nav>`;
const groupvalues={category:categories,stone:stones,shape:shapes,metal:metals,style:styles};
const labels={category:'Jewellery type',stone:'Gemstone',shape:'Stone shape',metal:'Metal',style:'Style'};
const productMetals=p=>p.category==='Bracelets'?metals.slice(0,3):metals;
const removeNoIndex=()=>document.querySelector('meta[data-fallback-robots]')?.remove();

function initCatalogue(){
  const filter=document.querySelector('[data-catalogue]');
  const grid=filter.querySelector('[data-catalogue-grid]');
  const selected=Object.fromEntries(Object.keys(groupvalues).map(k=>[k,new Set(params.getAll(k).filter(v=>groupvalues[k].includes(v)))]));
  const search=filter.querySelector('[data-catalogue-search]');
  const sort=filter.querySelector('[data-catalogue-sort]');
  search.value=params.get('q')||'';
  if(['name','newest'].includes(params.get('sort')))sort.value=params.get('sort');
  filter.querySelector('[data-filters-body]').innerHTML=Object.entries(groupvalues).map(([key,values],i)=>
    `<details ${i<2||selected[key].size?'open':''}><summary>${labels[key]}</summary>
      ${values.map(val=>`<label class="filter-check"><input type="checkbox" name="${key}" value="${h(val)}" ${selected[key].has(val)?'checked':''}> ${h(val==='Emerald'&&key==='shape'?'Emerald cut':val)}</label>`).join('')}</details>`
  ).join('');
  const update=(write=false)=>{
    const all=catalogue.filter(p=>matches(p,search.value)&&Object.keys(selected).every(key=>
      !selected[key].size||(key==='metal'?productMetals(p).some(m=>selected.metal.has(m)):selected[key].has(p[key]))));
    if(sort.value==='name')all.sort((a,b)=>a.title.localeCompare(b.title));
    if(sort.value==='newest')all.sort((a,b)=>b.date.localeCompare(a.date));
    filter.querySelector('[data-results-count]').textContent=all.length+' '+(all.length===1?'design':'designs');
    grid.innerHTML=all.map(card).join('')||empty('No pieces match these filters. Clear a filter or try a bespoke design.');
    filter.querySelectorAll('[data-category-chip]').forEach(a=>{
      const active=a.dataset.categoryChip?selected.category.has(a.dataset.categoryChip):!selected.category.size;
      if(active)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
    });
    refreshFavourites();
    if(write){
      const next=new URLSearchParams();
      for(const key of Object.keys(selected))for(const value of selected[key])next.append(key,value);
      if(search.value.trim())next.set('q',search.value.trim());
      if(sort.value!=='featured')next.set('sort',sort.value);
      history.replaceState(null,'',location.pathname+(next.size?'?'+next:''));
    }
  };
  search.addEventListener('input',()=>update(true));sort.addEventListener('change',()=>update(true));
  filter.querySelector('[data-filters-body]').addEventListener('change',e=>{
    const {name,value,checked}=e.target;
    if(selected[name]){
      if(checked)selected[name].add(value);else selected[name].delete(value);
      update(true);
    }
  });
  filter.querySelector('[data-clear-filters]').addEventListener('click',()=>{
    for(const set of Object.values(selected))set.clear();
    filter.querySelectorAll('input[type=checkbox]').forEach(el=>el.checked=false);
    search.value='';sort.value='featured';update(true);
  });
  const trigger=filter.querySelector('[data-toggle-filters]');
  trigger.addEventListener('click',()=>{const open=filter.querySelector('.catalog').classList.toggle('filters-open');trigger.setAttribute('aria-expanded',String(open));});
  update();
}
function productPage(p){
  const gallery=[p.image,...(p.relatedImage?[p.relatedImage]:[])];
  const types=productMetals(p);
  const pStones=[p.stone,...stones.slice(0,6).filter(s=>s!==p.stone)];
  const option=(group,values)=>`<label class="field">${group}<select name="${group.toLowerCase()}">${values.map(v=>`<option>${h(v)}</option>`).join('')}</select></label>`;
  main.innerHTML=`<section class="wrap section--short">${detailHeader('jewellery','Jewellery')}
    <div class="product"><div>
      <div class="product-gallery-main"><button class="product-image-button" type="button" data-zoom-piece aria-label="Enlarge jewellery image">${media(p.image,p.alt,{priority:true,sizes:'(max-width: 680px) 95vw, 53vw'})}</button>
        <div data-product-preview hidden></div></div>
      <div class="product-thumbs">${gallery.map((source,i)=>`<button type="button" aria-label="Show image ${i+1}" aria-pressed="${i===0}" data-product-image="${h(source)}">${media(source,'')}</button>`).join('')}</div>
      ${['Rings','Earrings','Pendants'].includes(p.category)?'<div class="actions"><button type="button" class="button button--outline button--small" data-show-preview aria-pressed="false">View concept in 3D</button></div>':''}
    </div><div>
      <p class="eyebrow">Made to order · ${h(p.category)}</p><h1>${h(p.title)}</h1><p class="lede">${h(p.description)}</p>
      <p class="smallcaps">Price on request</p>
      <dl class="specs">${[['Style',p.style],['Centre stone',p.stone],['Shape',p.shape==='Emerald'?'Emerald cut':p.shape],['Reference metal',p.metal]].map(([key,val])=>`<div><dt>${key}</dt><dd>${h(val)}</dd></div>`).join('')}</dl>
      <div class="field-grid" data-piece-options>${option('Metal',[p.metal,...types.filter(x=>x!==p.metal)])}${option('Gemstone',pStones)}
      ${p.category==='Rings'?option('Size',['Not sure','US 5','US 6','US 7','US 8','US 9','US 10']):''}</div>
      <div class="actions"><button class="button" type="button" data-add-piece>Add to inquiry bag</button>
        <button class="button button--outline" type="button" data-favourite="${h(p.slug)}">Save to wishlist</button>
        <a class="text-link" data-piece-quote href="${sitePath('/request-a-quote/?from=piece')}">Request a quote</a>
        <a class="text-link" href="${sitePath('/private-consultation/')}">Book a consultation</a></div>
      ${p.category==='Rings'?`<div class="actions"><a class="text-link" data-ring-prefill href="${sitePath('/design/ring/')}">Open the Ring Atelier</a></div>`:''}
      <div class="accordion">
       <details><summary>Design details</summary><p>${h(p.description)} Materials and proportions can be discussed when you enquire.</p></details>
       <details><summary>Size and fit</summary><p>Tell us how you’d like the piece to sit. Araliya will confirm dimensions before making the piece.</p></details>
       <details><summary>Care and craftsmanship</summary><p>Ask for care advice for the exact gemstone, treatments and finish you choose.</p></details></div>
      ${config.catalogueIsIllustrative?'<p class="small note">The photography illustrates a design concept. Araliya confirms the final piece after consultation.</p>':''}
    </div></div></section>
    <section class="section section--cream"><div class="wrap"><div class="section-head"><h2>Explore related designs</h2><a class="text-link" href="${sitePath('/jewellery/')}">All jewellery</a></div>
      <div class="card-grid">${[...catalogue].filter(q=>q!==p).sort((a,b)=>Number(b.category===p.category)-Number(a.category===p.category)).slice(0,3).map(card).join('')}</div></div></section>`;
  const options=main.querySelector('[data-piece-options]');
  const active={image:p.image};
  const raw=() => Object.fromEntries(Array.from(options.querySelectorAll('select')).map(s=>[s.name,s.value]));
  const description=()=>Object.entries(raw()).map(([k,v])=>k[0].toUpperCase()+k.slice(1)+': '+v).join(' · ');
  main.querySelector('[data-add-piece]').addEventListener('click',()=>addToBag(p.slug,description()));
  main.querySelector('[data-piece-quote]').addEventListener('click',()=>setBrief(p.title+'\n'+description()));
  const controls=main.querySelector('[data-show-preview]');
  const zoom=main.querySelector('[data-zoom-piece]');
  const preview=main.querySelector('[data-product-preview]');
  let syncPreview;
  function state(){
    const v=raw();
    return {type:p.category==='Rings'?'Ring':p.category==='Earrings'?'Earrings':'Pendant',metal:v.metal,stone:v.gemstone,shape:p.shape==='Emerald'?'Emerald cut':p.shape,setting:p.style==='Halo'?'Halo':'Solitaire',band:'Plain',size:v.size?.split(' ')[1]||'6'};
  }
  const link=main.querySelector('[data-ring-prefill]');
  const update=()=>{
    if(syncPreview)syncPreview(state());
    if(link){const {metal,stone,shape,size}=state();link.href=sitePath('/design/ring/?'+new URLSearchParams({metal,stone,shape,size}));}
  };
  options.addEventListener('change',update);update();
  async function togglePreview(show){
    if(!controls)return;
    controls.setAttribute('aria-pressed',String(show));
    controls.textContent=show?'Show photographs':'View concept in 3D';
    preview.hidden=!show;zoom.hidden=show;
    if(show&&!syncPreview){
      const {initInlinePreview}=await import('./designer.js');
      if(syncPreview)return;
      preview.innerHTML=`<div class="viewer"><canvas tabindex="0" aria-label="Interactive 3D design preview"></canvas>
        ${media(p.image,p.alt).replace('<img','<img class="viewer-fallback"')}<p class="viewer-note" data-preview-status>Loading the 3D preview…</p></div>
        <div class="view-controls"><button class="chip" data-view="profile" type="button">Side view</button><button class="chip" data-view="reset" type="button">Reset view</button></div>`;
      syncPreview=initInlinePreview(preview,state());
    }
  }
  controls?.addEventListener('click',()=>togglePreview(controls.getAttribute('aria-pressed')==='false'));
  main.querySelectorAll('[data-product-image]').forEach(el=>el.addEventListener('click',()=>{
    active.image=el.dataset.productImage;
    zoom.innerHTML=media(active.image,p.alt,{priority:true,sizes:'(max-width: 680px) 95vw, 53vw'});
    main.querySelectorAll('[data-product-image]').forEach(b=>b.setAttribute('aria-pressed',String(el===b)));
    togglePreview(false);
  }));
  zoom.addEventListener('click',()=>showImage(active.image,p.title));
  refreshFavourites();
}
function showImage(image,title){
  openDialog(title,media(image,title,{sizes:'(max-width: 650px) 90vw, 600px'}).replace('<img ','<img class="plain-image" '),'image');
}
function gemVisual(g){
  return g.image?media(g.image,'Illustrative '+g.name.toLowerCase(),{sizes:'(max-width: 680px) 42vw, 250px'}):
  `<span class="gem-icon-wrap" aria-hidden="true"><span class="gem-icon" style="--gem:${g.colour}"></span></span>`;
}
function gemCard(g){
  return `<button class="gem-tile" type="button" data-gem="${h(g.name)}">${gemVisual(g)}<span class="gem-info"><b>${h(g.name)}</b><small>Mohs ${h(g.hardness)}</small></span></button>`;
}
function showGem(name){
  const g=gemstones.find(x=>x.name===name);
  if(!g)return;
  const handy=['Diamond','Blue sapphire','Emerald'].includes(g.name);
  const profile=openDialog(g.name,`<div class="image-wrap">${gemVisual(g)}</div>
    <p>${h(g.description)}</p><h3>Wear and care</h3><p>Mohs hardness ${h(g.hardness)}. ${h(g.care)}</p>
    <div class="actions">${handy?button('Design with this stone','/design/?stone='+encodeURIComponent(g.name)):''}
      <a class="button button--outline" href="${sitePath('/request-a-quote/?from=gemstone')}" data-gem-brief>Ask about this stone</a>
      <a class="text-link" href="${sitePath('/private-consultation/')}">Arrange a consultation</a></div>`,'gem');
  profile.querySelector('[data-gem-brief]').addEventListener('click',()=>setBrief('Gemstone enquiry: '+g.name));
}
function initGems(){
  const libraries=document.querySelector('[data-gem-rows]');
  const stoneSelect=document.querySelector('[data-gem-stone]');
  const cutSelect=document.querySelector('[data-gem-cut]');
  const birth=document.querySelector('[data-birthstones]');
  const knownCuts={
    'Pearl':['Round','Oval'],'Opal':['Oval','Cushion','Round'],'Turquoise':['Oval','Round','Cushion'],
    'Black sapphire':['Oval','Round','Cushion'],'Tanzanite':['Oval','Cushion','Pear','Round','Emerald'],
    'Emerald':['Emerald','Oval','Cushion','Round','Pear','Asscher','Baguette'],
    'Diamond':shapes, 'Ruby':shapes, 'Blue sapphire':shapes
  };
  stoneSelect.innerHTML='<option value="">All gemstones</option>'+gemstones.map(g=>`<option>${h(g.name)}</option>`).join('');
  cutSelect.innerHTML='<option value="">All cuts</option>'+shapes.map(s=>`<option value="${h(s)}">${h(s==='Emerald'?'Emerald cut':s)}</option>`).join('');
  birth.innerHTML=birthstones.map(([month,...gems])=>`<div><span>${h(month)}</span>${gems.map(g=>`<button type="button" data-gem="${h(g)}">${h(g)}</button>`).join('')}</div>`).join('');
  document.querySelector('[data-cut-links]').innerHTML=shapes.map(s=>`<button class="chip" type="button" data-cut-choice="${h(s)}">${h(s==='Emerald'?'Emerald cut':s)}</button>`).join('');
  document.querySelector('[data-cut-links]').addEventListener('click',e=>{
    if(e.target.dataset.cutChoice){cutSelect.value=e.target.dataset.cutChoice;update();document.querySelector('#gem-filters').scrollIntoView();}
  });
  const families=Array.from(new Set(gemstones.map(g=>g.family)));
  const familyLinks=document.querySelector('[data-family-links]');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const timers=new Map();
  const observers=[];
  const stop=()=>{
    for(const handle of timers.values())clearInterval(handle);
    timers.clear();
    for(const observer of observers.splice(0))observer.disconnect();
  };
  const update=()=>{
    stop();
    const found=gemstones.filter(g=>
      (!stoneSelect.value||stoneSelect.value===g.name)&&
      (!cutSelect.value||(knownCuts[g.name]||shapes).includes(cutSelect.value))
    );
    document.querySelector('[data-gem-count]').textContent=found.length+' gemstone profiles';
    const visible=families.filter(f=>found.some(g=>g.family===f));
    familyLinks.innerHTML=visible.map(f=>`<a class="chip" href="#family-${slug(f)}">${h(f)}</a>`).join('');
    libraries.innerHTML=visible.map((f,i)=>`<section class="gem-row" id="family-${slug(f)}" aria-labelledby="gem-family-${i}">
      <div class="gem-row-head"><h3 id="gem-family-${i}">${h(f)}</h3><div class="actions">
       <button class="chip" type="button" data-gem-slide="-1" aria-label="Previous ${h(f)} gemstones">Previous</button>
       <button class="chip" type="button" data-gem-slide="1" aria-label="Next ${h(f)} gemstones">Next</button>
       <button class="chip" type="button" data-gem-play aria-pressed="false" ${motion.matches?'hidden':''}>Play scrolling</button>
      </div></div><div class="gem-track">${found.filter(g=>g.family===f).map(gemCard).join('')}</div></section>`).join('')||empty('No gemstones match. Try another cut or clear the gemstone filter.');
    for(const track of libraries.querySelectorAll('.gem-track')){
      const row=track.closest('.gem-row'), controls=row.querySelector('.actions');
      const resize=new ResizeObserver(()=>{controls.hidden=track.scrollWidth<=track.clientWidth+2;});
      resize.observe(track);observers.push(resize);
    }
  };
  const scrollTrack=(track,dir)=>track.scrollBy({left:dir*(track.firstElementChild.getBoundingClientRect().width+12),behavior:motion.matches?'instant':'smooth'});
  libraries.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b?.matches('[data-gem-slide],[data-gem-play]'))return;
    const row=b.closest('.gem-row'), track=row.querySelector('.gem-track');
    if(b.dataset.gemSlide)scrollTrack(track,Number(b.dataset.gemSlide));
    else if(timers.has(row)){
      clearInterval(timers.get(row));timers.delete(row);b.setAttribute('aria-pressed','false');b.textContent='Play scrolling';
    }else{
      const timer=setInterval(()=>{
        if(document.hidden||row.contains(document.activeElement)&&document.activeElement!==b)return;
        if(track.scrollLeft>=track.scrollWidth-track.clientWidth-2)track.scrollTo({left:0,behavior:'smooth'});
        else scrollTrack(track,1);
      },3200);
      timers.set(row,timer);b.setAttribute('aria-pressed','true');b.textContent='Pause scrolling';
    }
  });
  stoneSelect.addEventListener('change',update);cutSelect.addEventListener('change',update);
  motion.addEventListener('change',update);
  document.querySelector('[data-clear-gems]').addEventListener('click',()=>{stoneSelect.value='';cutSelect.value='';update();});
  update();
}
const bridalPackages=[
  ['Everyday Vows','The essentials',['Engagement ring','Wedding band','Partner band']],
  ['The Engagement Edit','For the proposal',['Engagement ring','Earrings','Pendant','Wedding band']],
  ['The Bridal Suite','For the ceremony',['Ring','Earrings','Necklace','Bracelet']],
  ['The Wedding Collection','The complete set',['Engagement ring','Wedding bands','Earrings','Necklace','Bracelet','Pendant']]
];
function showBridal(i){
  const p=bridalPackages[i];
  if(!p)return;
  const box=openDialog(p[0],`<p class="smallcaps">${h(p[1])} · Price on request</p><h3>Designs to discuss</h3>
    <ul>${p[2].map(s=>'<li>'+h(s)+'</li>').join('')}</ul><p>Choose the pieces, finishes, fit and stones together in a private consultation.</p>
    <div class="actions"><a class="button" href="${sitePath('/private-consultation/?from=bridal')}" data-bridal-brief>Arrange a bridal consultation</a></div>`,'bridal');
  box.querySelector('[data-bridal-brief]').addEventListener('click',()=>setBrief('Bridal collection: '+p[0]));
}
function initPortfolio(){
  const grid=document.querySelector('[data-portfolio-grid]');
  const categories=Array.from(new Set(portfolio.map(p=>p.category)));
  const chips=document.querySelector('[data-portfolio-categories]');
  chips.innerHTML=['All',...categories].map(c=>`<button type="button" class="chip" data-portfolio-category="${h(c)}" aria-pressed="${c==='All'}">${h(c)}</button>`).join('');
  const render=value=>{
    const projects=portfolio.filter(p=>value==='All'||p.category===value);
    grid.innerHTML=projects.map(portfolioCard).join('')||empty('Check back for new commissions.');
  };
  chips.addEventListener('click',e=>{
    const b=e.target.closest('[data-portfolio-category]');
    if(!b)return;
    chips.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    render(b.dataset.portfolioCategory);
  });
  render('All');
}
function initJournal(){
  const grid=document.querySelector('[data-journal-grid]');
  const chips=document.querySelector('[data-journal-categories]');
  const categories=['All',...new Set(posts.flatMap(p=>p.categories))];
  chips.innerHTML=categories.map(c=>`<button class="chip" type="button" data-journal-category="${h(c)}" aria-pressed="${c==='All'}">${h(c)}</button>`).join('');
  const render=value=>{
    const rows=posts.filter(p=>value==='All'||p.categories.includes(value)).sort((a,b)=>b.publishDate.localeCompare(a.publishDate));
    grid.innerHTML=rows.map(articleCard).join('')||empty('The Journal will have new articles soon.');
  };
  chips.addEventListener('click',e=>{
    const b=e.target.closest('[data-journal-category]');
    if(!b)return;
    chips.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    render(b.dataset.journalCategory);
  });
  render('All');
}

function missing(group){
  if(!document.querySelector('meta[name=robots]')){
    const n=document.createElement('meta');
    n.name='robots';n.content='noindex';document.head.append(n);
  }
  updateMeta('Page not found','Browse Araliya Jewellers for jewellery, design inspiration and commissions.','hero');
  main.innerHTML=`<section class="wrap section"><h1>Page not found</h1><p class="lede">This entry may have moved.</p><div class="actions">${button('Return to '+group,'/'+group.toLowerCase()+'/')}${button('Home','/','button--outline')}</div></section>`;
}

const view=main.dataset.page;
switch(view){
  case 'home':{
    const grid=main.querySelector('[data-featured-pieces]');
    const featured=catalogue.filter(p=>p.featured).slice(0,3);
    if(grid)grid.innerHTML=featured.map(card).join('');
    for(const tile of main.querySelectorAll('[data-home-gem]')){
      const member=gemstones.find(g=>g.name===tile.dataset.homeGem);
      if(member)tile.outerHTML=gemCard(member);
    }
    break;
  }
  case 'catalogue':initCatalogue();break;
  case 'piece':{
    const p=lookup(catalogue,productSlug);
    if(p){updateMeta(p.title,p.description,p.image);removeNoIndex();productPage(p);}
    else missing('Jewellery');
    break;
  }
  case 'gemstones':initGems();break;
  case 'portfolio':initPortfolio();break;
  case 'journal':initJournal();break;
  case 'commission':{
    const p=lookup(portfolio,productSlug);
    if(p){updateMeta(p.title,p.shortDescription,p.featuredImage);removeNoIndex();main.innerHTML=portfolioBody(p);}
    else missing('Portfolio');
    break;
  }
  case 'article':{
    const p=lookup(posts,productSlug);
    if(p){updateMeta(p.seoTitle,p.metaDescription,p.featuredImage,'article');removeNoIndex();main.innerHTML=articleBody(p);}
    else missing('Journal');
    break;
  }
}
for(const root of document.querySelectorAll('[data-designer]')){
  import('./designer.js').then(mod=>mod.initDesigner(root)).catch(()=>{
    const status=root.querySelector('[data-preview-status]');status.textContent='3D preview is unavailable. You can still request a custom design.';
  });
}
document.addEventListener('click',e=>{
  const gem=e.target.closest('[data-gem]');
  if(gem)showGem(gem.dataset.gem);
  const offer=e.target.closest('[data-bridal]');
  if(offer)showBridal(Number(offer.dataset.bridal));
  const entry=e.target.closest('[data-entry-brief]');
  if(entry)setBrief('A piece inspired by: '+entry.dataset.entryBrief);
  const gallery=e.target.closest('[data-entry-image]');
  if(gallery)showImage(gallery.dataset.entryImage,gallery.dataset.imageTitle);
});
initForms();
refreshFavourites();
