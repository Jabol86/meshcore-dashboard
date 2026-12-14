const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const {server}=await import('../tools/preview-server.js');let browser;const checks=[];try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_CHANNEL?{channel:process.env.CHROMIUM_CHANNEL}:{})});
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const ready=()=>page.waitForFunction(()=>window.panel?.eventsReady&&!window.panel.dataLoading&&!window.panel.sending);
 await page.goto('http://127.0.0.1:8765/docs/preview.html');await ready();await page.selectOption('#companion','demoA');await ready();
 await page.click('[data-view="channels"]');await page.click('.target[data-id="1"]');
 await page.evaluate(()=>{const base={entry_id:'demoA',entity_id:'binary_sensor.demoA_channel1',message_type:'channel',channel_idx:1,sender_name:'Bea WPR',timestamp:new Date().toISOString()};window.demo.fire('meshcore_message',{...base,message:'Witam sąsiadów',rx_log_data:[{route_type:0,flood_scope:'#pl-mz',rssi:-60,snr:12,path_len:1,path_hash_size:1,path:'ab'}]});window.demo.fire('meshcore_message',{...base,timestamp:new Date(Date.now()+1).toISOString(),sender_name:'Brwin',message:'Starszy wpis bez metadanych'});});
 await page.waitForFunction(()=>window.panel.shadowRoot.querySelector('#messages').textContent.includes('Region: #pl-mz'));
 assert.match(await page.locator('#messages').innerText(),/Region: brak danych/);
 checks.push('received packet region and missing historical metadata remain distinct');
 await page.selectOption('#channel-scope-mode','preset:pl-mz');await page.fill('#draft','Odpowiedź na kanale');await page.click('#send');await ready();
 const own=page.locator('.bubble.outgoing').last();assert.equal(await own.locator('.message-region').innerText(),'Region: #pl-mz');
 assert.equal(await own.locator('.retransmission-count').innerText(),'2');assert.equal(await own.locator('.retransmission-status').getAttribute('class'),'retransmission-status confirmed');
 await page.selectOption('#channel-scope-mode','preset:waw');assert.equal(await own.locator('.message-region').innerText(),'Region: #pl-mz');
 checks.push('own region is tied to the send and survives later channel preference changes');
 const style=await page.locator('.bubble:not(.outgoing)').first().evaluate(node=>({sender:parseFloat(getComputedStyle(node.querySelector('.bubble-head>b')).fontSize),body:parseFloat(getComputedStyle(node.querySelector('.message-text')).fontSize),border:getComputedStyle(node).borderLeftWidth}));
 assert.ok(style.sender>style.body);assert.equal(style.border,'3px');
 for(const [width,height] of [[1366,768],[1920,1080],[390,844],[360,740]]){
  await page.setViewportSize({width,height});await page.evaluate(()=>new Promise(requestAnimationFrame));
  const bounds=await page.evaluate(()=>{const main=window.panel.shadowRoot.querySelector('main');return{outer:document.documentElement.scrollHeight,height:innerHeight,horizontal:main.scrollWidth-main.clientWidth,bubbles:[...main.querySelectorAll('.bubble')].every(b=>b.scrollWidth<=b.clientWidth+1)};});
  assert.ok(bounds.outer<=height+1);assert.ok(bounds.horizontal<=1);assert.ok(bounds.bubbles);
  if(width===1366||width===390)await page.screenshot({path:path.resolve(__dirname,`../docs/chat-${width}.png`),fullPage:true});
 }
 assert.deepEqual(errors,[]);checks.push('sender hierarchy and bubble boundaries fit HD, Full HD and two phone widths');
 await fs.writeFile(path.resolve(__dirname,'../docs/chat-report.json'),JSON.stringify({date:new Date().toISOString(),checks,scope:'Mock HA in Edge; no physical radio or real HA installation.'},null,2));console.log({passed:checks.length,checks});
}finally{await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
