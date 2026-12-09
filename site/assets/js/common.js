import catalogue from './catalogue-data.js';
import { config } from './config.js';
import { h, media, heart, pathFor, sitePath, matches, empty, readStore, writeStore, downloadText } from './ui.js';

const pieces=new Map(catalogue.map(p=>[p.slug,p]));
const fav=new Set((readStore('wishlist',[])||[]).filter(id=>pieces.has(id)));
const bag=(readStore('bag',[])||[]).filter(item=>pieces.has(item.id));
const dialog=document.querySelector('#site-dialog');
const panel=dialog.querySelector('[data-dialog-body]');
const heading=dialog.querySelector('#dialog-title');
const live=document.querySelector('#site-live');
let panelType='', lastFocus;

export const whatsapp = brief => /^\d{8,15}$/.test(config.whatsApp) ?
  'https://wa.me/'+config.whatsApp+'?text='+encodeURIComponent('Hello Araliya Jewellers, I’d like to discuss a commission.'+(brief?'\n\n'+brief:'')) : '';

export function openDialog(title,markup,kind='panel'){
  closeMenus();
  const wasOpen=dialog.open;
  if(!wasOpen)lastFocus=document.activeElement;
  panelType=kind;heading.textContent=title;
  panel.innerHTML=markup;
  dialog.classList.toggle('dialog--drawer',['wishlist','bag','mobile'].includes(kind));
  if(!wasOpen)dialog.showModal();
  dialog.querySelector('[data-dialog-close]').focus();
  refreshFavourites();
  return panel;
}
export function closeDialog(){if(dialog.open)dialog.close();}
dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('[data-dialog-close]'))closeDialog();});
dialog.addEventListener('close',()=>{if(lastFocus?.isConnected)lastFocus.focus();panelType='';});
function say(message){live.textContent=message;}

function closeMenus(keep){
  for(const btn of document.querySelectorAll('[data-menu]')){
    if(btn===keep)continue;
    btn.setAttribute('aria-expanded','false');
    document.getElementById(btn.getAttribute('aria-controls')).hidden=true;
  }
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||dialog.open)return;
  const open=document.querySelector('[data-menu][aria-expanded=true]');
  if(open){closeMenus();open.focus();}
});

