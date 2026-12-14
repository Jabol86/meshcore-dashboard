import test from 'node:test';
import assert from 'node:assert/strict';
import {messageRegion,delivery,upsert,companionHashMode} from '../custom_components/meshcore_dashboard/frontend/model.js';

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
