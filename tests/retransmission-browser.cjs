const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const {server}=await import('../tools/preview-server.js');let browser;const checks=[];try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_CHANNEL?{channel:process.env.CHROMIUM_CHANNEL}:{})});
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const ready=()=>page.waitForFunction(()=>window.panel?.eventsReady&&!window.panel.dataLoading&&!window.panel.sending);
 await page.goto('http://127.0.0.1:8765/docs/preview.html');await ready();await page.selectOption('#companion','demoA');await ready();await page.click('[data-view="channels"]');await page.click('.target[data-id="1"]');
 await page.evaluate(()=>window.demo.fire('meshcore_message_sent',{entry_id:'demoA',send_id:'observe',message_type:'channel',channel_idx:1,scope:'pl-mz',message:'Wiadomość obserwowana',timestamp:Math.floor(Date.now()/1000)}));
 const observed=page.locator('.bubble').filter({hasText:'Wiadomość obserwowana'});
 await observed.locator('.retransmission-status.pending').waitFor();assert.equal(await observed.locator('.retransmission-count').innerText(),'0');assert.equal(await observed.locator('.retransmission-mark').innerText(),'●');assert.equal(await observed.locator('.retry-message').isVisible(),false);
 await page.evaluate(()=>window.demo.fire('meshcore_delivery_update',{entry_id:'demoA',send_id:'observe',message_type:'channel',channel_idx:1,progressive:false,repeater_count:1,rx_log_data:[{route_type:0,flood_scope:'#pl-mz',rssi:-61,snr:12,path_len:4}]}));
 await observed.locator('.retransmission-status.confirmed').waitFor();assert.equal(await observed.locator('.retransmission-count').innerText(),'1');assert.equal(await observed.locator('.retransmission-mark').innerText(),'✓');assert.equal(await observed.locator('.retry-message').isVisible(),false);
 checks.push('pending zero/red dot becomes a green count/check only after a received retransmission');
 await page.evaluate(()=>{window.demo.fire('meshcore_message',{entry_id:'demoA',send_id:'empty',entity_id:'binary_sensor.demoA_channel1',message_type:'channel',channel_idx:1,outgoing:true,scope:'pl-mz',message:'Ponów tę wiadomość',timestamp:new Date().toISOString(),repeater_count:0,collecting:false});window.demo.fire('meshcore_message',{entry_id:'demoA',entity_id:'binary_sensor.demoA_channel1',message_type:'channel',channel_idx:1,sender_name:'Sąsiad',message:'Region i odbiór w jednym rzędzie',timestamp:new Date(Date.now()+1).toISOString(),rx_log_data:[{route_type:0,rssi:-49,snr:12,path_len:4}]});});
 const empty=page.locator('.bubble').filter({hasText:'Ponów tę wiadomość'});await empty.locator('.retry-message').waitFor();
 await page.selectOption('#channel-scope-mode','preset:waw');await page.fill('#draft','Mój niezakończony szkic');
 await page.evaluate(()=>{window.demo.resends=[];window.demo.originalCall=window.demo.hass.callService;window.demo.hass.callService=async(...args)=>{window.demo.resends.push(args[2]);await new Promise(r=>window.demo.releaseRetry=r);return window.demo.originalCall(...args);};});
 await empty.locator('.retry-message').click();await page.evaluate(()=>{for(const b of window.panel.shadowRoot.querySelectorAll('.retry-message'))b.click();});assert.equal(await page.evaluate(()=>window.demo.resends.length),1);
 await page.evaluate(()=>window.demo.releaseRetry());await ready();assert.equal(await page.inputValue('#draft'),'Mój niezakończony szkic');
 const resend=await page.evaluate(()=>window.demo.resends[0]);assert.equal(resend.entry_id,'demoA');assert.equal(resend.channel_idx,1);assert.equal(resend.scope,'pl-mz');assert.equal(resend.message,'Ponów tę wiadomość');
 assert.equal(await page.locator('.bubble').filter({hasText:'Ponów tę wiadomość'}).count(),2);
 checks.push('manual retry prevents double clicks, preserves channel/scope and leaves the draft and original bubble intact');
 await page.evaluate(()=>{window.demo.hass.callService=window.demo.originalCall;window.demo.failSend=true;});await empty.first().locator('.retry-message').click();await ready();assert.match(await empty.first().locator('.retry-feedback').innerText(),/nie przyjęło/);await page.evaluate(()=>window.demo.failSend=false);
 checks.push('radio rejection produces feedback without claiming a successful resend');
 const received=page.locator('.bubble').filter({hasText:'Region i odbiór w jednym rzędzie'});
 for(const [width,height] of [[1366,768],[390,844],[360,740]]){
  await page.setViewportSize({width,height});await page.evaluate(()=>new Promise(requestAnimationFrame));
  const bounds=await received.evaluate(node=>{const r=node.querySelector('.message-region').getBoundingClientRect(),s=node.querySelector('summary').getBoundingClientRect();return{difference:Math.abs(r.top-s.top),overflow:node.scrollWidth-node.clientWidth};});assert.ok(bounds.difference<=1);assert.ok(bounds.overflow<=1);
 }
 await page.setViewportSize({width:390,height:844});await page.fill('#draft','');await page.evaluate(()=>window.panel.dismissToast());await received.scrollIntoViewIfNeeded();await page.screenshot({path:path.resolve(__dirname,'../docs/retransmission-phone.png'),fullPage:true});assert.deepEqual(errors,[]);
 checks.push('region and RSSI/SNR/hops remain in one row on HD and narrow phones without bubble overflow');
 await fs.writeFile(path.resolve(__dirname,'../docs/retransmission-report.json'),JSON.stringify({date:new Date().toISOString(),checks,scope:'Mock HA in Edge; no physical radio.'},null,2));console.log({passed:checks.length,checks});
}finally{await browser?.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