export function setBrief(text){writeStore('brief',text,true);}
export function openBag(){
  const rows=bag.map((item,i)=>{
    const p=pieces.get(item.id);
    return `<article class="list-row">${media(p.image,p.alt)}<div><a href="${pathFor('jewellery',p.slug)}">${h(p.title)}</a><p>${h(item.options)}</p></div><button class="button button--plain" data-remove-bag="${i}" aria-label="Remove ${h(p.title)}">Remove</button></article>`;
  }).join('');
  openDialog('Your inquiry bag',rows?
    rows+`<div class="actions"><a class="button" data-bag-link href="${sitePath('/request-a-quote/?from=bag')}">Request a quote</a>
     <button class="button button--outline" type="button" data-download-bag>Download brief</button>
     <a href="${sitePath('/private-consultation/?from=bag')}" data-bag-link class="text-link">Private consultation</a>
     ${whatsapp(bagBrief())?`<a href="${h(whatsapp(bagBrief()))}" class="text-link" target="_blank" rel="noopener">Send via WhatsApp</a>`:''}</div>`:
    empty('Your inquiry bag is empty. Add pieces or design a piece to get started.')+`<div class="actions"><a class="button" href="${sitePath('/jewellery/')}">Browse jewellery</a></div>`,'bag');
}
function bagBrief(){return bag.map(item=>pieces.get(item.id).title+' · '+item.options).join('\n');}
export function addToBag(id,options){
  if(!pieces.has(id))return;
  if(!bag.some(item=>item.id===id&&item.options===options)){
    bag.push({id,options});
    writeStore('bag',bag);
  }
  count();
  openBag();
  say(pieces.get(id).title+' added to your inquiry bag.');
}
function openWishlist(){
  const rows=Array.from(fav,pieces.get.bind(pieces)).filter(Boolean).map(p=>
    `<article class="list-row">${media(p.image,p.alt)}<div><a href="${pathFor('jewellery',p.slug)}">${h(p.title)}</a><p>${h(p.stone)} · ${h(p.category)}</p></div><button class="button button--plain" data-favourite="${h(p.slug)}" aria-label="Remove ${h(p.title)} from wishlist">Remove</button></article>`
  ).join('');
  openDialog('Your wishlist',rows||empty('Save pieces you would like to return to.')+`<div class="actions"><a class="button" href="${sitePath('/jewellery/')}">Browse jewellery</a></div>`,'wishlist');
}
function count(){
  document.querySelectorAll('[data-count]').forEach(e=>{
    const n=e.dataset.count==='bag'?bag.length:fav.size;
    e.textContent=n;e.hidden=!n;
  });
}
export function refreshFavourites(){
  for(const btn of document.querySelectorAll('[data-favourite]')){
    const selected=fav.has(btn.dataset.favourite);
    if(btn.closest('.list-row'))continue;
    const title=pieces.get(btn.dataset.favourite)?.title||'piece';
    btn.setAttribute('aria-pressed',String(selected));
    btn.setAttribute('aria-label',(selected?'Remove '+title+' from wishlist':'Save '+title+' to wishlist'));
    btn.innerHTML=btn.classList.contains('fav')?heart.replace('♡',selected?'♥':'♡'):(selected?'Saved to wishlist':'Save to wishlist');
  }
  count();
}
function openQuick(id){
  const p=pieces.get(id);
  if(!p)return;
  openDialog('A closer look',`<figure class="image-wrap">${media(p.image,p.alt,{sizes:'(max-width: 680px) 90vw, 610px'})}</figure>
    <p class="smallcaps">${h(p.category)} · Price on request</p><h3>${h(p.title)}</h3><p>${h(p.description)}</p>
    <div class="actions"><a class="button" href="${pathFor('jewellery',p.slug)}">View details</a><button class="button button--outline" type="button" data-favourite="${h(p.slug)}">Save to wishlist</button></div>`,'quick');
}
function search(){
  openDialog('Search jewellery',`<label class="field">Search by piece, stone or material<input type="search" role="searchbox" data-site-search placeholder="Try blue sapphire"></label>
    <div class="category-row" aria-label="Suggested searches">${['Sapphire','Emerald','Solitaire','Earrings','Yellow gold'].map(term=>`<button type="button" class="chip" data-suggestion="${h(term)}">${h(term)}</button>`).join('')}</div>
    <div data-search-results></div><div class="actions"><a class="text-link" data-all-results href="${sitePath('/jewellery/')}">Browse all jewellery</a></div>`,'search');
  const input=panel.querySelector('[data-site-search]');
  const update=()=>{
    const q=input.value, found=catalogue.filter(p=>matches(p,q));
    panel.querySelector('[data-search-results]').innerHTML=found.slice(0,5).map(p=>`<article class="list-row">${media(p.image,p.alt)}<div><a href="${pathFor('jewellery',p.slug)}">${h(p.title)}</a><p>${h(p.stone)} · ${h(p.category)}</p></div></article>`).join('')||empty('No pieces match. Try a different gemstone, metal or jewellery type.');
    const all=panel.querySelector('[data-all-results]');
    all.textContent=q?'View all '+found.length+' results':'Browse all jewellery';
    all.href=sitePath(q?'/jewellery/?q='+encodeURIComponent(q):'/jewellery/');
  };
  input.addEventListener('input',update);
  input.addEventListener('keydown',e=>{if(e.key==='Enter')location.assign(panel.querySelector('[data-all-results]').href);});
  panel.querySelectorAll('[data-suggestion]').forEach(b=>b.addEventListener('click',()=>{input.value=b.dataset.suggestion;update();input.focus();}));
  update();input.focus();
}
function mobileMenu(){
  const nav=document.querySelector('.desktop-nav').cloneNode(true);
  for(const menu of nav.querySelectorAll('[data-menu],.dropdown'))menu.remove();
  const shortcuts={
    'Jewellery':[['Rings','/jewellery/?category=Rings'],['Earrings','/jewellery/?category=Earrings'],['Bracelets','/jewellery/?category=Bracelets'],['Pendants','/jewellery/?category=Pendants'],['Necklaces','/jewellery/?category=Necklaces']],
    'Bridal':[['Ring Atelier','/design/ring/'],['Blue sapphire','/jewellery/?stone=Blue+sapphire'],['Oval','/jewellery/?shape=Oval']],
    'Our Story':[['Portfolio','/portfolio/'],['Client Stories','/client-stories/'],['Journal','/journal/'],['Contact','/contact/']]
  };
  const links=Array.from(nav.querySelectorAll('.nav-links>li>a')).map(a=>{
    const name=a.textContent.trim(), sub=shortcuts[name];
    return `<div><a href="${h(a.getAttribute('href'))}">${h(name)}</a>${sub?`<details><summary>Explore ${h(name)}</summary><ul>${sub.map(([label,href])=>`<li><a href="${h(sitePath(href))}">${h(label)}</a></li>`).join('')}</ul></details>`:''}</div>`;
  }).join('');
  openDialog('Explore Araliya',`<nav class="mobile-links" aria-label="Mobile navigation">${links}</nav><div class="actions"><a class="button" href="${sitePath('/private-consultation/')}">Private consultation</a><a class="button button--outline" href="${sitePath('/request-a-quote/')}">Request a quote</a></div>`,'mobile');
}
for(const a of document.querySelectorAll('[data-whatsapp]')){
  const url=whatsapp(a.dataset.whatsapp);
  if(url){a.href=url;a.target='_blank';a.rel='noopener';const card=a.closest('[data-whatsapp-card]');if(card)card.hidden=false;}
  else {a.href=sitePath(a.dataset.fallbackHref||'/contact/');if(a.closest('[data-contact-options]'))a.hidden=true;else if(a.dataset.unconfiguredLabel)a.textContent=a.dataset.unconfiguredLabel;}
}
for(const node of document.querySelectorAll('[data-business-email]')){
  if(config.businessEmail){node.href='mailto:'+config.businessEmail;node.textContent=config.businessEmail;node.hidden=false;}
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!e.target.closest('.header'))closeMenus();
  if(button?.matches('[data-menu]')){
    const opening=button.getAttribute('aria-expanded')==='false';
    closeMenus(button);button.setAttribute('aria-expanded',String(opening));
    document.getElementById(button.getAttribute('aria-controls')).hidden=!opening;
  }
  if(button?.matches('[data-mobile]'))mobileMenu();
  if(button?.matches('[data-open-search]'))search();
  if(button?.matches('[data-open-wishlist]'))openWishlist();
  if(button?.matches('[data-open-bag]'))openBag();
  if(button?.dataset.quick)openQuick(button.dataset.quick);
  if(button?.dataset.favourite&&pieces.has(button.dataset.favourite)){
    const key=button.dataset.favourite, removing=fav.has(key);
    if(removing)fav.delete(key);else fav.add(key);
    writeStore('wishlist',Array.from(fav));refreshFavourites();
    if(panelType==='wishlist')openWishlist();
    say(pieces.get(key).title+(removing?' removed from your wishlist.':' saved to your wishlist.'));
  }
  if(button?.matches('[data-remove-bag]')){
    const index=Number(button.dataset.removeBag);
    if(Number.isInteger(index)&&index>=0&&index<bag.length){
      bag.splice(index,1);writeStore('bag',bag);count();openBag();
    }
  }
  if(button?.matches('[data-download-bag]'))downloadText('araliya-inquiry.txt','Araliya Jewellers\nInquiry brief\n\n'+bagBrief());
  if(e.target.closest('[data-bag-link]'))setBrief(bagBrief());
  if(button?.matches('[data-motion]')){
    const photo=button.closest('.media-scene').querySelector('img');
    const active=photo.dataset.moving!=='true';
    photo.dataset.moving=String(active);button.setAttribute('aria-pressed',String(active));
    button.textContent=active?'Pause image motion':'Play image motion';
  }
});
refreshFavourites();
