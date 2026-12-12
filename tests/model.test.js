import test from 'node:test';
import assert from 'node:assert/strict';
import {metricEntity,contacts,channels,upsert,matches,delivery,sendData,messageQuote,splitQuotedMessage,withMessageQuote,format,command,rates,path,esc,tracePath,chartPoints,radioQuality} from '../custom_components/meshcore_dashboard/frontend/model.js';

const row=(entry,uid,id)=>({platform:'meshcore',config_entry_id:entry,unique_id:uid,entity_id:id});
test('registry scopes renamed counters to companion and RPT identity',()=>{
 const rows=[row('A','A_nb_sent_aabbcc','sensor.renamed'),row('B','B_nb_sent_aabbcc','sensor.other'),row('A','A_repeater_def456abc012_nb_sent_def456','sensor.rpt'),row('A','A_repeater_abcdef123456_nb_sent_abcdef','sensor.rpt2')];
 assert.equal(metricEntity(rows,'A','nb_sent'),'sensor.renamed');assert.equal(metricEntity(rows,'B','nb_sent'),'sensor.other');
 assert.equal(metricEntity(rows,'A','nb_sent','def456abc012'),'sensor.rpt');assert.equal(metricEntity(rows,'B','nb_sent','def456abc012'),undefined);
});
test('online registry identity has pk10 and name rather than counter suffix',()=>{
 const rows=[row('A','A_repeater_def456abc012_online_def456abc0_my_rpt','binary_sensor.renamed')];
 assert.equal(metricEntity(rows,'A','online','def456abc012'),'binary_sensor.renamed');assert.equal(metricEntity(rows,'A','online','abcdef123456'),undefined);
});
test('contact discovery uses public keys and keeps added/discovered state',()=>{
 const data=contacts([{public_key:'DEF456ABC012'.padEnd(64,'a'),adv_name:'RPT A',type:2,added_to_node:true},{pubkey_prefix:'abcdef123456',type:2,added_to_node:false},{public_key:'bad'}]);
 assert.equal(data.length,2);assert.equal(data[0].id,'def456abc012');assert.equal(data[0].added,true);assert.equal(data[1].added,false);
 assert.deepEqual(channels([{channel_idx:0,channel_name:'Public'},{channel_idx:1,channel_name:'#local'},{channel_idx:'2'}],[1]),[{id:'1',name:'#local'}]);
});
test('channel zero is a valid explicit target, stale target is refused',()=>{
 const call=sendData('A','channel','0',' hello ',[{id:'0'}]);assert.equal(call.data.channel_idx,0);assert.equal(call.data.entry_id,'A');assert.equal(call.data.truncate,false);
 assert.throws(()=>sendData('A','channel','1','hi',[{id:'0'}]));assert.throws(()=>sendData('','direct','def456abc012','hi',[{id:'def456abc012'}]));
});
test('DM limit counts UTF-8 bytes and preserves full text',()=>{
 const o=[{id:'def456abc012'}];assert.equal(sendData('A','direct',o[0].id,'ą'.repeat(80),o).data.message.length,80);
 assert.throws(()=>sendData('A','direct',o[0].id,'ą'.repeat(81),o),/160/);
});
test('progressive delivery merges send_id without duplicating and isolates entries',()=>{
 const d={entry_id:'A',send_id:'123',message:'hi',outgoing:true,message_type:'channel',channel_idx:0,timestamp:'2026-12-08T12:00:00Z',collecting:true};
 let list=upsert([],d);list=upsert(list,{entry_id:'A',send_id:'123',repeater_count:2,collecting:false,progressive:false});assert.equal(list.length,1);assert.equal(list[0].message,'hi');assert.match(delivery(list[0]),/2/);assert.doesNotMatch(delivery(list[0]),/zbieranie/);
 list=upsert(list,{...d,entry_id:'B'});assert.equal(list.length,2);
});
test('incoming adaptive updates merge on entity and timestamp',()=>{
 const d={entry_id:'A',entity_id:'binary_sensor.channel',timestamp:'2026-12-08T12:00:00Z',message_type:'channel',channel_idx:1,message:'hello'};
 const result=upsert(upsert([],d),{entry_id:'A',entity_id:d.entity_id,timestamp:d.timestamp,rx_log_data:[{snr:5}]});assert.equal(result.length,1);assert.equal(result[0].channel_idx,1);
});
test('ACK is the only delivered label for DM and repeat counts are not ACK',()=>{
 assert.match(delivery({outgoing:true,message_type:'direct',ack_received:true}),/Dostarczono/);
 assert.match(delivery({outgoing:true,message_type:'direct',ack_received:false}),/Brak potwierdzenia/);
 assert.doesNotMatch(delivery({outgoing:true,message_type:'channel',repeater_count:5}),/Dostarczono/);
 assert.equal(matches({message_type:'channel',channel_idx:0},'channel','0'),true);
 assert.equal(matches({message_type:'direct',pubkey_prefix:'abcdef123456'},'direct','def456abc012'),false);
});
test('remote command is scoped and quoted, no companion configuration prefix',()=>{
 assert.equal(command('status','def456abc012'),'req_status_sync def456abc012');assert.equal(command('console','def456abc012','set name "New RPT"'),'send_cmd def456abc012 "set name \\"New RPT\\""');
 assert.throws(()=>command('login','def456abc012','bad\nvalue'));assert.throws(()=>command('status','bad'));
 assert.match(command('login','def456abc012','a"b\\c'),/^send_login_sync def456abc012 /);
});
test('missing measurements never turn into zero',()=>{assert.equal(format(undefined),'—');assert.equal(format({state:'unavailable'}),'—');assert.equal(format({state:'0'}),'0');assert.equal(format({state:'92',attributes:{unit_of_measurement:'%'}}),'92 %');});
test('rates skip unavailable data and counter resets',()=>{
 const at=n=>new Date(Date.UTC(2026,11,8,12,n)).toISOString();
 const data=[{state:'10',last_changed:at(0)},{state:'20',last_changed:at(1)},{state:'3',last_changed:at(2)},{state:'8',last_changed:at(3)},{state:'unavailable',last_changed:at(4)},{state:'30',last_changed:at(5)}];
 assert.deepEqual(rates(data).map(x=>x.value),[10,5]);
});
test('routes respect hash width; message text is escaped',()=>{assert.equal(path({out_path_len:2,out_path:'aabbccdd',out_path_hash_mode:1}),'aabb → ccdd · 2 hopów');assert.match(path({out_path_len:-1}),/nieznana/);assert.equal(esc('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;');});
test('remote adverts and neighbour discovery address RPT instead of companion',()=>{assert.equal(command('advert_local','def456abc012'),'send_cmd def456abc012 "advert.zerohop"');assert.equal(command('advert_flood','def456abc012'),'send_cmd def456abc012 "advert"');assert.equal(command('discover_neighbours','def456abc012'),'send_cmd def456abc012 "discover.neighbors"');});
test('manual trace builds outbound, target and return without changing contact',()=>{assert.deepEqual(tracePath('def456abc012','a1,b2',1),{outbound:['a1','b2','de'],roundtrip:['a1','b2','de','b2','a1'],path:'a1b2deb2a1',flags:0,width:1});assert.equal(tracePath('def456abc012','aabb',2).path,'aabbdef4aabb');assert.equal(tracePath('def456abc012','',4).path,'def456ab');assert.throws(()=>tracePath('def456abc012','zz',1));assert.throws(()=>tracePath('def456abc012','aabb',1));assert.throws(()=>tracePath('def456abc012',Array(9).fill('aabbccdd').join(','),4));});
test('chart bounds work and large samples are reduced without invented measurements',()=>{const rows=Array.from({length:1000},(_,i)=>({t:i,value:2}));const result=chartPoints(rows,100,900,80);assert.ok(result.length<=81);assert.ok(result.every(x=>x.t>=100&&x.t<=900&&x.value===2));assert.deepEqual(chartPoints(rows,-2,-1),[]);});

test('signal quality uses clear labels and preserves missing measurements',()=>{
 assert.equal(radioQuality('last_snr',{state:8}).label,'Bardzo dobry odbiór');
 assert.equal(radioQuality('last_snr',{state:0}).label,'Dobry odbiór');
 assert.equal(radioQuality('last_snr',{state:-5}).tone,'amber');
 assert.equal(radioQuality('last_snr',{state:'unavailable'}),null);
 assert.equal(radioQuality('last_snr',{state:null}),null);
 assert.equal(radioQuality('last_rssi',{state:-70}).tone,'green');
});

test('channel regions scope one send while leaving DM and defaults unchanged',()=>{
 const channels=[{id:'0'}];
 assert.equal(sendData('A','channel','0','hi',channels,' #pl-mz ').data.scope,'pl-mz');
 assert.equal('scope' in sendData('A','channel','0','hi',channels,'').data,false);
 assert.equal('scope' in sendData('A','direct','0','hi',channels,'pl-mz').data,false);
 for(const invalid of ['#','*','0','None','pl mz']){
  assert.throws(()=>sendData('A','channel','0','hi',channels,invalid),/nazwę regionu/);
 }
});

test('quotes include an excerpt and preserve multiline replies',()=>{
 const quote=messageQuote({sender_name:'Jan: RPT',message:'> Anna: Stary cytat\nTekst\nna dwóch liniach'});
 assert.deepEqual(splitQuotedMessage(withMessageQuote('Odpowiadam\nDruga linia',quote)),
  {author:'Jan RPT',excerpt:'Tekst na dwóch liniach',body:'Odpowiadam\nDruga linia'});
 assert.equal(withMessageQuote('  ',quote),'');
 assert.equal(withMessageQuote(' bez cytatu ',null),'bez cytatu');
});
test('quoted snippets respect the byte budget without splitting UTF-8 code points',()=>{
 const quote=messageQuote({sender_name:'ą'.repeat(30),message:'📡'.repeat(80)});
 assert.ok(new TextEncoder().encode(quote.author).length<=24);
 assert.ok(new TextEncoder().encode(quote.excerpt).length<=56);
 assert.match(quote.excerpt,/^📡+…$/u);
 assert.throws(()=>sendData('A','direct','001','', [{id:'001'}]),/Wpisz wiadomość/);
 assert.throws(()=>sendData('A','direct','001',withMessageQuote('x'.repeat(150),quote),[{id:'001'}]),/160/);
});
