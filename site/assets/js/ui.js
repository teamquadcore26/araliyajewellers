const assetRoot = new URL('../../', import.meta.url);

// The module is served from site/assets/js/, including on project sites.
export function sitePath(path) {
  if (!path.startsWith('/') || path.startsWith('//') || assetRoot.protocol === 'file:') return path;
  return assetRoot.pathname.slice(0, -1) + path;
}

export const h = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c]);
export const list = values => (values||[]).map(h).join(', ');
export const slug = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const pathFor = (group,id) => sitePath('/'+group+'/'+encodeURIComponent(id)+'/');
export const dateLabel = date => date && new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
export const media = (name,alt='',opts={}) => {
  const key=/^[a-z0-9-]+$/.test(name)?name:'nila';
  const src = sitePath('/assets/images/'+key);
  return '<img src="'+src+'-840.webp" srcset="'+src+'-480.webp 480w, '+src+'-840.webp 840w" sizes="'+(opts.sizes||'(max-width: 680px) 50vw, (max-width: 1020px) 42vw, 33vw')+'" width="840" height="720" alt="'+h(alt)+'" '+(opts.priority?'fetchpriority="high"':'loading="lazy"')+' decoding="async">';
};
export const button = (label,href,tone='')=>'<a class="button '+tone+'" href="'+h(href)+'">'+h(label)+'</a>';
export const metaTag = (key,value)=> '<meta property="'+h(key)+'" content="'+h(value)+'">';
export const categories = ['Rings','Earrings','Bracelets','Pendants','Necklaces'];
export const stones = ['Diamond','Blue sapphire','Ruby','Emerald','Pink sapphire','Yellow sapphire','Aquamarine','Teal sapphire','Padparadscha'];
export const metals = ['Yellow gold','White gold','Rose gold','Platinum','Silver'];
export const styles = ['Solitaire','Halo','Classic','Contemporary','Vintage','Nature inspired'];
export const metalColours = {'Yellow gold':'#d4af73','White gold':'#d5d3ce','Rose gold':'#c99180','Platinum':'#babfc4','Silver':'#e0deda'};
export const heart = '<span class="icon icon--heart" aria-hidden="true">♡</span>';
export const card = p => `<article class="piece-card">
    <div class="card-media">
      <a class="piece-image-link" href="${pathFor('jewellery',p.slug)}" aria-label="${h(p.title)}">${media(p.image,p.alt)}</a>
      <button class="icon-btn fav" type="button" aria-label="Save ${h(p.title)} to wishlist" aria-pressed="false" data-favourite="${h(p.slug)}">${heart}</button>
      <button class="button button--small quick" data-quick="${h(p.slug)}" type="button" aria-label="Quick view of ${h(p.title)}">Quick view</button>
    </div>
    <h3><a href="${pathFor('jewellery',p.slug)}">${h(p.title)}</a></h3>
    <p class="meta">${h(p.stone)} · ${h(p.category)}</p>
    <p class="price">Price on request</p>
    <div class="swatches" aria-label="Available metal tones">${metals.slice(0,3).map(m=>`<span class="swatch" title="${h(m)}" style="--swatch:${metalColours[m]}"></span>`).join('')}</div>
  </article>`;
export const svgFreeMark = '<span class="mark" aria-hidden="true">'+[0,1,2,3,4].map(i=>'<i style="--petal:'+i+'"></i>').join('')+'</span>';
export const wordmark = () => `<a class="wordmark" href="${sitePath('/')}" aria-label="Araliya Jewellers home">${svgFreeMark}<span><strong>ARALIYA</strong><small>JEWELLERS</small></span></a>`;
export const empty = msg => '<p class="note" role="status">'+h(msg)+'</p>';
export const matches = (p, input) => String(input).toLowerCase().trim().split(/\s+/).every(term=>[
  p.title,p.category,p.stone,p.metal,p.shape,p.style,p.description
].join(' ').toLowerCase().includes(term));
export function readStore(key,fallback,session=false) {
  try {const v=(session?sessionStorage:localStorage).getItem('araliya.'+key); return v?JSON.parse(v):fallback;}
  catch { return fallback; }
}
export function writeStore(key,value,session=false){
  try { (session?sessionStorage:localStorage).setItem('araliya.'+key,JSON.stringify(value)); }
  catch { /* The current page and printable brief still work. */ }
}
export function downloadText(filename,body){
  const url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function updateMeta(title,description,image,type='website'){
  const full=title+' | Araliya Jewellers';
  document.title=full;
  document.querySelector('meta[name=description]')?.setAttribute('content',description);
  const url=location.origin+location.pathname;
  const rel=document.querySelector('link[rel=canonical]');
  if(rel)rel.href=url;
  for(const [key,value] of Object.entries({'og:title':full,'og:description':description,'og:image':new URL(sitePath('/assets/images/'+image+'-840.webp'),location.href).href,'og:type':type,'og:url':url,'twitter:title':full,'twitter:description':description,'twitter:image':new URL(sitePath('/assets/images/'+image+'-840.webp'),location.href).href})){
    document.querySelector('meta[property="'+key+'"],meta[name="'+key+'"]')?.setAttribute('content',value);
  }
}
