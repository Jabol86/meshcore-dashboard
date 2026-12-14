// Rasterize the approved editable SVG artwork at HA's native icon sizes.
const fs=require('node:fs/promises'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const root=path.resolve(__dirname,'..'),output=path.join(root,'custom_components/meshcore_dashboard/brand');await fs.mkdir(output,{recursive:true});let browser;try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_CHANNEL?{channel:process.env.CHROMIUM_CHANNEL}:{})});
 for(const dark of [false,true])for(const size of [256,512]){
  const page=await browser.newPage({viewport:{width:size,height:size},deviceScaleFactor:1});
  const svg=await fs.readFile(path.join(root,`docs/branding/hex-${dark?'dark':'light'}.svg`),'utf8');
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({path:path.join(output,`${dark?'dark_':''}icon${size===512?'@2x':''}.png`),omitBackground:true});await page.close();
 }
 console.log('Rendered transparent 256/512px light and dark brand icons.');
}finally{await browser?.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
