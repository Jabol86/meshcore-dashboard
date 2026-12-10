import test from 'node:test';
import assert from 'node:assert/strict';
import {technicalNotice,filterContacts,neighborData,upsert,delivery,rates,chartPoints} from '../custom_components/meshcore_dashboard/frontend/model.js';

test('ordinary sends are absent from technical history, failures remain',()=>{
 for(const s of ['Radio przyjęło wiadomość kanałową.','Dostarczono · ACK','Radio przyjęło wiadomość. Oczekiwanie na ACK…','RPT: zapytanie zakończone'])assert.equal(technicalNotice(s),false);
 for(const s of ['Błąd nadania companiona: not_connected','Companion: utracono połączenie z radiem.','Companion: połączenie przywrócone.','Błąd zapytania do RPT: timeout'])assert.equal(technicalNotice(s),true);
});
test('contact discovery defaults to people and combines name with type',()=>{
 const list=[{id:'a',name:'Dom osoba',type:1},{id:'b',name:'Dom RPT',type:2},{id:'c',name:'Pole osoba',type:1}];
 assert.deepEqual(filterContacts(list).map(c=>c.id),['a','c']);
 assert.deepEqual(filterContacts(list,'dom','2').map(c=>c.id),['b']);
 assert.equal(filterContacts(list,'DOM','all').length,2);
});
test('sparse final delivery updates stop collection and preserve the own message',()=>{
 let list=upsert([],{entry_id:'a',send_id:'tx',outgoing:true,message:'Hello',message_type:'channel',collecting:true,progressive:false});
 assert.equal(list[0].collecting,true);
 list=upsert(list,{entry_id:'a',send_id:'tx',progressive:true,rx_log_data:[{snr:9,path:'aa',path_len:1}]});
 assert.match(delivery(list[0]),/usłyszano 1 kopię RX/);
 list=upsert(list,{entry_id:'a',send_id:'tx',progressive:false,repeater_count:1});
 assert.equal(list.length,1);assert.equal(list[0].message,'Hello');assert.equal(list[0].outgoing,true);assert.equal(list[0].collecting,false);
 assert.doesNotMatch(delivery(list[0]),/nasłuch/);
});
test('neighbor parser accepts actual SDK wrappers without invented signal values',()=>{
 const data=neighborData({result:{neighbours_count:3,neighbours:[{pubkey:'AABBCCDD',snr:-4.3,secs_ago:21},{pubkey:'11223344',snr:null},{pubkey:'<script>',snr:10}]}});
 assert.equal(data.total,3);assert.equal(data.rows.length,2);assert.equal(data.rows[0].id,'aabbccdd');assert.equal(data.rows[1].snr,null);
 assert.equal(neighborData({result:null}),null);
});
test('chart intervals preserve true gaps and resets through reduction',()=>{
 const at=n=>new Date(n*60000).toISOString();
 const points=rates([0,5,'unavailable',10,20,1,7].map((state,i)=>({state,last_changed:at(i)})));
 assert.deepEqual(points.map(p=>p.value),[5,10,6]);
 assert.equal(points[0].from,0);assert.notEqual(points[0].segment,points[1].segment);assert.notEqual(points[1].segment,points[2].segment);
 const reduced=chartPoints(points,0,10*60000,1);
 assert.equal(reduced.length,3);assert.equal(reduced[1].from,3*60000);
});
