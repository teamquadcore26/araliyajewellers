/* Maintainer tool. Built HTML is committed to site/ and uploads as-is. */
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {env} from 'node:process';
import {fileURLToPath} from 'node:url';
import catalogue from '../site/assets/js/catalogue-data.js';
import portfolio from '../site/assets/js/portfolio-data.js';
import posts from '../site/assets/js/blog-data.js';
import { config } from '../site/assets/js/config.js';
import { h, button, media, card, categories, metalColours, metals, wordmark, heart, pathFor } from '../site/assets/js/ui.js';
import { articleBody, articleCard, portfolioBody, portfolioCard } from '../site/assets/js/entries.js';

const site = fileURLToPath(new URL('../site/',import.meta.url));
const rootUrl=(env.ARALIYA_SITE_URL || config.siteUrl).replace(/\/$/,'');
const basePath=rootUrl ? new URL(rootUrl).pathname.replace(/\/$/,'') : '';
const url=(path)=>rootUrl+path;
const icon=(name)=>`<span class="icon icon--${name}" aria-hidden="true"></span>`;
const link=(title,href,attrs='')=>`<a href="${h(href)}" ${attrs}>${h(title)}</a>`;
const linkFor=(values,type)=>values.map(v=>[v,'/jewellery/?'+new URLSearchParams({[type]:v})]);
const dropdown=(id,display,groups)=>`<button class="nav-menu" data-menu aria-label="${h(display)} options" aria-expanded="false" aria-controls="${id}" type="button"><span class="caret" aria-hidden="true"></span></button>
  <div class="dropdown" hidden id="${id}">${groups.map(([heading,links])=>`<div><h3>${h(heading)}</h3>${links.map(([title,href])=>link(title,href)).join('')}</div>`).join('')}</div>`;
const nav=[
  ['Jewellery','/jewellery/',dropdown('menu-jewellery','Jewellery',[
    ['Jewellery type',linkFor(categories,'category')],
    ['Gemstone',linkFor(['Diamond','Blue sapphire','Ruby','Emerald','Pink sapphire','Yellow sapphire'],'stone')],
    ['Metal',linkFor(metals,'metal')]
  ])],
  ['Bridal','/bridal/',dropdown('menu-bridal','Bridal',[
    ['Stone shape',linkFor(['Round','Oval','Cushion','Emerald','Pear','Princess','Heart'],'shape')],
    ['Gemstone',linkFor(['Diamond','Blue sapphire','Ruby','Emerald','Pink sapphire','Yellow sapphire'],'stone')],
    ['Ring style',[...linkFor(['Solitaire','Halo','Vintage','Nature inspired','Contemporary'],'style'),['Ring Atelier','/design/ring/']]]
  ])],
  ['Gemstones','/gemstones/',''],['Bespoke','/bespoke/',''],['Design in 3D','/design/',''],
  ['Our Story','/our-story/',dropdown('menu-story','Our Story',[
    ['Araliya',[['Our Story','/our-story/'],['Client Stories','/client-stories/']]],
    ['From the atelier',[['Portfolio','/portfolio/'],['Journal','/journal/']]],
    ['Get in touch',[['Contact','/contact/'],['Request a quote','/request-a-quote/']]]
  ])]
];
function header(active){
  return `<a class="skip" href="#main">Skip to content</a>
  <div class="top-line"><a href="/private-consultation/">Bespoke jewellery · Private consultations</a></div>
  <header class="header"><div class="header-inner">
    <button class="icon-btn mobile-toggle" data-mobile type="button" aria-label="Open menu">${icon('menu')}</button>
    ${wordmark()}
    <nav class="desktop-nav" aria-label="Main navigation"><ul class="nav-links">${nav.map(([name,href,menu])=>`<li>${link(name,href,active===href?'aria-current="page"':'')}${menu}</li>`).join('')}</ul></nav>
    <div class="header-actions">
      <button class="icon-btn" data-open-search type="button" aria-label="Search jewellery">${icon('search')}</button>
      <button class="icon-btn" data-open-wishlist type="button" aria-label="Wishlist">${heart}<span class="badge-count" data-count="wishlist" aria-hidden="true" hidden>0</span></button>
      <button class="icon-btn" data-open-bag type="button" aria-label="Inquiry bag">${icon('bag')}<span class="badge-count" data-count="bag" aria-hidden="true" hidden>0</span></button>
      <a href="/private-consultation/" class="button button--small button--outline header-appointment" data-whatsapp data-unconfigured-label="Book a consultation" data-fallback-href="/private-consultation/">Message on WhatsApp</a>
    </div>
  </div></header>`;
}
const footlists=[
  ['Explore',[['Jewellery','/jewellery/'],['Engagement & Bridal','/bridal/'],['Gemstones','/gemstones/'],['Our Story','/our-story/'],['Client Stories','/client-stories/']]],
  ['Work with Araliya',[['Design in 3D','/design/'],['Portfolio','/portfolio/'],['Journal','/journal/'],['Request a Quote','/request-a-quote/'],['Private Consultation','/private-consultation/'],['Contact','/contact/']]]
];
const trap='<div aria-hidden="true" class="visually-hidden-field"><label>Website<input name="companySite" type="text" tabindex="-1" autocomplete="off"></label></div>';
const formStatus='<p class="form-status" data-form-status role="status" aria-live="polite"></p>';
const footer=()=>`<footer class="footer"><div class="wrap">
  <div class="footer-grid"><div class="footer-intro">${wordmark()}<p class="small">Fully custom jewellery, made around the design you have in mind.</p></div>
  ${footlists.map(([heading,links])=>`<div><h2>${h(heading)}</h2><ul>${links.map(([t,u])=>'<li>'+link(t,u)+'</li>').join('')}</ul></div>`).join('')}
  <div class="footer-newsletter"><h2>Letters from Araliya</h2><p class="small">Design stories, new pieces and inspiration for your next commission.</p>
    <form data-form="newsletter" action="/api/araliya/newsletter" method="post">
      <label class="field" for="newsletter-email">Email address</label><div class="newsletter-fields">
      <input type="email" id="newsletter-email" name="email" placeholder="you@example.com" autocomplete="email" maxlength="254" required>
      <button type="submit" class="button button--small">Subscribe</button></div>
      <label class="filter-check"><input name="consent" type="checkbox" value="yes" required> I’d like to receive the newsletter.</label>
      ${trap}<div class="turnstile"></div>${formStatus}
    </form><p data-newsletter-offline class="small" hidden><a href="/journal/">Read the Journal</a> for updates and design notes.</p>
  </div></div><div class="footer-bottom"><span>© Araliya Jewellers</span><a href="/privacy/">Privacy Policy</a><a href="/contact/">Contact</a></div>
  </div></footer>`;
