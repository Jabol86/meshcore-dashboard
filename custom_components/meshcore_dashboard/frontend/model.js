export const VERSION='1.7.14';
export function messageHashBytes(data){
 const size=data?.path_hash_size,mode=data?.path_hash_mode;
 if(Number.isInteger(size)&&size>=1&&size<=3)return size;
 if(Number.isInteger(mode)&&mode>=0&&mode<=2)return mode+1;
 return null;
}
export function companionHashMode(response){
 const mode=response?.path_hash_mode;
 if(!Number.isInteger(mode)||mode<0||mode>2)throw Error('Firmware nie zwrócił obsługiwanego trybu hashy. Sprawdź wersję firmware i integracji MeshCore.');
 return mode;
}
export function retransmissionStatus(message,now=Date.now()){
 if(!message.outgoing||message.message_type!=='channel')return null;
 const reported=message.repeater_count,logged=Array.isArray(message.rx_log_data)?message.rx_log_data.length:null;
 const count=Number.isInteger(reported)&&reported>=0?Math.max(reported,logged??0):logged;
 const expired=message.observation_expired||((message.collecting||message.progressive)&&now-epochSeconds(message.timestamp)*1000>60000);
 const waiting=!!(message.collecting||message.progressive)&&!expired;
 if(count>0)return {phase:'confirmed',count,retry:false,label:`Odebrane retransmisje: ${count}. To nie jest ACK odbiorców.${waiting?' Nasłuch nadal trwa.':''}`};
 if(message.repeats_observable===false)return {phase:'unknown',count:null,retry:false,label:'Radio nie udostępnia obserwacji retransmisji tej wiadomości.'};
 if(waiting)return {phase:'pending',count:0,retry:false,label:'Nie odebrano jeszcze retransmisji. Nasłuch trwa.'};
 if(count===0||expired)return {phase:'empty',count:count===0?0:null,retry:true,label:expired?'Nasłuch zakończony bez końcowego raportu. Brak retransmisji nie oznacza braku odbiorców.':'Nie odebrano retransmisji. Brak retransmisji nie oznacza braku odbiorców.'};
 return {phase:'unknown',count:null,retry:false,label:'Brak danych o retransmisjach tej wiadomości.'};
}
export function retryChannelMessage(message,entry,channels){
 if(!message.outgoing||message.message_type!=='channel'||message.entry_id!==entry)throw Error('Wybierz companiona, z którego nadano wiadomość.');
 if(!Object.hasOwn(message,'scope'))throw Error('Brak zapisanego regionu nadania. Skopiuj treść i wybierz region przed wysłaniem.');
 const target=String(message.channel_idx),channel=channels.find(c=>c.id===target);
 if(!channel||(message.channel&&message.channel!==channel.name))throw Error('Kanał tej wiadomości nie jest już dostępny albo został zmieniony.');
 if(message.scope!==null&&typeof message.scope!=='string')throw Error('Nieprawidłowy zapis regionu wiadomości.');
 return sendData(entry,'channel',target,message.message,channels,message.scope||'');
}
export const METRICS=[
 ['nb_sent','Pakiety wysłane','green','mdi:arrow-up'],['nb_recv','Pakiety odebrane','blue','mdi:arrow-down'],
 ['battery_percentage','Bateria','amber','mdi:battery'],['last_rssi','Ostatni RSSI','blue','mdi:signal'],
 ['last_snr','Ostatni SNR','blue','mdi:sine-wave'],['noise_floor','Poziom szumu','blue','mdi:waveform'],
 ['tx_queue_len','Kolejka TX','amber','mdi:layers-triple'],['recv_errors','Błędy RX','red','mdi:alert-outline'],
 ['tx_airtime','Czas nadawania','green','mdi:timer-outline'],['rx_airtime','Czas odbioru','blue','mdi:timer-outline'],
 ['sent_flood','TX flood','green','mdi:arrow-up'],['sent_direct','TX direct','green','mdi:arrow-up'],
 ['recv_flood','RX flood','blue','mdi:arrow-down'],['recv_direct','RX direct','blue','mdi:arrow-down'],
 ['uptime','Czas pracy','blue','mdi:clock-outline'],['battery_voltage','Napięcie baterii','amber','mdi:flash'],
 ['frequency','Częstotliwość','blue','mdi:radio-tower'],['tx_power','Moc TX','green','mdi:transmission-tower'],
];
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const hex=v=>/^[a-f\d]{12,64}$/i.test(String(v||''));
export const quote=v=>`"${String(v).replace(/\\/g,'\\\\').replace(/"/g,'\\"')}"`;
export const time=v=>{const d=new Date(typeof v==='number'?v*1000:v);return Number.isNaN(+d)?'—':d.toLocaleString('pl-PL');};
export function metricEntity(rows,entry,key,prefix='',overrides={}){
 if(overrides?.[key])return overrides[key];
 return rows.find(r=>{
  if(r.platform!=='meshcore'||r.config_entry_id!==entry)return false;
  const uid=String(r.unique_id||'');
  if(!prefix)return uid.startsWith(`${entry}_${key}_`)&&/^[a-f\d]{6}$/i.test(uid.slice(`${entry}_${key}_`.length));
  const start=`${entry}_repeater_`;if(!uid.startsWith(start))return false;
  if(key==='online')return uid.slice(start.length).toLowerCase().startsWith(prefix.slice(0,12).toLowerCase())&&/^[a-f\d]+_online_[a-f\d]{10}_/i.test(uid.slice(start.length));
  const m=uid.slice(start.length).match(/^([a-f\d]+)_(.+)_([a-f\d]{6})$/i);
  return m&&m[2]===key&&m[1].toLowerCase().startsWith(prefix.slice(0,12).toLowerCase());
 })?.entity_id;
}
export function entries(rows,devices){return [...new Set(rows.filter(r=>r.platform==='meshcore').map(r=>r.config_entry_id).filter(Boolean))].map(id=>{
 const entity=metricEntity(rows,id,'node_status'),row=rows.find(r=>r.entity_id===entity),device=devices.find(d=>d.id===row?.device_id);
 return {id,entity,name:device?.name_by_user||device?.name||id};
});}
export function contacts(list=[]){return list.filter(c=>hex(c.public_key||c.pubkey_prefix)).map(c=>({...c,id:String(c.public_key||c.pubkey_prefix).slice(0,12).toLowerCase(),name:String(c.adv_name||c.name||c.pubkey_prefix||'Nieznany'),added:c.added_to_node===true,type:Number(c.type)}));}
export function channels(list=[],allowed){return list.filter(c=>Number.isInteger(c.channel_idx)&&(!allowed||allowed.includes(c.channel_idx))).map(c=>({id:String(c.channel_idx),name:c.channel_name||(c.channel_idx===0?'Public':`Kanał ${c.channel_idx}`)}));}
export const messageKey=d=>`${d.entry_id||''}/${d.send_id?'tx:'+d.send_id:d.entity_id+':'+d.timestamp}`;
export function upsert(list,d){const key=messageKey(d),i=list.findIndex(m=>messageKey(m)===key);const data=d.progressive===false&&d.collecting===undefined?{...d,collecting:false}:d;return i<0?[...list,{...data}].slice(-300):list.map((m,n)=>n===i?{...m,...data}:m);}
export function matches(d,mode,target){return !!target&&d.message_type===mode&&(mode==='channel'?String(d.channel_idx)===target:String(d.pubkey_prefix||d.contact_public_key||'').toLowerCase().startsWith(target.toLowerCase()));}
export function delivery(d){if(!d.outgoing)return 'Odebrano';if(d.message_type==='direct')return d.ack_received?'Dostarczono · ACK':d.progressive?'Radio przyjęło · oczekiwanie na ACK':'Brak potwierdzenia ACK';if(d.observation_expired||((d.collecting||d.progressive)&&Date.now()-epochSeconds(d.timestamp)*1000>60000))return 'Nadano · brak końcowego raportu RX';if(d.repeats_observable===false)return 'Nadano · powtórzenia nieobserwowalne';const count=Math.max(d.rx_log_data?.length||0,Number(d.repeater_count)||0);if(d.repeater_count==null&&!Array.isArray(d.rx_log_data)&&!d.collecting&&!d.progressive)return 'Nadano · brak danych o retransmisjach';return count?`Nadano · odebrane retransmisje: ${count}${d.collecting||d.progressive?' · nasłuch':''}`:d.collecting||d.progressive?'Nadano · nasłuch retransmisji…':'Nadano · nie odebrano retransmisji';}
// https://meshcorepolska.org/dokumentacja/meshcore/regionalizacja-wiadomosci
export const CHANNEL_REGIONS={
 'Polska i województwa':[
  ['pl','Polska'],['pl-ds','Dolnośląskie'],['pl-kp','Kujawsko-pomorskie'],
  ['pl-lu','Lubelskie'],['pl-lb','Lubuskie'],['pl-ld','Łódzkie'],['pl-ma','Małopolskie'],
  ['pl-mz','Mazowieckie'],['pl-op','Opolskie'],['pl-pk','Podkarpackie'],
  ['pl-pd','Podlaskie'],['pl-pm','Pomorskie'],['pl-sl','Śląskie'],['pl-sk','Świętokrzyskie'],
  ['pl-wn','Warmińsko-mazurskie'],['wlkp','Wielkopolskie'],['pl-zp','Zachodniopomorskie'],
 ],
 'Regiony lokalne':[
  ['bzg','Bydgoszcz'],['ldz','Łódź'],['rze','Rzeszów'],['gdn','Trójmiasto'],
  ['waw','Warszawa'],['wro','Wrocław'],['zachod','Zachód Polski'],['zgora','Zielona Góra'],
 ],
};
export function channelScope(value=''){
 const scope=value.trim().replace(/^#/,'');
 if(!value.trim())return '';
 if(!/^[a-z0-9-]+$/i.test(scope)||scope==='0'||scope==='None'){
  throw Error('Wpisz nazwę regionu używając liter, cyfr i myślników, np. pl-mz.');
 }
 return scope;
}
const messageEncoder=new TextEncoder();
// A region is a packet's flood scope, not the sender's geographic position.
// Missing correlation metadata must never be treated as a global flood.
export function messageRegion(message){
 if(message.message_type!=='channel')return null;
 const name=value=>typeof value==='string'&&value.trim()&&!['*','0','None'].includes(value.trim())?'#'+value.trim().replace(/^#/,''):null;
 const observed=data=>{
  const matches=[...new Set((Array.isArray(data.scope_matches)?data.scope_matches:[]).map(name).filter(Boolean))];
  if(matches.length>1)return 'niejednoznaczny ('+matches.join(', ')+')';
  const named=name(data.scope)||name(data.flood_scope)||matches[0];
  if(named)return named;
  if(data.region_scope===true||data.route_type===0)return 'nierozpoznany';
  if(data.route_type===1)return 'bez regionu';
  return null;
 };
 const requested=message.outgoing&&name(message.scope);
 const copies=[...new Set((message.rx_log_data||[]).map(observed).filter(Boolean))];
 const region=requested||observed(message)||(copies.length?copies.join(' / '):null);
 if(region)return {label:'Region: '+region,known:true,title:requested?'Region wybrany przy nadawaniu tej wiadomości.':'Zakres odebranych pakietów. Nie określa lokalizacji nadawcy ani regionu pierwotnego nadania.'};
 const radioDefault=message.outgoing&&Object.hasOwn(message,'scope');
 return {label:radioDefault?'Region: domyślny radia':'Region: brak danych',known:false,title:radioDefault?'Nie wymuszono regionu dla tej wysyłki. Bez danych z pakietu nie znamy ustawienia radia.':'Brak danych o regionie w tej wiadomości. Starsze archiwum lub brak korelacji z logiem radia nie pozwalają go ustalić.'};
}
function quoteSnippet(value,budget){
 const text=String(value??'').replace(/\s+/g,' ').trim();
 if(messageEncoder.encode(text).length<=budget)return text;
 let excerpt='',bytesUsed=0;
 for(const char of text){
  const bytes=messageEncoder.encode(char).length;
  if(bytesUsed+bytes>budget-3)break;
  excerpt+=char;bytesUsed+=bytes;
 }
 return excerpt.trimEnd()+'…';
}
export function splitQuotedMessage(message){
 const parts=String(message??'').match(/^> ([^:\r\n]+): ([^\r\n]+)\r?\n([\s\S]+)$/);
 return parts?{author:parts[1],excerpt:parts[2],body:parts[3]}:{body:message};
}
export function messageQuote(message){
 const author=quoteSnippet(String(message.sender_name||message.pubkey_prefix||'Nadawca').replaceAll(':',' '),24)||'Nadawca';
 const excerpt=quoteSnippet(splitQuotedMessage(message.message).body,56);
 return excerpt?{author,excerpt}:null;
}
export function withMessageQuote(text,quote){
 const reply=text.trim();
 return reply&&quote?'> '+quote.author+': '+quote.excerpt+'\n'+reply:reply;
}
export function sendData(entry,mode,target,message,options,region=''){
 if(!entry||!['channel','direct'].includes(mode)||!options.some(x=>x.id===target))throw Error('Wybierz dostępnego odbiorcę i companiona.');
 const text=message.trim();if(!text)throw Error('Wpisz wiadomość.');
 if(mode==='direct'&&new TextEncoder().encode(text).length>160)throw Error('Wiadomość prywatna przekracza 160 bajtów UTF-8.');
 const scope=mode==='channel'?channelScope(region):'';
 return {service:mode==='channel'?'send_channel_message':'send_message',data:{entry_id:entry,message:text,...(mode==='channel'?{channel_idx:Number(target),truncate:false,...(scope?{scope}:{})}:{pubkey_prefix:target})}};
}
export function format(state){if(!state||['unknown','unavailable',''].includes(state.state))return '—';if(state.attributes?.human_readable)return state.attributes.human_readable;const n=Number(state.state),u=state.attributes?.unit_of_measurement;return `${Number.isFinite(n)?new Intl.NumberFormat('pl-PL',{maximumFractionDigits:['MHz','V'].includes(u)?3:2}).format(n):state.state}${u?' '+u:''}`;}
export function command(action,key,value=''){
 if(!hex(key))throw Error('Nieprawidłowy klucz RPT.');const prefix=key.slice(0,12).toLowerCase();
 const names={status:'req_status_sync',telemetry:'req_telemetry_sync',neighbours:'fetch_all_neighbours',basic:'req_basic_sync',logout:'send_logout',add:'add_contact'};
 if(names[action])return `${names[action]} ${prefix}`;
 const remote={advert_local:'advert.zerohop',advert_flood:'advert',discover_neighbours:'discover.neighbors'};
 if(remote[action])return `send_cmd ${prefix} ${quote(remote[action])}`;
 if(action==='login'){if(!value||/[\r\n\0]/.test(value))throw Error('Wpisz hasło bez znaków nowej linii.');return `send_login_sync ${prefix} ${quote(value)}`;}
 if(action==='console'){if(!value.trim()||/[\r\n\0]/.test(value))throw Error('Wpisz jedno polecenie do RPT.');return `send_cmd ${prefix} ${quote(value.trim())}`;}
 throw Error('Nieznana akcja RPT.');
}
export function rates(rows=[]){
 let prev,segment=0;const points=[];
 for(const r of rows){const t=+new Date(r.last_updated||r.last_changed),n=Number(r.state);
  if(!Number.isFinite(t)||!Number.isFinite(n)||r.state==null||String(r.state).trim()===''){prev=undefined;segment++;continue;}
  const p=prev;prev={t,n};if(!p)continue;if(t<=p.t||n<p.n){segment++;continue;}
  points.push({t,from:p.t,value:(n-p.n)/((t-p.t)/60000),segment});
 }return points;
}
export function path(c){const n=Number(c.out_path_len);if(n===0)return 'Połączenie bezpośrednie · 0 hopów';if(n<0||!Number.isFinite(n))return 'Trasa nieznana';const width=(Number(c.out_path_hash_mode??0)+1)*2;return width>=2&&width<=8&&c.out_path?(String(c.out_path).match(new RegExp(`.{1,${width}}`,'g'))||[]).join(' → ')+` · ${n} hopów`:`${n} hopów`;}
export function tracePath(target,input='',width=1){
 if(!hex(target)||![1,2,4].includes(Number(width)))throw Error('Nieprawidłowy cel lub szerokość hashy trasy.');
 width=Number(width);const raw=String(input).trim(),hops=raw?raw.split(/[\s,;→>]+/).filter(Boolean).map(x=>x.toLowerCase()):[];
 if(hops.some(x=>x.length!==width*2||!/^[a-f\d]+$/i.test(x)))throw Error(`Każdy hop musi mieć ${width*2} znaki HEX. Podaj tylko hopy przed docelowym RPT.`);
 const outbound=[...hops,target.slice(0,width*2).toLowerCase()],roundtrip=[...outbound,...hops.slice().reverse()];
 if(roundtrip.length>63||roundtrip.length*width>64)throw Error('Trasa jest za długa. Skróć listę hopów.');
 return {outbound,roundtrip,path:roundtrip.join(''),flags:{1:0,2:1,4:2}[width],width};
}
export function chartValue(value){return Number.isFinite(value)?new Intl.NumberFormat('pl-PL',{maximumFractionDigits:value<1?2:1}).format(value):'—';}
export function chartPoints(rows,start,end,limit=240){
 const list=rows.filter(p=>p.t>=start&&p.t<=end&&Number.isFinite(p.value));if(list.length<=limit)return list;
 const span=Math.max(1,(end-start)/limit),bins=new Map();
 for(const p of list){const key=`${p.segment??0}/${Math.floor((p.t-start)/span)}`,bin=bins.get(key)||{t:p.t,from:p.from??p.t,value:0,n:0,segment:p.segment};bin.t=Math.max(bin.t,p.t);bin.from=Math.min(bin.from,p.from??p.t);bin.value+=p.value;bin.n++;bins.set(key,bin);}
 return [...bins.values()].map(b=>({...b,value:b.value/b.n}));
}

const RADIO_QUALITY={
 last_rssi:{cutoffs:[-115,-100,-85],labels:['Słaby sygnał','Umiarkowany sygnał','Dobry sygnał','Silny sygnał']},
 last_snr:{cutoffs:[-10,0,8],labels:['Niski · mniej zapasu','Niższy · LoRa może odbierać','Dobry odbiór','Bardzo dobry odbiór']},
 noise_floor:{cutoffs:[105,113,118],labels:['Wysoki szum','Podwyższony szum','Niski szum','Bardzo niski szum']},
};
export function radioQuality(key,state){
 const scale=RADIO_QUALITY[key];
 if(!scale||!state||state.state==null||String(state.state).trim()==='')return null;
 const reading=Number(state.state);
 if(!Number.isFinite(reading)||(key!=='last_snr'&&reading>=0))return null;
 const value=key==='noise_floor'?-reading:reading;
 const level=scale.cutoffs.filter(cutoff=>value>=cutoff).length;
 return {label:scale.labels[level],tone:['red','amber','green','green'][level]};
}

export function recordTransmission(previous,eventType,data){
 const isSent=eventType==='meshcore_message_sent';
 const failed=eventType==='meshcore_message_send_failed';
 const isUpdate=eventType==='meshcore_delivery_update';
 if(!isSent&&!failed&&!data.outgoing)return previous;
 if(sameSend(previous,data)){
  return {...previous,...data,progressive:data.progressive===true,collecting:data.collecting??(isUpdate?data.progressive===true:previous.collecting)};
 }
 if(isUpdate||(previous&&epochSeconds(data.timestamp)<epochSeconds(previous.timestamp)))return previous;
 return {...data,failed,collecting:data.collecting??(isSent&&data.message_type==='channel')};
}
function sameSend(a,b){return !!(a?.send_id&&a.send_id===b.send_id);}
function epochSeconds(value){return typeof value==='number'?value:Date.parse(value)/1000;}
const SEND_ERRORS={
 contact_not_found:'Brak kontaktu na radiu',not_connected:'Companion rozłączony',
 rejected:'Radio odrzuciło wiadomość',send_failed:'Błąd nadawania',
 traffic_policy:'Limit ruchu radiowego',too_long:'Wiadomość za długa',
};
export function lastTransmission(sensor,live){
 const state=String(sensor?.state||'').toLowerCase(),a=sensor?.attributes||{};
 const useLive=live&&!(Math.floor(epochSeconds(a.last_send_time))>Math.floor(epochSeconds(live.timestamp)));
 if(!useLive&&(!state||['idle','unknown','unavailable'].includes(state)))return null;
 const d=useLive?live:a;
 const channel=d.message_type==='channel';
 const count=d.repeater_count??d.rx_log_data?.length;
 const waiting=useLive?d.collecting||d.progressive===true:state==='waiting';
 let label,tone;
 if(d.failed){label='Nie nadano';tone='red';}
 else if(d.observation_expired){label='Nadano · brak końcowego raportu RX';tone='amber';}
 else if(channel){
  label=waiting?'Nadano · nasłuch retransmisji':'Nadano na kanale';
  tone='blue';
 }else if(d.ack_received===true||(!useLive&&state==='delivered')){label='Dostarczono · ACK';tone='green';}
 else if(waiting){label='Radio przyjęło · czeka na ACK';tone='blue';}
 else if(d.ack_received===false||(!useLive&&state==='unconfirmed')){label='Nadano · brak ACK';tone='amber';}
 else{label='Radio przyjęło wiadomość';tone='blue';}
 let detail='';
 if(d.failed)detail=[SEND_ERRORS[d.reason]||'Błąd nadania',d.detail].filter(Boolean).join(' · ');
 else if(channel){
  if(d.repeats_observable===false||(!useLive&&state==='unconfirmed'))detail='Brak danych o retransmisjach tej wiadomości';
  else if(Number.isInteger(count))detail=`Odebrane retransmisje: ${count}`;
 }
 return {label,tone,detail,message:useLive?d.message:a.last_message,timestamp:useLive?d.timestamp:a.last_send_time,
  channelIndex:d.channel_idx,receiver:d.receiver_name||d.receiver||d.channel,contact:d.contact_public_key||d.pubkey_prefix,channel};
}

function rxNumber(value){
 if(value==null||!['number','string'].includes(typeof value)||String(value).trim()==='')return null;
 const reading=Number(value);
 return Number.isFinite(reading)?reading:null;
}
function rxHops(value){
 const count=rxNumber(value);
 return Number.isInteger(count)&&count>=0&&count<=63?count:null;
}
function rxPath(data,count){
 const size=rxNumber(data.path_hash_size)??(data.path_hash_mode==null?null:rxNumber(data.path_hash_mode)+1);
 if(count===0)return [];
 if(count==null)return null;
 const nodes=data.path_nodes??data.parsed?.path_nodes;
 if(Array.isArray(nodes)&&nodes.length===count&&nodes.every(node=>typeof node==='string'&&/^(?:[\da-f]{2}){1,4}$/i.test(node))){
  if(nodes.every(node=>node.length===nodes[0].length))return nodes.map(node=>node.toLowerCase());
 }
 const path=typeof data.path==='string'?data.path.toLowerCase():'';
 const width=path.length/count;
 if(![2,4,6,8].includes(width)||(size!=null&&size*2!==width)||!/^[\da-f]+$/.test(path))return null;
 return Array.from({length:count},(_,i)=>path.slice(i*width,(i+1)*width));
}

export function radioTextPacket(event){
 if(!['EventType.RX_LOG_DATA','RX_LOG_DATA','rx_log_data'].includes(event.event_type))return null;
 const packet=event.payload,at=rxNumber(event.timestamp);
 if(!packet||Number(packet.payload_type)!==2||Number(packet.payload_ver??0)!==0||at==null)return null;
 // Version 0 text frames start with a destination and sender hash, one byte each.
 const header=typeof packet.pkt_payload==='string'?packet.pkt_payload.slice(0,4).toLowerCase():'';
 if(!/^[\da-f]{4}$/.test(header))return null;
 const route=rxNumber(packet.route_type),hops=rxHops(packet.path_len??packet.parsed?.path_len);
 if(![0,1,2,3].includes(route)||hops==null)return null;
 const flood=route<=1;
 return {
  entry:event.entry_id,at,dest:header.slice(0,2),sender:header.slice(2),flood,hops,
  snr:rxNumber(packet.snr),rssi:rxNumber(packet.rssi),
  path:flood?rxPath(packet,hops):null,
 };
}

export function matchDirectReception(message,packets,receiveKey){
 const sender=String(message.pubkey_prefix||'').toLowerCase(),dest=String(receiveKey||'').toLowerCase();
 const snr=rxNumber(message.snr??message.SNR),hops=rxHops(message.hop_count??message.path_len);
 const at=typeof message.timestamp==='number'?message.timestamp:Date.parse(message.timestamp)/1000;
 if(!hex(sender)||!/^([\da-f]{2})+$/i.test(dest)||snr==null||hops==null||!Number.isFinite(at))return null;
 // There is no shared message ID. Require one recent RF frame matching both
 // endpoint hashes, SNR and hops. Routed packets retain only the remaining path.
 const candidates=packets.filter(packet=>packet.entry===message.entry_id&&
  dest.startsWith(packet.dest)&&sender.startsWith(packet.sender)&&packet.snr===snr&&
  packet.hops===hops&&packet.at>=at-1.5&&packet.at<=at+.2);
 return candidates.length===1?candidates[0]:null;
}

export function directReception(message){
 const rf=message.radioReception;
 const reportedHops=rxHops(message.hop_count??message.path_len);
 const nativePath=rxPath(message,reportedHops);
 const path=reportedHops>0?nativePath??rf?.path:rf?.path;
 const hops=rf&&!rf.flood?null:reportedHops;
 return {
  rssi:rxNumber(message.rssi??message.RSSI)??rf?.rssi??null,
  snr:rxNumber(message.snr??message.SNR),
  hops,path,inferred:!nativePath?.length&&!!rf?.path?.length,
 };
}

export function repeaterHops(path,repeaters){
 return path.map(hash=>{
  const matching=repeaters.filter(rpt=>rpt.id.startsWith(hash));
  return {hash,name:matching.length===1?matching[0].name:null,ambiguous:matching.length>1};
 });
}

export function hopLabel(hops){
 if(hops==null)return '— hopów';
 if(hops===1)return '1 hop';
 return `${hops} ${hops%10>=2&&hops%10<=4&&!(hops%100>=12&&hops%100<=14)?'hopy':'hopów'}`;
}

export function channelReception(data){
 const hops=rxHops(data.path_len??data.hop_count);
 return {
  rssi:rxNumber(data.rssi??data.RSSI),
  snr:rxNumber(data.snr??data.SNR),
  hops,
  path:rxPath(data,hops),
 };
}


export const pythonBytes=hex=>"b'"+hex.match(/../g).map(x=>'\\x'+x).join('')+"'";
export function channelPlan(slot,name,secret=''){
 if(!Number.isInteger(slot)||slot<0||slot>255)throw Error('Slot musi być liczbą 0–255. Pojemność zależy od radia.');
 if(!name||/[\x00-\x1f]/.test(name)||new TextEncoder().encode(name).length>31)throw Error('Nazwa kanału: 1–31 bajtów UTF-8, bez znaków sterujących.');
 let key=secret.replace(/\s/g,'');
 if(key&&!/^[a-f\d]{32}$/i.test(key)){try{key=Array.from(atob(key),c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('');}catch{throw Error('Klucz kanału: 32 znaki HEX lub Base64 kodujące 16 bajtów.');}}
 if(key&&!/^[a-f\d]{32}$/i.test(key))throw Error('Klucz kanału musi mieć 16 bajtów (128 bitów).');
 if(name.startsWith('#')&&key)throw Error('Kanał # wylicza klucz z nazwy. Usuń wpisany klucz albo użyj nazwy bez #.');
 if(!key&&!name.startsWith('#'))throw Error('Podaj klucz prywatnego kanału albo nazwę #kanał dla klucza z nazwy.');
 return {command:`set_channel(${slot}, ${JSON.stringify(name)}${key?', '+pythonBytes(key):''})`};
}
export function channelDelete(slot){if(!Number.isInteger(slot)||slot<0||slot>255)throw Error('Nieprawidłowy slot.');return `set_channel(${slot}, "", ${pythonBytes('00'.repeat(16))})`;}
export function contactPlan(mode,value,list){
 if(mode==='card'){const hex=value.replace(/^meshcore:\/\//i,'').replace(/\s/g,'');if(!/^[a-f\d]+$/i.test(hex)||hex.length%2||hex.length<196||hex.length>1024)throw Error('Wklej pełną kartę kontaktu meshcore://… lub jej dane HEX. Sam klucz nie jest kartą kontaktu.');return {command:`import_contact ${hex}`};}
 const prefix=value.toLowerCase();if(!/^[a-f\d]{12,64}$/.test(prefix))throw Error('Podaj co najmniej 12 znaków HEX klucza znanego lub odkrytego kontaktu. Hash 1–2 bajty nie identyfikuje osoby jednoznacznie.');
 const found=list.filter(c=>String(c.public_key||c.id).toLowerCase().startsWith(prefix));if(found.length!==1)throw Error(found.length?'Prefiks pasuje do kilku kontaktów. Podaj dłuższy klucz.':'Nie znam tego kontaktu. Odbierz jego advert lub zaimportuj pełną kartę meshcore://…; sam klucz nie wystarcza w tym API.');
 const c=found[0];return c.added?{existing:c.id}:{command:`add_contact ${String(c.public_key||c.id).toLowerCase()}`,id:c.id};
}
export function archiveRecord(row,entry,mode,target){
 const text=typeof row?.message==='string'?row.message.trim():row?.message;if(typeof text!=='string'||!text.startsWith('MESHCORE_ARCHIVE_V1 '))return null;
 try{const d=JSON.parse(text.slice(20));if(d.entry_id!==entry||typeof d.message!=='string'||!matches(d,mode,target))return null;const t=typeof d.timestamp==='number'?d.timestamp*1000:Date.parse(d.timestamp);if(!Number.isFinite(t))return null;return {...d,history:true,structured:true,timestamp:new Date(t).toISOString()};}catch{return null;}
}


export const technicalNotice=text=>/błąd|błęd|nie udało|nie wysłano|timeout|odrzu|nie pobrano|utracono|przywrócone|niedostęp|wymaga.*administrator|nie można|nie powiod/i.test(text);
export const contactType=type=>({1:'Osoba',2:'Repeater',3:'Room server',4:'Czujnik'}[type]||'Inny / nieznany');
export function filterContacts(list,query='',type='1'){
 const q=query.toLocaleLowerCase('pl');
 return list.filter(c=>(type==='all'||String(c.type)===type)&&`${c.name} ${c.id}`.toLocaleLowerCase('pl').includes(q));
}
export function neighborData(response){
 const r=response?.result??response?.payload??response;
 if(!r||!Array.isArray(r.neighbours))return null;
 const rows=r.neighbours.filter(n=>n&&/^[a-f\d]{6,64}$/i.test(n.pubkey||'')).map(n=>({id:n.pubkey.toLowerCase(),snr:rxNumber(n.snr),rssi:rxNumber(n.rssi),age:rxNumber(n.secs_ago)}));
 return {rows,total:Number.isFinite(Number(r.neighbours_count))?Number(r.neighbours_count):rows.length,at:Date.now()};
}

export function metricChoices(value,fallback){
 const allowed=new Set(METRICS.map(([key])=>key));
 return [...new Set((Array.isArray(value)?value:fallback).filter(key=>allowed.has(key)))];
}
export function appendTraceHop(target,input,id,width){
 if(!hex(id))throw Error('Wybierz repeater z listy.');
 const parts=String(input).trim().split(/[\s,;→>]+/).filter(Boolean);
 const next=[...parts,id.slice(0,Number(width)*2)].join(',');tracePath(target,next,Number(width));return next;
}
export const discoveryRemaining=(scan,now=Date.now())=>scan?Math.max(0,Math.ceil((scan.until-now)/1000)):0;

export const searchText=v=>String(v||'').toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');
export function suggestRepeaters(list,query,target=''){
 const q=searchText(query).trim();return list.filter(c=>c.type===2&&c.id!==target&&(!q||searchText(`${c.name} ${c.id}`).includes(q))).sort((a,b)=>Number(searchText(b.name).startsWith(q))-Number(searchText(a.name).startsWith(q))||a.name.localeCompare(b.name,'pl')).slice(0,10);
}
export function traceToken(value,caret=value.length){
 const before=value.slice(0,caret),separator=Math.max(...[',',';','→','>'].map(c=>before.lastIndexOf(c)));
 let start=separator+1,end=value.length;for(let i=caret;i<value.length;i++)if(/[,;→>]/.test(value[i])){end=i;break;}
 const chunk=value.slice(start,caret);if(/^\s*(?:[a-f\d]{2,8}\s+)+[^,]*$/i.test(chunk)){const match=chunk.match(/^(\s*(?:[a-f\d]{2,8}\s+)+)/i);start+=match[0].length;}
 return {start,end,query:value.slice(start,caret).trim()};
}
export function replaceTraceName(target,value,id,width,caret=value.length){
 if(!hex(id))throw Error('Wybierz RPT z listy podpowiedzi.');const token=traceToken(value,caret);
 const next=value.slice(0,token.start)+id.slice(0,Number(width)*2)+value.slice(token.end);tracePath(target,next,Number(width));return next.trim().replace(/\s*,\s*/g,', ');
}
export function coordinates(value){
 const lat=value?.adv_lat??value?.latitude,lon=value?.adv_lon??value?.longitude;
 if(lat==null||lon==null||String(lat).trim()===''||String(lon).trim()==='')return null;
 const a=Number(lat),b=Number(lon);return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180&&(a!==0||b!==0)?{lat:a,lon:b}:null;
}
export function mercator({lat,lon}){const phi=Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180;return {x:(lon+180)/360,y:(1-Math.asinh(Math.tan(phi))/Math.PI)/2};}
export function distanceKm(a,b){const r=Math.PI/180,dlat=(b.lat-a.lat)*r,dlon=(b.lon-a.lon)*r;const h=Math.sin(dlat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dlon/2)**2;return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h)));}

export function traceSequence(input,width=2,returnPath=true){
 width=Number(width);if(![1,2,4].includes(width))throw Error('Wybierz szerokość hashy 1, 2 albo 4 bajty.');
 const outbound=String(input).trim().split(/[\s,;→>]+/).filter(Boolean).map(s=>s.toLowerCase());
 if(!outbound.length)throw Error('Dodaj przynajmniej jeden RPT do trasy.');
 if(outbound.some(h=>h.length!==width*2||!/^[a-f\d]+$/i.test(h)))throw Error(`Każda stacja musi mieć ${width*2} znaki HEX. Wybierz nazwę z podpowiedzi lub popraw szerokość hasha.`);
 const roundtrip=returnPath?[...outbound,...outbound.slice(0,-1).reverse()]:[...outbound];
 if(roundtrip.length>63||roundtrip.length*width>64)throw Error('Trasa jest za długa. Skróć listę RPT.');
 return {outbound,roundtrip,path:roundtrip.join(','),bytesHex:roundtrip.join(''),flags:{1:0,2:1,4:2}[width],width,returnPath};
}

export function hexMesh(width,height,radius=32){
 const nodes=[],links=[],cells=[],vertices=new Map(),edges=new Set(),dy=Math.sqrt(3)*radius;
 const vertex=(x,y)=>{const key=`${(Math.round(x*1000)/1000).toFixed(3)}/${(Math.round(y*1000)/1000).toFixed(3)}`;if(!vertices.has(key)){vertices.set(key,nodes.length);nodes.push([x,y]);}return vertices.get(key);};
 for(let c=-1;c<=Math.ceil(width/(radius*1.5))+1;c++)for(let r=-1;r<=Math.ceil(height/dy)+1;r++){
  const cx=c*radius*1.5,cy=(r+((c%2+2)%2)*.5)*dy,cell=[];
  for(let i=0;i<6;i++)cell.push(vertex(cx+radius*Math.cos(i*Math.PI/3),cy+radius*Math.sin(i*Math.PI/3)));
  cells.push(cell);for(let i=0;i<6;i++){const a=cell[i],b=cell[(i+1)%6],key=[Math.min(a,b),Math.max(a,b)].join('/');if(!edges.has(key)){edges.add(key);links.push([a,b]);}}
 }return {nodes,links,cells};
}

export function traceReadings(trace,known=[],companion='Companion'){
 const path=Array.isArray(trace?.path)?trace.path:[],outbound=Number.isInteger(trace?.outbound_count)?trace.outbound_count:null;
 const rows=path.map((hop,index)=>{
  const hash=typeof hop?.hash==='string'?hop.hash.toLowerCase():'',final=!hash&&index===path.length-1;
  const matches=hash&&/^[a-f\d]{2,16}$/.test(hash)?known.filter(c=>c.type===2&&c.id?.toLowerCase().startsWith(hash)):[];
  const name=final?companion:matches.length===1?matches[0].name:matches.length>1?`${hash} · ${matches.length} RPT`:`RPT ${hash||'?'}`;
  const snr=rxNumber(hop?.snr),quality=radioQuality('last_snr',{state:snr});
  return {index,hash,final,name,snr,quality,bars:snr==null?0:snr>=8?4:snr>=0?3:snr>=-10?2:1,ambiguous:matches.length>1,candidates:matches.map(c=>c.name),direction:final?'Powrót do companiona':outbound==null?'Odcinek '+(index+1):index<outbound?'Tam':'Powrót'};
 });
 return rows.map((row,index)=>({...row,from:index===0?companion:rows[index-1].name}));
}
