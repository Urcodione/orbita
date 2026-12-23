require('./browser-runtime.cjs');
const {chromium}=require('playwright'), fs=require('node:fs'),path=require('node:path');
const assets=path.resolve(__dirname,'../assets');
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});
 try{
 const page=await browser.newPage();
 for(const key of ['spiral','forge','abyss','dust','frontier','ion','ember']){
   const file=path.join(assets,'src/cartography-v2',key+'-hf.png');
   if(!fs.existsSync(file))throw Error(file);
   await page.goto('file://'+file);
   const data=await page.evaluate(async disc=>{
     const img=document.images[0];await img.decode();
     const c=document.createElement('canvas'),g=c.getContext('2d'),n=disc?1152:1280;
     c.width=c.height=n;g.imageSmoothingQuality='high';
     g.drawImage(img,0,0,n,n);
     if(disc){
       const mask=g.createRadialGradient(n/2,n/2,n*.29,n/2,n/2,n*.5);
       mask.addColorStop(0,'white');mask.addColorStop(.55,'rgba(255,255,255,.65)');mask.addColorStop(1,'transparent');
       g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,n,n);
     }
     return c.toDataURL('image/webp',disc?.86:.84).split(',')[1];
   },['spiral','forge','abyss'].includes(key));
   const bytes=Buffer.from(data,'base64');console.log(key,bytes.length);
   fs.writeFileSync(path.join(assets,key+'-hf.webp'),bytes);
 }
 }finally{await browser.close()}
})();
