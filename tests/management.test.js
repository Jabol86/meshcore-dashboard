import test from 'node:test';import assert from 'node:assert/strict';
import {channelPlan,channelDelete,contactPlan,archiveRecord} from '../custom_components/meshcore_dashboard/frontend/model.js';
test('channel writes use explicit Python types and correct secret length',()=>{
 assert.equal(channelPlan(4,'#test').command,'set_channel(4, "#test")');
 assert.match(channelPlan(3,'Private','00112233445566778899aabbccddeeff').command,/^set_channel\(3, "Private", b'\\x00\\x11/);
 assert.equal(channelPlan(3,'Private','ABEiM0RVZneImaq7zN3u/w==').command,channelPlan(3,'Private','00112233445566778899aabbccddeeff').command);
 assert.throws(()=>channelPlan(1,'#test','00'.repeat(16)),/wylicza/);assert.throws(()=>channelPlan(1,'Private'),/klucz/);assert.throws(()=>channelPlan(256,'#test'),/Slot/);assert.throws(()=>channelPlan(1,'ą'.repeat(16)),/bajtów/);
});
test('channel removal empties exact slot and zeros its key',()=>{assert.equal(channelDelete(0),`set_channel(0, "", b'${'\\x00'.repeat(16)}')`);assert.throws(()=>channelDelete(-1));});
test('contact hashes only resolve a unique discovered contact; new identities require advert card',()=>{
 const c={id:'aabbccddeeff',public_key:'aabbccddeeff'+'11'.repeat(26),added:false};assert.equal(contactPlan('prefix',c.id,[c]).command,`add_contact ${c.public_key}`);assert.equal(contactPlan('prefix',c.id,[{...c,added:true}]).existing,c.id);assert.throws(()=>contactPlan('prefix','aa',[c]),/1–2/);assert.throws(()=>contactPlan('prefix','ff'.repeat(32),[c]),/Nie znam/);assert.throws(()=>contactPlan('prefix',c.id,[c,{...c,public_key:c.id+'22'.repeat(26)}]),/kilku/);assert.match(contactPlan('card','meshcore://'+'aa'.repeat(100),[]).command,/^import_contact /);assert.throws(()=>contactPlan('card','aa'.repeat(32),[]),/pełną kartę/);
});
test('server history strictly scopes entry and target and preserves message data',()=>{
 const data={entry_id:'a',message_type:'channel',channel_idx:0,message:'<hello>',timestamp:'2026-12-10T12:00:00Z',sender_name:'Test',outgoing:false};const r={message:'\nMESHCORE_ARCHIVE_V1 '+JSON.stringify(data)};assert.equal(archiveRecord(r,'a','channel','0').message,'<hello>');assert.equal(archiveRecord(r,'b','channel','0'),null);assert.equal(archiveRecord(r,'a','channel','1'),null);assert.equal(archiveRecord({message:'MESHCORE_ARCHIVE_V1 invalid'},'a','channel','0'),null);
});
