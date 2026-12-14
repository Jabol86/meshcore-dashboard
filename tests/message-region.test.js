import test from 'node:test';
import assert from 'node:assert/strict';
import {messageRegion,delivery,upsert,companionHashMode,retransmissionStatus,retryChannelMessage,messageHashBytes} from '../custom_components/meshcore_dashboard/frontend/model.js';

test('received hash width is explicit metadata, never a default or a companion preference',()=>{
 for(const size of [1,2,3]){assert.equal(messageHashBytes({path_hash_size:size}),size);assert.equal(messageHashBytes({path_hash_mode:size-1}),size);}
 for(const value of [undefined,null,0,4,'1',true])assert.equal(messageHashBytes({path_hash_size:value}),null);
 assert.equal(messageHashBytes({path_hash_mode:-1}),null);assert.equal(messageHashBytes({}),null);
});

test('retransmission badge separates waiting, observed, absent and unavailable reports',()=>{
 const now=Date.now(),base={outgoing:true,message_type:'channel',timestamp:new Date(now).toISOString()};
 assert.deepEqual([retransmissionStatus({...base,collecting:true},now).phase,retransmissionStatus({...base,collecting:true},now).count],['pending',0]);
 assert.equal(retransmissionStatus({...base,collecting:true,repeater_count:1},now).phase,'confirmed');
 assert.equal(retransmissionStatus({...base,repeater_count:0},now).retry,true);
 assert.equal(retransmissionStatus({...base,collecting:true,observation_expired:true},now).count,null);
 assert.equal(retransmissionStatus({...base,repeats_observable:false},now).retry,false);
 assert.equal(retransmissionStatus(base,now).count,null);
 assert.equal(retransmissionStatus({...base,collecting:true,timestamp:new Date(now-61000).toISOString()},now).phase,'empty');
 assert.equal(retransmissionStatus({...base,observation_expired:true,repeater_count:2},now).phase,'confirmed');
 assert.equal(retransmissionStatus({...base,message_type:'direct',ack_received:true}),null);
});

test('manual resend preserves the original channel and scope and refuses another companion or missing metadata',()=>{
 const base={entry_id:'a',outgoing:true,message_type:'channel',channel_idx:0,channel:'#test',message:'> Anna: Cytat\nOdpowiadam',scope:'pl-mz'},channels=[{id:'0',name:'#test'}];
 const call=retryChannelMessage(base,'a',channels);
 assert.equal(call.data.channel_idx,0);assert.equal(call.data.scope,'pl-mz');assert.equal(call.data.message,base.message);
 assert.equal('scope' in retryChannelMessage({...base,scope:null},'a',channels).data,false);
 assert.throws(()=>retryChannelMessage(base,'b',channels),/companiona/);
 assert.throws(()=>retryChannelMessage(base,'a',[{id:'0',name:'#nowy'}]),/zmieniony/);
 const missing={...base};delete missing.scope;assert.throws(()=>retryChannelMessage(missing,'a',channels),/regionu/);
});

test('companion hash mode requires an explicit firmware reading, never defaults to one byte',()=>{
 for(const mode of [0,1,2])assert.equal(companionHashMode({path_hash_mode:mode}),mode);
 for(const value of [undefined,null,'0',true,3,-1,NaN])assert.throws(()=>companionHashMode({path_hash_mode:value}),/Firmware/);
 assert.throws(()=>companionHashMode({error:'timeout'}),/Firmware/);
});

test('message region uses packet metadata, never a current channel preference',()=>{
 const base={message_type:'channel'};
 assert.equal(messageRegion({...base,rx_log_data:[{route_type:0,flood_scope:'#pl-mz'}]}).label,'Region: #pl-mz');
 assert.equal(messageRegion({...base,rx_log_data:[{route_type:1,region_scope:false}]}).label,'Region: bez regionu');
 assert.equal(messageRegion({...base,rx_log_data:[{route_type:0,flood_scope:null}]}).label,'Region: nierozpoznany');
 assert.equal(messageRegion({...base,rx_log_data:[{rssi:-60}]}).label,'Region: brak danych');
 assert.equal(messageRegion({...base,scope:null}).label,'Region: brak danych');
 assert.equal(messageRegion({...base,outgoing:true,scope:null}).label,'Region: domyślny radia');
 assert.equal(messageRegion({message_type:'direct',scope:'#pl'}),null);
});

test('sent scope survives partial delivery updates and takes precedence over received copies',()=>{
 let list=upsert([],{entry_id:'a',send_id:'1',outgoing:true,message_type:'channel',scope:'waw'});
 list=upsert(list,{entry_id:'a',send_id:'1',rx_log_data:[{route_type:1}]});
 assert.equal(messageRegion(list[0]).label,'Region: #waw');
 assert.equal(messageRegion({message_type:'channel',rx_log_data:[{flood_scope:'#pl'},{flood_scope:'#waw'}]}).label,'Region: #pl / #waw');
 assert.match(messageRegion({message_type:'channel',scope_matches:['#a','#b'],scope:'#a'}).label,/niejednoznaczny/);
});

test('retransmission counts do not claim delivery or a count of distinct repeaters',()=>{
 for(const count of [1,2,5])assert.equal(delivery({outgoing:true,message_type:'channel',repeater_count:count}),`Nadano · odebrane retransmisje: ${count}`);
 assert.match(delivery({outgoing:true,message_type:'channel',repeater_count:0}),/nie odebrano retransmisji/);
 assert.equal(delivery({outgoing:true,message_type:'direct',ack_received:true}),'Dostarczono · ACK');
});
