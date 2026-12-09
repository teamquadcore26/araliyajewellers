import { connect } from 'cloudflare:sockets';

/* Deploy as a Cloudflare Worker. Credentials are supplied as Worker secrets. */
const MAX_BODY=5_500_000;
const API='/api/araliya/';
const encoder=new TextEncoder();
const decoder=new TextDecoder();
const mailPattern=/^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,62}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,62}[A-Z0-9])?)+$/i;
const UUID=()=>crypto.randomUUID();
const lists={
  type:['Ring','Earrings','Necklace','Pendant','Bracelet','Other'],
  topic:['Bespoke design','Engagement & bridal','Collection viewing','Gemstone selection','Gift consultation','General inquiry'],
  time:['Morning','Afternoon','Evening','Flexible'],
  format:['In person','Virtual consultation','Either']
};
const allowedMime=new Map([['image/jpeg','jpg'],['image/png','png'],['image/webp','webp']]);
const perIsolate=new Map();
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function clean(value,limit){return typeof value==='string'?value.trim().slice(0,limit):'';}
function originValue(url){try{return new URL(url).origin;}catch{return '';}}
function error(status,message){return Object.assign(new Error(message),{publicStatus:status});}
function json(body,status,origin){
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  if(origin)headers['Access-Control-Allow-Origin']=origin;
  return new Response(JSON.stringify(body),{status,headers});
}
function checkPermission(request,env){
  const allowed=[env.PUBLIC_SITE_URL,...String(env.EXTRA_ORIGINS||'').split(',')].map(originValue).filter(Boolean);
  const from=request.headers.get('Origin')||'';
  return from&&allowed.includes(from)?from:'';
}
async function rateLimit(request,env){
  const key=request.headers.get('CF-Connecting-IP')||'unknown';
  if(env.INQUIRY_RATE)return (await env.INQUIRY_RATE.limit({key})).success;
  const now=Date.now(), rec=perIsolate.get(key);
  if(!rec||now-rec.at>=60_000){
    if(perIsolate.size>2048){
      for(const [id,rate] of perIsolate)if(now-rate.at>=60_000)perIsolate.delete(id);
      if(perIsolate.size>2300)return false;
    }
    perIsolate.set(key,{at:now,count:1});
    return true;
  }
  if(rec.count>=7)return false;
  rec.count++;
  return true;
}
async function boundedForm(request){
  const type=request.headers.get('Content-Type')||'';
  const length=Number(request.headers.get('Content-Length'));
  if(length>MAX_BODY)throw error(413,'The total photo size is too large.');
  if(!/^(multipart\/form-data|application\/x-www-form-urlencoded)\b/i.test(type)||!request.body)throw error(415,'Send a valid form submission.');
  const reader=request.body.getReader();
  const parts=[];
  let total=0;
  try{
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>MAX_BODY){await reader.cancel();throw error(413,'The total photo size is too large.');}
      parts.push(value);
    }
  }finally{reader.releaseLock();}
  try{return await new Response(new Blob(parts),{headers:{'Content-Type':type}}).formData();}
  catch{throw error(400,'The request could not be read. Please try again.');}
}
function validDate(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const day=new Date(value+'T00:00:00Z');
  if(!Number.isFinite(+day)||day.toISOString().slice(0,10)!==value)return false;
  return +day>=Date.now()-172800000&&+day<Date.now()+3*365.25*86400000;
}
function checkFields(kind,form){
  const email=clean(form.get('email'),255);
  if(!mailPattern.test(email)||email.length>254)throw error(400,'Enter a valid email address.');
  if(form.get('consent')!=='yes')throw error(400,'Please confirm your consent before submitting.');
  if(kind==='newsletter')return {email};
  const fields={name:100,email:254,phone:35,type:35,budget:100,date:10,message:2200,selection:3000,reference:500,topic:45,time:30,format:40,piece:140};
  const result=Object.fromEntries(Object.entries(fields).map(([key,limit])=>[key,clean(form.get(key),limit)]));
  if(result.name.length<2)throw error(400,'Enter your name.');
  if(result.date&&!validDate(result.date))throw error(400,'Choose a valid date.');
  if(kind==='consultation'&&(!result.date||!lists.topic.includes(result.topic)||!lists.time.includes(result.time)||!lists.format.includes(result.format))){
    throw error(400,'Choose a topic, preferred date and time, and meeting format.');
  }
  if(kind==='quote'){
    if(!lists.type.includes(result.type)||result.message.length<3)throw error(400,'Select a piece and tell us a little about your idea.');
    if(result.reference){
      try{if(!['https:','http:'].includes(new URL(result.reference).protocol))throw new Error();}
      catch{throw error(400,'Enter a valid web link for the reference.');}
    }
  }
  return result;
}
async function verifyChallenge(form,request,env){
  const seconds=(Date.now()-Number(form.get('openTime')))/1000;
  if(clean(form.get('companySite'),100)||!Number.isFinite(seconds)||seconds<.7||seconds>90_000)throw error(400,'Please reload the form and try again.');
  if(!env.TURNSTILE_SECRET)return;
  const token=clean(form.get('challenge'),2048);
  if(!token)throw error(400,'Complete the security check and try again.');
  const body=new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token});
  const ip=request.headers.get('CF-Connecting-IP');if(ip)body.set('remoteip',ip);
  const verified=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body,signal:AbortSignal.timeout(7000)});
  const result=await verified.json();
  const allowed=[env.PUBLIC_SITE_URL,...String(env.EXTRA_ORIGINS||'').split(',')].map(originValue).filter(Boolean).map(u=>new URL(u).hostname);
  if(result.success!==true||!allowed.includes(result.hostname))throw error(400,'The security check expired. Please try again.');
}
function isPhoto(bytes,type){
  if(type==='image/jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  if(type==='image/png')return [137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
  return type==='image/webp'&&decoder.decode(bytes.slice(0,4))==='RIFF'&&decoder.decode(bytes.slice(8,12))==='WEBP';
}
async function photos(kind,form){
  const files=form.getAll('photos').filter(f=>typeof f!=='string'&&f.size);
  if(!files.length)return [];
  if(kind!=='quote'||files.length>4||files.some(f=>f.size>1_250_000||!allowedMime.has(f.type)))throw error(400,'Attach up to four valid image files.');
  const result=[];
  for(const file of files){
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(!isPhoto(bytes,file.type))throw error(400,'An attachment is not a supported image.');
    result.push({bytes,type:file.type,ext:allowedMime.get(file.type)});
  }
  return result;
}
function base64(bytes){
  let asString='';
  for(let i=0;i<bytes.length;i+=8192)asString+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(asString);
}
function base64Lines(bytes){
  const body=base64(bytes);
  const lines=[];
  for(let i=0;i<body.length;i+=76)lines.push(body.slice(i,i+76));
  return lines.join('\r\n');
}
function emailMessage(info,kind,files,from,to,host){
  const subject=kind==='quote'?'New Araliya jewellery inquiry':'New Araliya consultation request';
  const labels={name:'Name',email:'Email',phone:'Phone',type:'Piece type',budget:'Budget',date:'Preferred or target date',topic:'Meeting topic',time:'Preferred time',format:'Meeting format',piece:'Piece of interest',message:'Notes',selection:'Selected pieces or design',reference:'Reference link'};
  const text=subject+'\n\n'+Object.entries(labels).filter(([key])=>info[key]).map(([key,label])=>label+': '+info[key]).join('\n\n');
  const boundary='araliya_'+UUID();
  const headers=[
    'From: Araliya Jewellers <'+from+'>','To: <'+to+'>','Reply-To: <'+info.email+'>',
    'Date: '+new Date().toUTCString(),'Message-ID: <'+UUID()+'@'+host+'>','Subject: '+subject,
    'MIME-Version: 1.0','Content-Type: multipart/mixed; boundary="'+boundary+'"'
  ];
  const blocks=['--'+boundary+'\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n'+base64Lines(encoder.encode(text))];
  files.forEach((file,i)=>{
    const name='inspiration-'+(i+1)+'.'+file.ext;
    blocks.push('--'+boundary+'\r\nContent-Type: '+file.type+'\r\nContent-Disposition: attachment; filename="'+name+'"\r\nContent-Transfer-Encoding: base64\r\n\r\n'+base64Lines(file.bytes));
  });
  return headers.join('\r\n')+'\r\n\r\n'+blocks.join('\r\n')+'\r\n--'+boundary+'--\r\n';
}
async function smtp(env,kind,info,files){
  const from=env.SMTP_USER,to=env.INQUIRY_TO;
  if(!mailPattern.test(from||'')||!mailPattern.test(to||'')||!env.SMTP_PASSWORD){
    throw error(503,'Online delivery is not configured. Please use Araliya’s other contact options.');
  }
  const host=new URL(env.PUBLIC_SITE_URL).hostname;
  const socket=connect({hostname:env.SMTP_HOST||'smtp.hostinger.com',port:465},{secureTransport:'on'});
  socket.closed.catch(()=>{});
  const reader=socket.readable.getReader(),writer=socket.writable.getWriter();
  const wireDecoder=new TextDecoder();
  let buffer='';
  const timer=setTimeout(()=>{socket.close().catch(()=>{});},17000);
  const reply=async()=>{
    const lines=[];
    for(;;){
      if(buffer.length>16384||lines.length>50)throw new Error('Invalid SMTP response');
      const end=buffer.indexOf('\r\n');
      if(end<0){
        const next=await reader.read();
        if(next.done)throw new Error('SMTP connection closed');
        buffer+=wireDecoder.decode(next.value,{stream:true});continue;
      }
      const line=buffer.slice(0,end);buffer=buffer.slice(end+2);lines.push(line);
      if(/^\d{3} /.test(line))return {code:Number(line.slice(0,3)),lines};
      if(!/^\d{3}-/.test(line))throw new Error('Invalid SMTP response');
    }
  };
  const expect=(got,want)=>{if(!want.includes(got.code))throw new Error('SMTP reply '+got.code);return got;};
  const command=async(line,...ok)=>{await writer.write(encoder.encode(line+'\r\n'));return expect(await reply(),ok);};
  try{
    await socket.opened;
    expect(await reply(),[220]);
    const greet=await command('EHLO '+host,250);
    const capabilities=greet.lines.map(x=>x.slice(4)).filter(x=>/^AUTH[ =]/i.test(x)).join(' ').toUpperCase();
    if(/\bPLAIN\b/.test(capabilities)){
      await command('AUTH PLAIN '+base64(encoder.encode('\0'+from+'\0'+env.SMTP_PASSWORD)),235);
    }else{
      await command('AUTH LOGIN',334);
      await command(base64(encoder.encode(from)),334);
      await command(base64(encoder.encode(env.SMTP_PASSWORD)),235);
    }
    await command('MAIL FROM:<'+from+'>',250);
    await command('RCPT TO:<'+to+'>',250,251);
    await command('DATA',354);
    const message=emailMessage(info,kind,files,from,to,host).replace(/(^|\r\n)\./g,'$1..');
    await writer.write(encoder.encode(message+'.\r\n'));
    expect(await reply(),[250]);
    // The server accepted DATA. Closing here avoids reporting a delivery failure if QUIT times out.
  }finally{
    clearTimeout(timer);reader.releaseLock();writer.releaseLock();await socket.close().catch(()=>{});
  }
}
async function newsletter(env,email){
  const list=Number(env.BREVO_LIST), template=Number(env.BREVO_DOI_TEMPLATE);
  if(!env.BREVO_KEY||!Number.isInteger(list)||list<1||!Number.isInteger(template)||template<1){
    throw error(503,'Newsletter subscriptions are currently unavailable.');
  }
  const response=await fetch('https://api.brevo.com/v3/contacts/doubleOptinConfirmation',{
    method:'POST',headers:{'Content-Type':'application/json','api-key':env.BREVO_KEY},
    body:JSON.stringify({email,includeListIds:[list],templateId:template,redirectionUrl:new URL('/journal/',env.PUBLIC_SITE_URL).href}),
    signal:AbortSignal.timeout(10000)
  });
  if(!response.ok)throw new Error('Newsletter provider reply '+response.status);
}
async function api(request,env,route){
  const origin=checkPermission(request,env);
  if(request.method==='OPTIONS'){
    if(!origin)return json({ok:false,message:'Request origin not allowed.'},403,'');
    return new Response(null,{status:204,headers:{
      'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Accept','Access-Control-Max-Age':'600','Vary':'Origin'
    }});
  }
  if(!['quote','consultation','newsletter'].includes(route))return json({ok:false,message:'Form not found.'},404,origin);
  if(!origin)return json({ok:false,message:'Request origin not allowed.'},403,'');
  if(request.method!=='POST')return json({ok:false,message:'Use the website form to submit.'},405,origin);
  try{
    if(!await rateLimit(request,env))throw error(429,'There have been too many attempts. Wait one minute and try again.');
    const form=await boundedForm(request);
    const fields=checkFields(route,form);
    await verifyChallenge(form,request,env);
    const attachments=await photos(route,form);
    if(route==='newsletter')await newsletter(env,fields.email);
    else await smtp(env,route,fields,attachments);
    return json({ok:true},200,origin);
  }catch(e){
    if(!e.publicStatus)console.warn('Araliya form provider failure',route);
    return json({ok:false,message:e.publicStatus?e.message:'Delivery could not be confirmed. Try again or use another contact option.'},e.publicStatus||502,origin);
  }
}

const sources={jewellery:'catalogue-data.js',portfolio:'portfolio-data.js',journal:'blog-data.js'};
async function originFetch(env,path){
  const origin=originValue(env.ORIGIN_BASE), current=originValue(env.PUBLIC_SITE_URL);
  if(!origin||origin===current||!origin.startsWith('https://'))throw new Error('Origin not configured');
  return fetch(new URL(path,origin),{redirect:'error',signal:AbortSignal.timeout(8000)});
}
async function records(env,group){
  const response=await originFetch(env,'/assets/js/'+sources[group]);
  if(!response.ok)throw new Error('Content source unavailable');
  const data=(await response.text()).trim();
  if(!data.startsWith('export default ')||!data.endsWith(';'))throw new Error('Invalid content file structure');
  const entries=JSON.parse(data.slice(15,-1));
  if(!Array.isArray(entries))throw new Error('Invalid content file');
  return entries.filter(item=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item?.slug));
}
const strip=v=>String(v??'').slice(0,500);
function schemaData(group,record,description,title,image,page){
  const base={'@context':'https://schema.org',description,image};
  if(group==='journal')return {...base,'@type':'BlogPosting',headline:record.title,datePublished:record.publishDate,author:{'@type':'Organization',name:record.author},mainEntityOfPage:page};
  if(group==='jewellery')return {...base,'@type':'Product',name:record.title,category:record.category,brand:{'@type':'Brand',name:'Araliya Jewellers'},url:page};
  return {...base,'@type':'CreativeWork',name:title,url:page,creator:{'@type':'Organization',name:'Araliya Jewellers'}};
}
function entryHTML(record,group,description,image){
  const other=group==='journal'?'/bespoke/':'/request-a-quote/';
  const label=group==='journal'?'Explore the bespoke process':'Request a quote';
  const prose=group==='journal'?(record.article||[]).map(part=>'<h2>'+escape(part.heading)+'</h2>'+part.paragraphs.map(p=>'<p>'+escape(p)+'</p>').join('')).join(''):
    '<p>'+escape(record.fullDescription||record.description)+'</p>';
  const title=escape(record.title), img=escape(image);
  return '<article class="wrap section--short"><div class="prose"><a href="/'+group+'/">Browse '+group+'</a><h1>'+title+'</h1><p class="lede">'+escape(description)+'</p><figure class="prose-hero"><img src="'+img+'" alt="'+title+'"></figure>'+prose+'<div class="actions"><a href="'+other+'" class="button">'+label+'</a></div></div></article>';
}
async function serveEntry(env,group,slug,requestUrl){
  const record=(await records(env,group)).find(p=>p.slug===slug);
  if(!record){
    const fallback=await originFetch(env,'/404.html');
    return new Response(fallback.body,{status:404,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  }
  const response=await originFetch(env,'/'+group+'/_entry.html');
  if(!response.ok)throw new Error('Entry shell unavailable');
  const site=new URL(env.PUBLIC_SITE_URL);
  const url=new URL(requestUrl.pathname,site).href;
  const key=record.featuredImage||record.image;
  const image=new URL('/assets/images/'+(/^[a-z0-9-]+$/.test(key)?key:'hero')+'-840.webp',site).href;
  const name=strip(record.seoTitle||record.title), title=name+' | Araliya Jewellers';
  const description=strip(record.metaDescription||record.shortDescription||record.description);
  const markup=entryHTML(record,group,description,image);
  const content=JSON.stringify(schemaData(group,record,description,name,image,url)).replace(/</g,'\\u003c');
  const html=new HTMLRewriter()
    .on('title',{element:e=>e.setInnerContent(title)})
    .on('link[rel=canonical]',{element:e=>e.setAttribute('href',url)})
    .on('meta[data-fallback-robots]',{element:e=>e.remove()})
    .on('script#page-schema',{element:e=>e.setInnerContent(content,{html:true})})
    .on('main',{element:e=>e.setInnerContent(markup,{html:true})});
  const data={title,description,image,url,type:group==='journal'?'article':'website','image:alt':name};
  for(const [key,value] of Object.entries(data)){
    const handler={element:e=>e.setAttribute('content',value)};
    html.on('meta[property="og:'+key+'"]',handler);
    html.on('meta[name="twitter:'+key+'"]',handler);
    if(key==='description')html.on('meta[name="description"]',handler);
  }
  const transformed=html.transform(response);
  const headers=new Headers(transformed.headers);
  headers.delete('Content-Length'); headers.delete('ETag'); headers.delete('Last-Modified');
  headers.set('Cache-Control','public, max-age=120');
  return new Response(transformed.body,{headers});
}
async function sitemap(env){
  const response=await originFetch(env,'/assets/search-paths.json');
  if(!response.ok)throw new Error('Page list unavailable');
  const paths=(await response.json()).filter(p=>!/^\/(jewellery|portfolio|journal)\/[^/]+\/$/.test(p));
  const batches=await Promise.all(Object.keys(sources).map(async group=>(await records(env,group)).map(p=>'/'+group+'/'+p.slug+'/')));
  const locations=[...new Set(paths.concat(...batches))].filter(p=>/^\/(?:[a-z0-9-]+\/)*$/.test(p));
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
    locations.map(path=>'<url><loc>'+escape(new URL(path,env.PUBLIC_SITE_URL).href)+'</loc></url>').join('\n')+'\n</urlset>';
  return new Response(xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=180'}});
}
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname.startsWith(API))return api(request,env,url.pathname.slice(API.length));
    if(!env.ORIGIN_BASE||!['GET','HEAD'].includes(request.method))return new Response('Not found',{status:404});
    try{
      let page;
      const match=url.pathname.match(/^\/(jewellery|portfolio|journal)\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
      if(match){
        if(!url.pathname.endsWith('/'))return Response.redirect(new URL(url.pathname+'/'+url.search,env.PUBLIC_SITE_URL).href,308);
        page=await serveEntry(env,match[1],match[2],url);
      }else if(url.pathname==='/sitemap.xml')page=await sitemap(env);
      else page=await originFetch(env,url.pathname+url.search);
      if(request.method==='HEAD')return new Response(null,{status:page.status,headers:page.headers});
      return page;
    }catch{return new Response('This page is temporarily unavailable.',{status:503,headers:{'Cache-Control':'no-store'}});}
  }
};
