import { h, media, list, pathFor, sitePath, dateLabel, button, empty } from './ui.js';

export function portfolioCard(project){
  const tag=project.status==='concept'?'Design study':project.category;
  return `<article class="tile">
    <a href="${pathFor('portfolio',project.slug)}"><figure>${media(project.featuredImage,project.title)}</figure>
    <p class="smallcaps entry-tag">${h(tag)}</p><h3>${h(project.title)}</h3></a><p class="tile-caption">${h(project.shortDescription)}</p>
  </article>`;
}
export function articleCard(post){
  return `<article class="tile"><a href="${pathFor('journal',post.slug)}"><figure>${media(post.featuredImage,post.title)}</figure>
    <p class="smallcaps entry-tag">${h(list(post.categories))}</p><h3>${h(post.title)}</h3></a><p class="tile-caption">${h(post.excerpt)}</p></article>`;
}
export function portfolioBody(project){
  if(!project)return empty('This project is unavailable. See other pieces in the portfolio.');
  const info=[
    ['Type',project.category],['Client',project.client],['Completed',dateLabel(project.completionDate)],
    ['Services',list(project.services)],['Design tools',list(project.technologies)]
  ];
  const gallery=Array.from(new Set([project.featuredImage,...project.galleryImages]));
  const link=project.websiteUrl&&/^https?:\/\//.test(project.websiteUrl)?button('Visit project website',project.websiteUrl,'button--outline'):'';
  return `<section class="wrap section--short"><nav class="crumb" aria-label="Breadcrumb"><a href="${sitePath('/')}">Home</a><span aria-hidden="true">/</span><a href="${sitePath('/portfolio/')}">Portfolio</a></nav>
    <div class="product"><div class="editorial-image">${media(project.featuredImage,project.title,{priority:true,sizes:'(max-width: 680px) 95vw, 52vw'})}</div>
    <div><p class="eyebrow">${project.status==='concept'?'Design study':'Commission'}</p><h1>${h(project.title)}</h1><p class="lede">${h(project.shortDescription)}</p>
      <p>${h(project.fullDescription)}</p><dl class="specs">${info.filter(([,v])=>v).map(([a,b])=>`<div><dt>${h(a)}</dt><dd>${h(b)}</dd></div>`).join('')}</dl>
      <div class="actions"><a class="button" data-entry-brief="${h(project.title)}" href="${sitePath('/request-a-quote/?from=portfolio')}">Enquire about a similar piece</a>${link}</div></div>
    </div>
    ${gallery.length>1?`<div class="section--short"><h2>Design details</h2><div class="tiles section-gallery">${gallery.map((image,i)=>`<button class="gallery-tile" type="button" data-entry-image="${h(image)}" data-image-title="${h(project.title)}">${media(image,project.title+' · view '+(i+1))}</button>`).join('')}</div></div>`:''}
    </section>`;
}
export function articleBody(post){
  if(!post)return empty('This article is unavailable. Browse the Journal for more guides.');
  return `<article class="wrap section--short"><div class="prose"><nav class="crumb" aria-label="Breadcrumb"><a href="${sitePath('/')}">Home</a><span aria-hidden="true">/</span><a href="${sitePath('/journal/')}">Journal</a></nav>
    <p class="eyebrow">${list(post.categories)}</p><h1>${h(post.title)}</h1>
    <p class="small">${h(post.author)} · <time datetime="${h(post.publishDate)}">${h(dateLabel(post.publishDate))}</time></p>
    <p class="lede">${h(post.excerpt)}</p>
    <figure class="prose-hero">${media(post.featuredImage,post.title,{priority:true,sizes:'(max-width: 700px) 95vw, 740px'})}</figure>
    ${post.article.map(part=>`<section><h2>${h(part.heading)}</h2>${part.paragraphs.map(para=>`<p>${h(para)}</p>`).join('')}</section>`).join('')}
    <div class="actions">${button('Explore bespoke jewellery','/bespoke/')}${button('Book a private consultation','/private-consultation/','button--outline')}</div></div></article>`;
}