const dialog=`<dialog id="site-dialog" class="dialog" aria-labelledby="dialog-title"><div class="dialog-head">
  <h2 id="dialog-title">Araliya Jewellers</h2><button class="icon-btn" data-dialog-close type="button" aria-label="Close">${icon('close')}</button></div>
  <div class="dialog-body" data-dialog-body></div></dialog><p id="site-live" class="sr-only" role="status" aria-live="polite"></p>`;
const activeGroup=path=>path.startsWith('/jewellery/')?'/jewellery/':path.startsWith('/design/')?'/design/':path;
const canonicalPath=path=>path.endsWith('/index.html')?path.slice(0,-10):path;
function metadata(title,desc,path,image='hero',type='website',structured=null,noIndex=false){
  const name=title==='Araliya Jewellers'?title:title+' | Araliya Jewellers';
  const cover=url('/assets/images/'+image+'-840.webp');
  const schema=structured||{'@context':'https://schema.org','@type':'WebPage',name,description:desc,url:url(path),isPartOf:{'@type':'WebSite',name:'Araliya Jewellers',url:url('/')}};
  return `<title>${h(name)}</title>
  <meta name="description" content="${h(desc)}">
  ${noIndex?'<meta name="robots" content="noindex,follow" data-fallback-robots>':''}
  <link rel="canonical" href="${h(url(path))}">
  <meta property="og:type" content="${h(type)}">
  <meta property="og:site_name" content="Araliya Jewellers">
  <meta property="og:title" content="${h(name)}">
  <meta property="og:description" content="${h(desc)}">
  <meta property="og:url" content="${h(url(path))}">
  <meta property="og:image" content="${h(cover)}">
  <meta property="og:image:alt" content="${h(title)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${h(name)}">
  <meta name="twitter:description" content="${h(desc)}">
  <meta name="twitter:image" content="${h(cover)}">
  <script type="application/ld+json" id="page-schema">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>`;
}
function shell({path,title,description,type='website',image='hero',page='',body,schema,noIndex=false}){
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#fffdf9">
  ${metadata(title,description,canonicalPath(path),image,type,schema,noIndex)}
  <link rel="icon" href="/assets/images/favicon.png" type="image/png">
  ${page==='home'?'<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>':''}
  <link rel="stylesheet" href="/assets/css/site.css">
  <script type="module" src="/assets/js/pages.js"></script>
</head>
<body>
${header(activeGroup(path))}
<main id="main" tabindex="-1" data-page="${page}">${body}</main>
${footer()}
${dialog}
</body>
</html>
`;
}
const crumb=(name,parent)=>`<nav class="crumb" aria-label="Breadcrumb">${link('Home','/')}<span aria-hidden="true">/</span>${parent?link(parent[0],parent[1])+'<span aria-hidden="true">/</span>':''}<span aria-current="page">${h(name)}</span></nav>`;
const headline=(title,desc,label='',extra='',parent)=>`<section class="headline"><div class="wrap">${crumb(label||title.replace(/<[^>]+>/g,''),parent)}
  ${label?'<p class="eyebrow">'+h(label)+'</p>':''}<h1>${title}</h1><p class="lede">${desc}</p>${extra}</div></section>`;
const quoteButton=button('Request a quote','/request-a-quote/','button--outline');
const consultation=button('Book a consultation','/private-consultation/','button--outline');
const whatsappButton=`<a href="/contact/" class="button" data-whatsapp data-unconfigured-label="Talk to Araliya">Message on WhatsApp</a>`;
const commission=(title='What would you like to make?')=>`<section class="banner"><div class="wrap center stack"><h2>${title}</h2><p>Bring an idea, a photograph or a stone you already love. Araliya will help shape the next step.</p><div class="actions">${whatsappButton}${quoteButton}${consultation}</div></div></section>`;
const sourceLabels=(array)=>array.map(([image,title,desc,href])=>`<article class="tile"><a href="${h(href)}"><figure>${media(image,title)}</figure><h3>${h(title)}</h3></a><p class="tile-caption">${h(desc)}</p></article>`).join('');
const motionMedia=(image,alt)=>`<figure class="media-scene"><video controls playsinline preload="none" poster="/assets/images/${image}-840.webp" aria-label="${h(alt)}" data-motion-video>
  <source src="/assets/images/${image}-study.mp4" type="video/mp4">
  ${media(image,alt,{sizes:'(max-width: 680px) 95vw, 55vw'})}</video></figure>`;
const write=async (path,data)=>{
  const file=join(site,path.endsWith('/')?path+'index.html':path);
  await mkdir(dirname(file),{recursive:true});await writeFile(file,data);
};
const pages=[];
const add=(path,title,description,page,body,extra={})=>pages.push({path,title,description,page,body,...extra});

add('/','Araliya Jewellers','Commission fully custom rings, necklaces, earrings and other jewellery with Araliya Jewellers. Explore designs, choose gemstones and request a private consultation.','home',`
<section class="hero">
  <picture><source media="(max-width: 680px)" srcset="/assets/images/hero-mobile-480.webp 480w, /assets/images/hero-mobile-840.webp 840w" sizes="100vw">
    <img src="/assets/images/hero-1200.webp" srcset="/assets/images/hero-840.webp 840w, /assets/images/hero-1200.webp 1200w, /assets/images/hero-1536.webp 1536w" sizes="100vw" width="1536" height="1024" alt="Oval blue sapphire and diamond ring in yellow gold on pale limestone, an Araliya design concept" fetchpriority="high" decoding="async"></picture>
  <div class="wrap"><div class="hero-copy"><p class="eyebrow">Bespoke fine jewellery</p><h1>Jewellery made <em>to be yours.</em></h1>
    <p class="lede">A ring, a necklace, a pair of earrings. Bring an idea and make every detail your own.</p>
    <div class="actions">${button('Explore jewellery','/jewellery/')}${button('Design in 3D','/design/','button--outline')}</div>
  </div></div>
</section>
<section class="service-strip" aria-label="Bespoke services"><div class="wrap"><ul>
  <li><span class="service-emblem" aria-hidden="true">◇</span><span><b>Designed with you</b><small>From first idea to final detail</small></span></li>
  <li><span class="service-emblem" aria-hidden="true">✧</span><span><b>Made to order</b><small>Materials and fit chosen together</small></span></li>
  <li><span class="service-emblem" aria-hidden="true">○</span><span><b>Private consultations</b><small>Discuss the piece with Araliya</small></span></li>
</ul></div></section>
<section class="section"><div class="wrap"><div class="section-head"><div><p class="eyebrow">The collection</p><h2>A piece to make <em>your own.</em></h2></div><a class="text-link" href="/jewellery/">View all jewellery</a></div>
  <div class="card-grid" data-featured-pieces>${catalogue.filter(p=>p.featured).map(card).join('')}</div>
  <div class="category-row" aria-label="Jewellery categories">${categories.map(c=>`<a class="chip" href="/jewellery/?category=${encodeURIComponent(c)}">${h(c)}</a>`).join('')}</div>
</div></section>
<section class="section section--linen"><div class="wrap editorial"><div class="editorial-image">${media('workshop','Illustrative jeweller’s bench with a sapphire ring under inspection',{sizes:'(max-width: 680px) 95vw, 53vw'})}</div>
<div class="editorial-copy"><p class="eyebrow">The bespoke process</p><h2>From a first idea <em>to a finished piece.</em></h2>
<p>Start with a sketch, a photograph, an heirloom or a detail you keep coming back to. See how the stone, setting and proportions come together before you commit.</p>
<div class="actions">${button('Discover bespoke','/bespoke/')}${button('Try the 3D studio','/design/','button--outline')}</div></div></div></section>
<section class="section"><div class="wrap"><div class="section-head"><div><p class="eyebrow">Gemstone Library</p><h2>Begin <em>with colour.</em></h2></div><a class="text-link" href="/gemstones/">Explore gemstones</a></div>
<div class="gem-tiles">${['Blue sapphire','Emerald','Ruby','Pink sapphire','Yellow sapphire','Diamond'].map(g=>`<a class="chip" data-home-gem="${h(g)}" href="/gemstones/">${h(g)}</a>`).join('')}</div></div></section>
<section class="section section--cream"><div class="wrap editorial editorial--reversed"><div class="editorial-image editorial-image--tall">${media('bridal','Editorial bridal concept with ivory silk and gold jewellery',{sizes:'(max-width: 680px) 95vw, 49vw'})}</div>
<div class="editorial-copy"><p class="eyebrow">Engagement & bridal</p><h2>For the day.<br><em>For every day after.</em></h2><p>Explore engagement rings, wedding bands and wedding jewellery that can be designed together.</p>
<div class="actions">${button('Explore bridal','/bridal/')}${button('Design an engagement ring','/design/ring/','button--outline')}</div></div></div></section>
<section class="section--short"><div class="wrap"><div class="section-head"><div><p class="eyebrow">Jewellery in motion</p><h2>See the details <em>in light.</em></h2></div></div><div class="editorial"><div>${motionMedia('hero','Slow-moving study of the sapphire ring design concept')}</div><div class="editorial-copy"><h3>Find a detail to build on.</h3><p>Choose a shape, stone or finish that feels right, then bring it into the design studio.</p><div class="actions">${button('Open the 3D studio','/design/')}</div></div></div></div></section>
<section class="section--short section--cream"><div class="wrap"><div class="section-head"><div><p class="eyebrow">Inspiration</p><h2>Details worth <em>keeping.</em></h2></div><a href="/portfolio/" class="text-link">Explore the portfolio</a></div>
<div class="tiles">${sourceLabels([['sela','A pearl, worn close','Fine gold and a single pearl.','/jewellery/sela-pendant/'],['mira','A moment of colour','A step-cut stone in a low silhouette.','/jewellery/mira-ring/'],['aven','A shared detail','Two bands, shaped to wear together.','/jewellery/aven-bands/']])}</div></div></section>
${commission()}
`,{schema:{'@context':'https://schema.org','@type':'Organization',name:'Araliya Jewellers',url:url('/'),description:'Fully custom jewellery and private design consultations.',image:url('/assets/images/hero-840.webp')}});

const catalogueCards=catalogue.map(card).join('');
add('/jewellery/','Fine Jewellery','Browse made-to-order design concepts by category, metal, gemstone, stone shape and style from Araliya Jewellers.','catalogue',`
${headline('Fine <em>jewellery.</em>','Explore rings, earrings, bracelets, pendants and necklaces. Each design can be adapted around your choice of materials and fit.','Jewellery')}
<section class="wrap section--short" data-catalogue>
<div class="section-head"><div><h2>Explore the collection</h2>${config.catalogueIsIllustrative?'<p class="small">Design concepts · Price on request</p>':''}</div></div>
<div class="category-row" aria-label="Jewellery categories">${['',...categories].map(c=>`<a class="chip" data-category-chip="${h(c)}" href="/jewellery/${c?'?category='+encodeURIComponent(c):''}">${h(c||'All jewellery')}</a>`).join('')}</div>
<div class="catalog">
  <aside class="filters" id="catalogue-filters" aria-label="Filter jewellery"><div class="filters-top"><b>Refine</b><button class="button button--plain button--small" type="button" data-clear-filters>Clear all</button></div><div data-filters-body></div></aside>
  <div><div class="toolbar"><label class="field">Search catalogue<input type="search" data-catalogue-search placeholder="Try an oval sapphire"></label><label class="field">Sort by<select data-catalogue-sort><option value="featured">Featured</option><option value="name">Name A–Z</option><option value="newest">Newest designs</option></select></label></div>
  <button class="button button--outline button--small filters-trigger" type="button" data-toggle-filters aria-controls="catalogue-filters" aria-expanded="false">Filters</button>
  <p class="results-count" data-results-count role="status">${catalogue.length} designs</p><div class="card-grid" data-catalogue-grid>${catalogueCards}</div></div>
</div></section>
<section class="section--short section--cream"><div class="wrap editorial"><div class="editorial-image">${media('liora','A fine pearl and gold necklace concept')}</div><div class="editorial-copy"><p class="eyebrow">Jewellery for a gift</p><h2>Choose something <em>personal.</em></h2><p>Tell Araliya what the gift is for, how it might be worn and when you need it.</p><div class="actions">${button('Book a gift consultation','/private-consultation/?topic=gift')}</div></div></div></section>${commission()}
`);
for(const p of catalogue){
  add(pathFor('jewellery',p.slug),p.title,p.description,'piece',`<section class="wrap section--short">${crumb(p.title,['Jewellery','/jewellery/'])}<div class="product"><div class="editorial-image">${media(p.image,p.alt,{priority:true,sizes:'(max-width: 680px) 95vw, 52vw'})}</div><div><p class="eyebrow">Made to order</p><h1>${h(p.title)}</h1><p class="lede">${h(p.description)}</p><p>Price on request</p><div class="actions">${quoteButton}</div></div></div></section>`,{image:p.image,schema:{'@context':'https://schema.org','@type':'Product',name:p.title,description:p.description,brand:{'@type':'Brand',name:'Araliya Jewellers'},image:url('/assets/images/'+p.image+'-840.webp'),category:p.category,url:url(pathFor('jewellery',p.slug))}});
}

const bridalCards=[
  ['Everyday Vows','The essentials','An engagement ring and bands designed together.'],
  ['The Engagement Edit','For the proposal','A ring and selected jewellery for the celebration.'],
  ['The Bridal Suite','For the ceremony','A coordinated ring, earrings, necklace and bracelet.'],
  ['The Wedding Collection','The complete set','Jewellery for the ceremony and the occasions around it.']
];
add('/bridal/','Engagement & Bridal','Explore made-to-order engagement rings, wedding bands and bridal jewellery. Design a ring in 3D or arrange a bridal consultation.','bridal',`
${headline('Engagement <em>& bridal.</em>','From the proposal to the ceremony, design pieces that belong to the way you celebrate.','Engagement & Bridal','<div class="actions">'+button('Design an engagement ring','/design/ring/')+consultation+'</div>')}
<section class="section--short"><div class="wrap editorial"><div class="editorial-image editorial-image--tall">${media('bridal','Bridal jewellery concept worn with ivory silk',{priority:true,sizes:'(max-width: 680px) 95vw, 52vw'})}</div><div class="editorial-copy"><p class="eyebrow">Made around you</p><h2>Jewellery for the <em>occasion you have in mind.</em></h2><p>Start with one piece or plan a set together. Araliya can talk through fit, finishes, gemstone choices and the date you’re working towards.</p><div class="actions">${button('Request a bridal consultation','/private-consultation/?topic=bridal')}</div></div></div></section>
<section class="section--short section--cream"><div class="wrap"><div class="section-head"><h2>Bridal collections</h2></div><div class="four-grid">
  ${bridalCards.map(([name,mood,desc],i)=>`<article class="info-card bridal-card"><p class="smallcaps">${h(mood)}</p><h3>${h(name)}</h3><p>${h(desc)}</p><button type="button" class="button button--outline button--small" data-bridal="${i}">View collection</button></article>`).join('')}
</div></div></section>
<section class="section--short"><div class="wrap"><h2>Begin with a shape.</h2><p>Find pieces with the stone outline you have in mind.</p><div class="category-row">${linkFor(['Round','Oval','Cushion','Emerald','Pear','Princess','Heart','Marquise','Radiant','Asscher'],'shape').map(([t,u])=>`<a class="chip" href="${h(u)}">${h(t==='Emerald'?'Emerald cut':t)}</a>`).join('')}</div></div></section>
${commission('Discuss your bridal jewellery.')}
`,{image:'bridal'});

add('/gemstones/','Gemstone Library','Explore gemstone colours, cuts, birthstones and care notes. Start a 3D design with a supported stone or ask Araliya about sourcing.','gemstones',`
${headline('A library <em>of colour.</em>','Explore how different stones, cuts and colours could shape your next piece. Ask Araliya about availability, treatment and care for the stone you choose.','Gemstones','<nav class="category-row" data-family-links aria-label="Gemstone families"></nav>')}
<section class="section--short"><div class="wrap" id="gem-filters"><div class="section-head"><h2>Find a gemstone</h2></div>
<div class="toolbar"><label class="field">Gemstone<select data-gem-stone></select></label><label class="field">Stone cut<select data-gem-cut></select></label><button class="button button--outline button--small" type="button" data-clear-gems>Clear filters</button></div>
<p class="results-count" role="status" data-gem-count></p><div data-gem-rows></div>
<p class="small">Gem images are illustrative. Read more about gemstone properties and care at <a href="https://www.gia.edu/gem-encyclopedia">GIA Gem Encyclopedia</a>.</p>
</div></section>
<section class="section--short section--cream"><div class="wrap"><div class="section-head"><h2>Discover the shapes.</h2></div><p>Choose a shape to see gemstone profiles suitable for further design discussion.</p><div class="category-row" data-cut-links></div></div></section>
<section class="section--short"><div class="wrap"><div class="section-head"><h2>Find your birthstone.</h2></div><div class="birthstones" data-birthstones></div><p class="small">The guide shows a selection of stones for each month. <a href="https://www.gia.edu/birthstones">GIA Birthstones</a></p></div></section>
${commission('Build a piece around a stone.')}
`,{image:'gem-blue-sapphire'});

const process=[
  ['The conversation','Tell us how the piece will be worn. Share a sketch, photo, heirloom or occasion.'],
  ['The materials','Discuss stone colour, cut and scale, and choose a metal and setting that suit the brief.'],
  ['The design','Review the proportions and refine the details before you proceed.'],
  ['The making','Confirm fit, timing and quotation with Araliya. The agreed design then goes into making.']
];
const faq=(rows)=>`<div class="accordion">${rows.map(([q,a])=>`<details><summary>${h(q)}</summary><p>${h(a)}</p></details>`).join('')}</div>`;
add('/bespoke/','Bespoke Jewellery','See how to commission a custom ring, necklace, bracelet, pendant or pair of earrings with Araliya Jewellers.','bespoke',`
${headline('Your idea, <em>made into jewellery.</em>','Start wherever you are in the process. A sketch, an heirloom or a few details that matter to you are enough for a first conversation.','Bespoke Jewellery','<div class="actions">'+button('Start a 3D design','/design/')+button('Share inspiration','/request-a-quote/#inspiration','button--outline')+'</div>')}
<section class="section--short"><div class="wrap"><div class="section-head"><h2>How a commission works.</h2></div><div class="four-grid">${process.map(([title,copy])=>`<article class="info-card"><h3>${h(title)}</h3><p>${h(copy)}</p></article>`).join('')}</div></div></section>
<section class="section section--linen"><div class="wrap editorial"><div>${motionMedia('workshop','Slow-moving illustrative study of jewellery work at a bench')}</div><div class="editorial-copy"><p class="eyebrow">Design Studio</p><h2>See how a choice <em>changes the piece.</em></h2><p>Try a different stone, setting or metal in the browser. Carry the combination you like into your inquiry.</p><div class="actions">${button('Open Design in 3D','/design/')}${button('Explore the Ring Atelier','/design/ring/','button--outline')}</div></div></div></section>
<section class="section--short"><div class="wrap editorial"><div class="editorial-copy"><h2>Bring what <em>inspires you.</em></h2><p>Upload a sketch or reference, share a link and tell Araliya what you like about it. An engraving, a date or a stone you’d like to reset can be part of the brief.</p><div class="actions">${button('Add inspiration','/request-a-quote/#inspiration')}</div></div>
<div><h3>Before you enquire</h3>${faq([['Do I need a finished design?','An idea or a few references are enough. Share the details you’d like help developing.'],['What affects the quote?','The stone, metal, design complexity and dimensions all influence the quotation. Araliya will review the options with you.'],['What if I have a date in mind?','Include it in your enquiry so Araliya can confirm whether the design and timing are feasible.']])}</div></div></section>
${commission()}
`,{image:'workshop'});

function studio(mode){
  const advanced=mode==='ring';
  return `<section class="wrap section--short"><div class="stage-wrap" data-designer="${mode}">
    <div class="stage"><figure class="viewer"><canvas tabindex="0" aria-label="Interactive jewellery preview. Arrow keys rotate. Plus and minus zoom. Home resets the view."></canvas>
      ${media('nila','Concept image of a sapphire ring in yellow gold',{priority:true}).replace('<img','<img class="viewer-fallback"')}
      <figcaption class="viewer-note" data-preview-status>Loading the 3D preview…</figcaption>
    </figure><div class="view-controls" aria-label="3D view controls">
    ${[['three-quarter','Three-quarter'],['top','Top'],['profile','Profile'],['spin','360° spin'],['plus','Zoom in'],['minus','Zoom out'],['reset','Reset view']].map(([k,label])=>`<button type="button" class="chip" data-view="${k}" ${k==='spin'?'aria-pressed="false"':''}>${label}</button>`).join('')}
    </div><p class="small">This is a concept preview. Araliya will confirm the proportions, finish, availability and price with you.</p></div>
    <div class="designer"><p class="eyebrow">${advanced?'Ring Atelier':'Design in 3D'}</p><h2>Your design</h2>
      ${advanced?'':'<div class="steps" data-steps aria-label="Design steps"></div><p class="small" data-design-position aria-live="polite"></p>'}
      <div ${advanced?'':'class="step-pane"'} data-design-options></div>
      ${advanced?'':'<div class="step-controls"><button type="button" class="button button--small button--outline" data-step-back>Back</button><button type="button" class="button button--small" data-step-next>Continue</button></div>'}
      <div class="design-summary"><strong>Design summary</strong><p data-summary aria-live="polite"></p></div>
      <div class="actions"><a class="button" data-design-quote href="/request-a-quote/?from=design">Request this design</a>
       <a class="button button--outline" data-design-whatsapp href="/contact/" hidden>Send via WhatsApp</a></div>
      <div class="actions">
        <button type="button" class="button button--plain" data-design-download>Download brief</button>
        <button type="button" class="button button--plain" data-preview-export hidden>Save 3D preview</button>
        <button type="button" class="button button--plain" data-design-share>Copy design link</button>
        <button type="button" class="button button--plain" data-design-reset>Reset design</button>
        <a class="text-link" data-add-inspiration href="/request-a-quote/?from=design#inspiration">Add inspiration</a>
        ${advanced?'<a class="text-link" href="/design/">Back to guided designer</a>':'<a class="text-link" data-advanced-link href="/design/ring/">Open the advanced Ring Atelier</a>'}
      </div>
      <input type="text" data-copy-fallback aria-label="Design link" readonly hidden><p data-designer-status role="status" class="form-status"></p>
    </div>
  </div></section>`;
}
add('/design/','3D Jewellery Designer','Create a personal ring, pendant or earring concept in Araliya’s interactive 3D jewellery designer, then download your brief or request a quote.','designer',`
${headline('Design it <em>in 3D.</em>','Choose a piece, metal, gemstone and cut. Rotate the preview, adjust your choices, and send Araliya a brief when you are ready.','Design Studio')}
${studio('guided')}
<section class="banner"><div class="wrap center stack"><h2>Designing a ring?</h2><p>Open the Ring Atelier to refine your setting, dimensions, ring size and engraving.</p><div class="actions">${button('Open the Ring Atelier','/design/ring/')}${button('Discuss a design from scratch','/bespoke/','button--outline')}</div></div></section>`);
add('/design/ring/','Ring Atelier','Preview an engagement ring or a personal ring concept with 3D settings, stone sizes, gold finishes, band widths, ring size and engraving options.','ring-designer',`
${headline('The Ring <em>Atelier.</em>','Choose a setting, explore different proportions, and see the ring from every angle before you send an inquiry.','Ring Atelier','',['Design in 3D','/design/'])}
${studio('ring')}
`);

const portfolioDescription='Explore design studies and commissioned jewellery from Araliya, with photographs and ideas for your own piece.';
add('/portfolio/','Portfolio',portfolioDescription,'portfolio',`
${headline('The Araliya <em>portfolio.</em>','Explore design studies and published commissions, and see how a detail from one piece could inspire your own.','Portfolio')}
<section class="section--short"><div class="wrap"><div class="category-row" data-portfolio-categories aria-label="Filter portfolio"></div><div class="tiles section-gallery" data-portfolio-grid>${portfolio.map(portfolioCard).join('')}</div></div></section>${commission('Turn an idea into your own piece.')}
`);
for(const p of portfolio)add(pathFor('portfolio',p.slug),p.title,p.shortDescription,'commission',portfolioBody(p),{image:p.featuredImage});
add('/portfolio/_entry.html','Commission','Explore an Araliya jewellery commission or design study.','commission',`<section class="wrap section"><h1>Jewellery commission</h1><p><a href="/portfolio/">Explore the portfolio</a></p></section>`,{noIndex:true});
add('/jewellery/_entry.html','Jewellery Design','Explore an Araliya made-to-order jewellery design.','piece',`<section class="wrap section"><h1>Jewellery design</h1><p><a href="/jewellery/">Explore the catalogue</a></p></section>`,{noIndex:true});

add('/our-story/','Our Story','Meet Araliya Jewellers and learn how our approach to custom jewellery brings a client’s idea into the design process.','story',`
${headline('The story <em>behind the piece.</em>','Araliya Jewellers is built around a simple idea. The piece should reflect the person who will wear it.','Our Story')}
<section class="section--short"><div class="wrap editorial"><div class="editorial-image editorial-image--tall">${media('workshop','Illustrative view of jewellery design work at a bench',{priority:true,sizes:'(max-width: 680px) 95vw, 52vw'})}</div><div class="editorial-copy"><p class="eyebrow">The Araliya approach</p><h2>Design starts <em>with listening.</em></h2><p>Some clients arrive with every detail in mind. Others bring the feeling of a piece or a stone they want to build around. Both are a starting point for the same conversation.</p><p>Araliya makes custom rings, necklaces, earrings and other jewellery around each client’s choices. A private consultation is an opportunity to talk through the details.</p><div class="actions">${button('Explore the bespoke process','/bespoke/')}</div></div></div></section>
<section class="section--short section--cream"><div class="wrap editorial editorial--reversed"><div class="editorial-image">${media('nila','Illustrative oval sapphire ring design study on pale stone')}</div><div class="editorial-copy"><p class="eyebrow">A design study</p><h2>Blue sapphire, <em>warm gold.</em></h2><p>An oval stone and a fine band show how colour and proportion can carry the character of a design.</p><div class="actions">${button('See the design study','/portfolio/blue-sapphire-in-warm-gold/','button--outline')}${button('Client Stories','/client-stories/','button--outline')}</div></div></div></section>${commission('Tell us what you have in mind.')}
`,{image:'workshop'});

add('/client-stories/','Client Stories','Explore Araliya’s featured design studies, the stories behind custom jewellery and how to start a personal commission.','stories',`
${headline('Made for <em>someone.</em>','Every commission begins with a person and a reason. Client stories are published with permission.','Client Stories')}
<section class="section--short"><div class="wrap"><div class="section-head"><div><h2>Design stories</h2><p>Explore concept studies from the Araliya portfolio.</p></div><a class="text-link" href="/portfolio/">View the portfolio</a></div>
<div class="tiles">${portfolio.map(portfolioCard).join('')}</div></div></section>${commission()}
`);

add('/journal/','Journal','Read the Araliya Journal for gemstone inspiration, design advice and practical guides to commissioning custom jewellery.','journal',`
${headline('The Araliya <em>Journal.</em>','Design inspiration, gemstone notes and guides for commissioning your own jewellery.','Journal')}
<section class="section--short"><div class="wrap"><div class="category-row" data-journal-categories aria-label="Filter articles"></div><div class="tiles section-gallery" data-journal-grid>${posts.map(articleCard).join('')}</div></div></section>
`);
for(const p of posts)add(pathFor('journal',p.slug),p.seoTitle,p.metaDescription,'article',articleBody(p),{
  image:p.featuredImage,type:'article',schema:{'@context':'https://schema.org','@type':'BlogPosting',headline:p.title,description:p.metaDescription,author:{'@type':'Organization',name:p.author},publisher:{'@type':'Organization',name:'Araliya Jewellers'},datePublished:p.publishDate,image:url('/assets/images/'+p.featuredImage+'-840.webp'),mainEntityOfPage:url(pathFor('journal',p.slug))}
});
add('/journal/_entry.html','Journal Article','Read design advice and gemstone notes in the Araliya Journal.','article',`<section class="wrap section"><h1>Journal article</h1><p><a href="/journal/">Explore the Journal</a></p></section>`,{noIndex:true});

add('/contact/','Contact','Contact Araliya Jewellers about a custom jewellery design, quote or private consultation.','contact',`
${headline('Let’s talk <em>jewellery.</em>','Share an idea or tell us about the piece you have in mind.','Contact')}
<section class="section--short"><div class="wrap"><div class="four-grid" data-contact-options>
<div class="info-card" data-whatsapp-card hidden><h3>WhatsApp</h3><p>Send a message and share the first details of the piece.</p><div class="actions"><a class="button button--outline" href="/request-a-quote/" data-whatsapp>Message on WhatsApp</a><a data-business-email hidden></a></div></div>
<div class="info-card"><h3>Request a quote</h3><p>Send the type of jewellery, your design idea and your contact details.</p><div class="actions">${quoteButton}<a data-business-email hidden></a></div></div>
<div class="info-card"><h3>Private consultation</h3><p>Tell Araliya what you’d like to discuss and the times that work for you.</p><div class="actions">${consultation}</div></div>
<div class="info-card"><h3>Bring a design</h3><p>Explore a ring, earrings or pendant with the 3D preview.</p><div class="actions">${button('Design in 3D','/design/','button--outline')}</div></div>
</div></div></section>
`);
const field=(label,name,type='text',required=false,extra='')=>`<label class="field">${label}${required?' *':''}<input type="${type}" name="${name}" ${required?'required':''} ${extra}></label>`;
const select=(label,name,v,required=false)=>`<label class="field">${label}${required?' *':''}<select name="${name}" ${required?'required':''}>${v.map(a=>`<option value="${h(a)}">${h(a||'Please choose')}</option>`).join('')}</select></label>`;
const textArea=(label,name,required=false,max=2200)=>`<label class="field full">${label}${required?' *':''}<textarea name="${name}" maxlength="${max}" ${required?'required':''}></textarea></label>`;
const nameEmail=`${field('Full name','name','text',true,'autocomplete="name" maxlength="100"')}${field('Email','email','email',true,'autocomplete="email" maxlength="254"')}`;
const quotation=`<form data-form="quote" action="/api/araliya/quote" method="post" enctype="multipart/form-data" class="form-card"><h2>Your jewellery brief</h2><p class="small">Fields marked * are required.</p><div class="fields">
${nameEmail}${field('Phone','phone','tel',false,'autocomplete="tel" maxlength="35"')}
${select('Piece type','type',['','Ring','Earrings','Necklace','Pendant','Bracelet','Other'],true)}
${field('Budget and currency','budget','text',false,'maxlength="100" placeholder="Optional"')}
${field('Target date','date','date')}
${textArea('Tell us about your idea','message',true)}
${textArea('Selected designs or details','selection',false,3000)}
<div class="full" id="inspiration"><label class="field">Reference link<input type="url" name="reference" maxlength="500" placeholder="https://"></label>
<div class="upload-zone"><label class="upload-area"><span><strong>Add inspiration photos</strong><br>Choose or drop up to four JPG, PNG or WebP images.</span>
<input type="file" name="photos" multiple data-upload accept="image/jpeg,image/png,image/webp"></label><div data-upload-list class="upload-list"></div><p class="form-status" data-upload-status role="status"></p></div>
<p class="small">Your selected photos are shared with Araliya when you send this inquiry.</p></div>
<label class="filter-check full"><input type="checkbox" name="consent" value="yes" required> I agree that Araliya can use these details to reply to my inquiry.</label></div>
${trap}<div class="turnstile"></div><div class="actions"><button type="submit" class="button">Send quote request</button><a class="text-link" href="/privacy/">Privacy Policy</a></div>${formStatus}</form>`;
add('/request-a-quote/','Request a Quote','Share your sketch, reference photos, gemstone and design preferences to request a bespoke jewellery quote from Araliya Jewellers.','quote',`
${headline('Request <em>a quote.</em>','Tell Araliya about your piece. Keep the details simple or attach references and a 3D design brief.','Bespoke Inquiry')}
<section class="section--short"><div class="wrap feature-form"><aside class="stack"><h2>Start with an idea.</h2><p>Tell us what you want to make, how you’d like it to look and whether it is for a particular date. Araliya will review the brief and contact you about the next step.</p><p><a href="/design/">Explore Design in 3D</a> to bring your selections into this form.</p><div class="actions">${whatsappButton}${consultation}</div></aside>${quotation}</div></section>`);

const appointment=`<form data-form="consultation" action="/api/araliya/consultation" method="post" class="form-card"><h2>Request an appointment</h2><p class="small">Fields marked * are required.</p><div class="fields">
${nameEmail}${field('Phone','phone','tel',false,'autocomplete="tel" maxlength="35"')}
${select('Consultation topic','topic',['','Bespoke design','Engagement & bridal','Collection viewing','Gemstone selection','Gift consultation','General inquiry'],true)}
${field('Preferred date','date','date',true)}
${select('Preferred time','time',['','Morning','Afternoon','Evening','Flexible'],true)}
${select('Meeting format','format',['','In person','Virtual consultation','Either'],true)}
${field('Piece of interest','piece','text',false,'maxlength="140"')}
${textArea('Anything you’d like us to know','message')}
${textArea('Selected designs or details','selection',false,3000)}
<label class="filter-check full"><input type="checkbox" name="consent" value="yes" required> I agree that Araliya can use these details to reply to my request.</label></div>
${trap}<div class="turnstile"></div><div class="actions"><button type="submit" class="button">Send appointment request</button><a class="text-link" href="/privacy/">Privacy Policy</a></div>${formStatus}</form>`;
add('/private-consultation/','Private Consultation','Request an in-person or virtual consultation with Araliya Jewellers for a custom design, bridal jewellery or gemstone selection.','consultation',`
${headline('A private <em>consultation.</em>','A conversation about a custom piece, a stone you want to work with or jewellery for an upcoming occasion.','Private Consultation')}
<section class="section--short"><div class="wrap feature-form"><aside class="stack"><h2>Make time to <em>explore.</em></h2><p>Bring an idea, references or questions. We can discuss how a piece will be worn, what is technically possible and what comes next.</p><p>Tell us which times and meeting format suit you. Araliya will contact you to confirm an appointment.</p></aside>${appointment}</div></section>`);

add('/privacy/','Privacy Policy','Read how Araliya Jewellers handles online inquiries, inspiration photos, saved designs and newsletter signups.','privacy',`
${headline('Privacy <em>policy.</em>','How information is used when you contact Araliya or use the site’s tools.','Privacy Policy')}
<article class="wrap section--short prose">
<h2>Inquiries and consultations</h2><p>When you submit a form, the information you provide is used to review your request and respond. It may include contact details, design selections, notes, contact preferences and inspiration photos you choose to attach. Share only images you have permission to provide.</p>
<h2>Local preferences</h2><p>The wishlist and inquiry bag use your browser’s local storage. The design brief may be kept for the duration of your browser session so it can be included in a form. You can remove saved items or clear site data in your browser.</p>
<h2>Newsletter</h2><p>When signup is available, your email address is used to send a confirmation and, after you opt in, the newsletter. You can unsubscribe from a newsletter email.</p>
<h2>Service providers</h2><p>Hosting, email delivery and spam prevention providers process the information needed to perform their services. A WhatsApp link opens WhatsApp, where you can choose whether to send the prepared message.</p>
<h2>Contact</h2><p><a href="/contact/">Contact Araliya Jewellers</a> about questions concerning your information.</p>
</article>`);
add('/404.html','Page Not Found','Find the Araliya Jewellers catalogue, bespoke design experience and contact pages.','404',`
<section class="wrap section"><p class="eyebrow">Page unavailable</p><h1>Page not found.</h1><p class="lede">The page you were looking for may have moved.</p><div class="actions">${button('Browse jewellery','/jewellery/')}${button('Go to the homepage','/','button--outline')}<button class="button button--outline" data-open-search type="button">Search jewellery</button></div></section>`,{noIndex:true});

function pageLinks(html,path) {
  // Error and rewrite templates may be served at a different URL from their file.
  const relocatable=path!=='/404.html'&&!path.endsWith('/_entry.html');
  const depth=path.split('/').filter(Boolean).length;
  const fromRoot=depth?'../'.repeat(depth):'./';
  const local=href=>href.startsWith('/api/')?href:relocatable?fromRoot+href.slice(1):basePath+href;

  return html.replace(/(?<=\s)(href|src|srcset|poster)="([^"]*)"/g,(attribute,key,value)=>{
    if(key==='srcset') {
      const candidates=value.split(',').map(entry=>entry.trim().replace(/^\/(?!\/)[^\s]+/,local));
      return key+'="'+candidates.join(', ')+'"';
    }
    return /^\/(?!\/)/.test(value)?key+'="'+local(value)+'"':attribute;
  });
}

await Promise.all(pages.map(p=>write(p.path,pageLinks(shell(p),p.path))));
const indexes=pages.filter(p=>!p.noIndex).map(p=>p.path);
await write('/assets/search-paths.json',JSON.stringify(indexes,null,2)+'\n');
if(rootUrl){
  const loc=indexes.map(p=>`  <url><loc>${h(url(p))}</loc></url>`).join('\n');
  await write('/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+loc+'\n</urlset>\n');
}
await write('/robots.txt','User-agent: *\nAllow: /\nDisallow: /api/\n'+(rootUrl?'Sitemap: '+url('/sitemap.xml')+'\n':''));
console.log('Rendered '+pages.length+' HTML files.');
