const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');
const archiver = require('archiver');
const path = require('path');
const { PassThrough } = require('stream');

const app = express();
app.use(cors());
app.use(express.json({limit:'15mb'}));
app.use(express.static(path.join(__dirname,'public')));
const PORT = process.env.PORT || 3000;
const MAX_BYTES = 8 * 1024 * 1024;

function validateUrl(raw) {
  const u = new URL(raw);
  if (!['http:','https:'].includes(u.protocol)) throw new Error('อนุญาตเฉพาะ HTTP/HTTPS');
  // Basic SSRF protection: reject local/private hostnames and IP ranges.
  const h=u.hostname.toLowerCase();
  if (h==='localhost' || h.endsWith('.localhost') || h==='::1' || h==='0.0.0.0' ||
      /^127\\./.test(h) || /^10\\./.test(h) || /^192\\.168\\./.test(h) ||
      /^169\\.254\\./.test(h) || /^172\\.(1[6-9]|2\\d|3[01])\\./.test(h))
    throw new Error('ไม่อนุญาตให้ดึง URL ภายในเครือข่าย');
  return u;
}
async function getText(url, headers={}) {
  const r=await axios.get(url,{responseType:'text',timeout:20000,maxContentLength:MAX_BYTES,
    maxBodyLength:MAX_BYTES,validateStatus:s=>s>=200&&s<500,
    headers:{'User-Agent':'Mozilla/5.0 (compatible; HTMLFetcher/1.0)',...headers}});
  return r;
}
app.post('/api/fetch',async(req,res)=>{
 try{
  const target=validateUrl(req.body.url);
  const response=await getText(target.href);
  const html=typeof response.data==='string'?response.data:JSON.stringify(response.data);
  const $=cheerio.load(html);
  const cssFiles=[],jsFiles=[];
  if(req.body.assets){
    $('link[rel~="stylesheet"][href]').each((_,el)=>{try{cssFiles.push(new URL($(el).attr('href'),target).href)}catch{}});
    $('script[src]').each((_,el)=>{try{jsFiles.push(new URL($(el).attr('src'),target).href)}catch{}});
  }
  let inlineCss='',inlineJs='';
  if(req.body.inline){
    $('style').each((_,el)=>{inlineCss+=$(el).html()+'\\n\\n'});
    $('script:not([src])').each((_,el)=>{inlineJs+=$(el).html()+'\\n\\n'});
  }
  async function collect(urls){const out=[];for(const url of [...new Set(urls)].slice(0,30)){
    try{const u=validateUrl(url);const r=await getText(u.href);out.push({url,text:String(r.data)});}catch(e){out.push({url,text:'/* ดึงไฟล์ไม่สำเร็จ: '+e.message+' */'});}
  }return out;}
  const css=await collect(cssFiles),js=await collect(jsFiles);
  res.json({status:response.status,statusText:response.statusText,html,
    cssFiles:css.map(x=>x.url),jsFiles:js.map(x=>x.url),
    css:inlineCss+'\\n'+css.map(x=>'/* '+x.url+' */\\n'+x.text).join('\\n\\n'),
    js:inlineJs+'\\n'+js.map(x=>'/* '+x.url+' */\\n'+x.text).join('\\n\\n')});
 }catch(e){res.status(400).json({error:e.message||'ไม่สามารถดึงเว็บไซต์ได้'});}
});
app.post('/api/zip',(req,res)=>{
 try{
  const d=req.body||{};res.setHeader('Content-Type','application/zip');res.setHeader('Content-Disposition','attachment; filename="website-source.zip"');
  const archive=archiver('zip',{zlib:{level:6}});archive.on('error',e=>res.status(500).end(e.message));archive.pipe(res);
  archive.append(String(d.html||''),{name:'index.html'});archive.append(String(d.css||''),{name:'assets/styles.css'});archive.append(String(d.js||''),{name:'assets/scripts.js'});
  archive.append(JSON.stringify({status:d.status,cssFiles:d.cssFiles,jsFiles:d.jsFiles},null,2),{name:'fetch-info.json'});archive.finalize();
 }catch(e){res.status(400).end(e.message);}
});
app.listen(PORT, '0.0.0.0', ()=>console.log(`HTML Fetcher running on port ${PORT}`));
