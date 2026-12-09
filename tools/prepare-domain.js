const status=document.querySelector('#status');
if(!window.showDirectoryPicker)status.textContent='Open this tool in desktop Chrome or Edge to select a local site folder.';
const esc=value=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function write(dir,name,content){
  const handle=await dir.getFileHandle(name,{create:true});
  const stream=await handle.createWritable();
  await stream.write(content);
  await stream.close();
}
const read=async(dir,name)=>(await (await dir.getFileHandle(name)).getFile()).text();
function absoluteURLs(value,domain){
  if(typeof value==='string')return value.startsWith('/')?domain+value:value;
  if(Array.isArray(value))return value.map(next=>absoluteURLs(next,domain));
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,next])=>[k,absoluteURLs(next,domain)]));
  return value;
}
function rebase(value,oldDomain,domain){
  if(typeof value==='string'&&oldDomain&&value.startsWith(oldDomain+'/'))return domain+value.slice(oldDomain.length);
  if(Array.isArray(value))return value.map(v=>rebase(v,oldDomain,domain));
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,rebase(v,oldDomain,domain)]));
  return value;
}
function setHead(markup,path,domain){
  const doc=new DOMParser().parseFromString(markup,'text/html');
  const canonical=doc.querySelector('link[rel=canonical]');
  const old=canonical?.getAttribute('href')||'';
  let oldDomain='';
  try{oldDomain=new URL(old).origin;}catch{/* Site is being configured for the first time. */}
  const url=domain+path;
  canonical?.setAttribute('href',url);
  doc.querySelector('[property="og:url"]')?.setAttribute('content',url);
  for(const el of doc.querySelectorAll('[property="og:image"],[name="twitter:image"]')){
    const source=el.getAttribute('content');
    const parsed=new URL(source,domain);
    el.setAttribute('content',domain+parsed.pathname);
  }
  const schema=doc.querySelector('#page-schema');
  if(schema){
    const current=JSON.parse(schema.textContent);
    schema.textContent=JSON.stringify(absoluteURLs(rebase(current,oldDomain,domain),domain)).replace(/</g,'\\u003c');
  }
  return '<!doctype html>\n'+doc.documentElement.outerHTML+'\n';
}
async function pages(dir,prefix=''){
  const found=[];
  for await(const [name,handle] of dir.entries()){
    if(name.startsWith('.')||name==='assets')continue;
    if(handle.kind==='directory')found.push(...await pages(handle,prefix+name+'/'));
    else if(name.endsWith('.html'))found.push({
      dir,name,path:'/'+prefix+(name==='index.html'?'':name),source:await (await handle.getFile()).text()
    });
  }
  return found;
}
document.querySelector('form').addEventListener('submit',async e=>{
  e.preventDefault();
  try{
    const input=new URL(new FormData(e.currentTarget).get('domain'));
    if(input.protocol!=='https:'||input.username||input.password||input.pathname!=='/'||input.search||input.hash)throw new Error('Enter only an HTTPS website domain.');
    const dir=await window.showDirectoryPicker({mode:'readwrite',id:'araliya-domain'});
    status.textContent='Checking the selected folder…';
    const assets=await dir.getDirectoryHandle('assets');
    const scripts=await assets.getDirectoryHandle('js');
    const config=await read(scripts,'config.js');
    const anchors=JSON.parse(await read(assets,'search-paths.json'));
    if(!config.includes('export const config')||!Array.isArray(anchors))throw new Error('Select the extracted Araliya site folder.');
    const domain=input.origin;
    const rendered=(await pages(dir)).map(page=>({...page,html:setHead(page.source,page.path,domain)}));
    for(const page of rendered)await write(page.dir,page.name,page.html);
    const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+anchors.map(path=>'<url><loc>'+esc(domain+path)+'</loc></url>').join('\n')+'\n</urlset>\n';
    await write(dir,'sitemap.xml',xml);
    await write(dir,'robots.txt','User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: '+domain+'/sitemap.xml\n');
    await write(scripts,'config.js',config.replace(/siteUrl:\s*(['"]).*?\1/, 'siteUrl: '+JSON.stringify(domain)));
    status.textContent=rendered.length+' pages and the XML sitemap are ready for '+domain+'.';
  }catch(err){status.textContent=err.name==='AbortError'?'Folder selection cancelled.':err.message;}
});
