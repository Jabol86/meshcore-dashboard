import test from 'node:test';
import assert from 'node:assert/strict';
import {technicalNotice,filterContacts,neighborData,upsert,delivery,rates,chartPoints,metricChoices,appendTraceHop,discoveryRemaining} from '../custom_components/meshcore_dashboard/frontend/model.js';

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
 assert.match(delivery(list[0]),/odebrane retransmisje: 1/);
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

test('metric choices preserve an empty selection and reject stale keys',()=>{
 assert.deepEqual(metricChoices([],['nb_sent']),[]);
 assert.deepEqual(metricChoices(['last_snr','fake','last_snr','frequency'],[]),['last_snr','frequency']);
 assert.deepEqual(metricChoices(null,['nb_sent']),['nb_sent']);
});
test('trace picker appends the chosen repeater at the selected hash width',()=>{
 assert.equal(appendTraceHop('def456abc012','','abcdef123456',2),'abcd');
 assert.equal(appendTraceHop('def456abc012','abcd','aabbccddeeff',2),'abcd,aabb');
 assert.throws(()=>appendTraceHop('def456abc012','ab','aabbccddeeff',2));
 assert.throws(()=>appendTraceHop('def456abc012','','bad',1));
});
test('neighbor discovery countdown uses the deadline, including after a hidden tab',()=>{
 assert.equal(discoveryRemaining({until:61000},1000),60);
 assert.equal(discoveryRemaining({until:61000},60001),1);
 assert.equal(discoveryRemaining({until:61000},65000),0);
 assert.equal(discoveryRemaining(null,0),0);
});
