const assetVersion=new URL(import.meta.url).searchParams.get('version')||'1.2.0';
const assetURL=name=>{const url=new URL(name,import.meta.url);url.searchParams.set('version',assetVersion);return url.href;};
const [model,views]=await Promise.all([import(assetURL('./model.js')),import(assetURL('./views.js'))]);
const {VERSION,METRICS,esc,time,metricEntity,entries,contacts,channels,upsert,matches,delivery,sendData,format,command,rates,path,tracePath,chartValue,chartPoints,radioQuality,recordTransmission,lastTransmission,radioTextPacket,matchDirectReception,directReception,channelReception,repeaterHops,hopLabel,technicalNotice,filterContacts,contactType,neighborData,metricChoices,appendTraceHop,discoveryRemaining,suggestRepeaters,traceToken,replaceTraceName,coordinates,traceSequence,hexMesh,traceReadings}=model;
const {shell,icon,titles}=views;
const receptionNumber=new Intl.NumberFormat('pl-PL',{maximumFractionDigits:2});
let radioFont;
function loadRadioFont(){
 if(typeof FontFace==='undefined'||!document.fonts)return Promise.resolve();
 if(!radioFont){
  const existing=[...document.fonts].find(face=>face.family.replace(/[\"']/g,'')==='MeshCore Inter');
  const face=existing||new FontFace('MeshCore Inter',`url("${assetURL('./fonts/InterVariable.woff2')}") format("woff2")`,{weight:'100 900',style:'normal',display:'swap'});
  radioFont=face.load().then(loaded=>{if(!existing)document.fonts.add(loaded);}).catch(()=>{radioFont=null;});
 }
 return radioFont;
}

export class MeshcoreDashboard extends HTMLElement {
 applyAppearance(){
  const key='meshcore:appearance:v1:'+String(this._hass?.user?.id||'local');
  if(this.appearanceStorageKey!==key){this.appearanceStorageKey=key;this.radioModeStorageKey='meshcore:radio-mode:v1:'+String(this._hass?.user?.id||'local');try{const saved=localStorage.getItem(key);this.appearance=['classic','light','radio'].includes(saved)?saved:'radio';const mode=localStorage.getItem(this.radioModeStorageKey);this.radioMode=mode==='light'?'light':'dark';}catch{this.appearance='radio';this.radioMode='dark';}}
  if(this.getAttribute('data-theme')!==this.appearance)this.setAttribute('data-theme',this.appearance);
  if(this.getAttribute('data-radio-mode')!==this.radioMode)this.setAttribute('data-radio-mode',this.radioMode);
  const light=this.appearance==='light'||this.appearance==='radio'&&this.radioMode==='light'||this.appearance==='classic'&&this._hass?.themes?.darkMode===false;
  if(this.hasAttribute('light')!==light){this.toggleAttribute('light',light);this.drawMesh();}
  const select=this.$('#appearance-theme');if(select)select.value=this.appearance;const modes=this.$('#radio-mode-controls');if(modes)modes.hidden=this.appearance!=='radio';const modeSelect=this.$('#appearance-radio-mode');if(modeSelect)modeSelect.value=this.radioMode;
  if(this.appearance==='radio'&&!this.radioFontRequested){this.radioFontRequested=true;loadRadioFont().then(()=>{if(!this.isConnected)return;const chart=this.$('#chart');if(chart)chart.chartWidth=null;this.renderChart();});}
 }
 setAppearance(theme){
  this.applyAppearance();this.appearance=['classic','light','radio'].includes(theme)?theme:'radio';
  let saved=true;try{localStorage.setItem(this.appearanceStorageKey,this.appearance);}catch{saved=false;}
  this.applyAppearance();this.text('#appearance-status',saved?'Zapisano wygląd w tej przeglądarce.':'Wygląd zmieniony. Przeglądarka nie pozwala zapisać ustawienia.');
 }
 setRadioMode(mode){
  this.applyAppearance();this.radioMode=mode==='light'?'light':'dark';
  let saved=true;try{localStorage.setItem(this.radioModeStorageKey,this.radioMode);}catch{saved=false;}
  this.applyAppearance();this.text('#appearance-status',saved?'Zapisano tryb Radiowego w tej przeglądarce.':'Tryb zmieniony. Przeglądarka nie pozwala zapisać ustawienia.');
 }
 bindAppearance(){
  const open=this.$('#open-appearance'),dialog=this.$('#appearance-dialog');if(!open||!dialog)return;
  open.onclick=()=>{this.applyAppearance();this.text('#appearance-status','');dialog.showModal();};
  this.$('#appearance-close').onclick=()=>dialog.close();this.$('#appearance-theme').onchange=e=>this.setAppearance(e.target.value);this.$('#appearance-radio-mode').onchange=e=>this.setRadioMode(e.target.value);this.applyAppearance();
 }

 get notice(){return this._notice||'';}
 set notice(value){const text=String(value||'');if(text===this._notice)return;this._notice=text;if(!text||/…$/.test(text)||!technicalNotice(text))return;this.ensureNotices();const item={id:crypto.randomUUID(),text:text.slice(0,1200),at:Date.now(),entry:this.entry||'',name:this.entries?.().find(x=>x.id===this.entry)?.name||'MeshCore',read:false,tone:/błąd|błęd|nie udało|nie wysłano|timeout|odrzu|nie pobrano|utracono/i.test(text)?'error':/brak|wymaga|nieznan/i.test(text)?'warning':'info'};this.notifications=[item,...this.notifications].slice(0,100);this.toast=item;this.saveNotices();clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>this.dismissToast(),6000);}
 dismissToast(){const current=this.toast,node=this.$('#notification-toast');if(!current)return;if(!node||matchMedia('(prefers-reduced-motion: reduce)').matches){this.toast=null;this.updateNotifications();return;}node.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-6px) scale(.98)'}],{duration:170,easing:'ease-in',fill:'forwards'}).finished.then(()=>{if(this.toast===current){this.toast=null;this.updateNotifications();}}).catch(()=>{});}
 ensureNotices(){const key=`meshcore:notices:v1:${this._hass?.user?.id||'local'}`;if(this.noticeStorageKey===key)return;this.noticeStorageKey=key;try{const data=JSON.parse(localStorage.getItem(key)||'[]');this.notifications=Array.isArray(data)?data.filter(x=>x&&technicalNotice(x.text)&&typeof x.id==='string'&&typeof x.text==='string'&&Number.isFinite(x.at)).slice(0,100):[];}catch{this.notifications=[];}}
 saveNotices(){try{localStorage.setItem(this.noticeStorageKey,JSON.stringify(this.notifications));}catch{}}
 updateNotifications(){this.ensureNotices();const unread=this.notifications.filter(x=>!x.read).length;this.text('#notification-count',unread?String(unread):'');const button=this.$('#notifications-toggle');if(button){button.setAttribute('aria-label',`Komunikaty: ${unread} nowych`);button.setAttribute('aria-expanded',String(!!this.$('#notifications-dialog')?.open));}const toast=this.$('#notification-toast');if(toast){toast.hidden=!this.toast;if(this.toast){if(toast.noticeId!==this.toast.id){toast.noticeId=this.toast.id;toast.getAnimations().forEach(a=>a.cancel());if(!matchMedia('(prefers-reduced-motion: reduce)').matches)toast.animate([{opacity:0,transform:'translateY(-10px) scale(.97)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});}this.text('#toast-text',this.toast.text);toast.dataset.tone=this.toast.tone;}}const list=this.$('#notifications-list');if(list&&this.$('#notifications-dialog')?.open)this.html(list,this.notifications.length?this.notifications.map(n=>`<article class="notification-item ${n.read?'':'unread'}" data-tone="${esc(n.tone)}"><div><b>${n.read?'':'● '}${esc(n.name)}</b><time>${esc(time(n.at/1000))}</time></div><p>${esc(n.text)}</p><button data-dismiss-notice="${esc(n.id)}" aria-label="Usuń komunikat">Usuń</button></article>`).join(''):'<p class="muted">Brak komunikatów. Nowe informacje i błędy pojawią się tutaj.</p>');this.$('#notifications-read')?.toggleAttribute('disabled',!unread);this.$('#notifications-clear')?.toggleAttribute('disabled',!this.notifications.length);}
 bindNotifications(){const dialog=this.$('#notifications-dialog');this.$('#notifications-toggle').onclick=()=>{dialog.open?dialog.close():dialog.showModal();this.updateNotifications();};this.$('#notifications-close').onclick=()=>dialog.close();dialog.onclose=()=>this.updateNotifications();this.$('#notifications-read').onclick=()=>{this.notifications=this.notifications.map(x=>({...x,read:true}));this.saveNotices();this.updateNotifications();};this.$('#notifications-clear').onclick=()=>{this.notifications=[];this.toast=null;this.saveNotices();this.updateNotifications();};this.$('#notifications-list').onclick=e=>{const b=e.target.closest('[data-dismiss-notice]');if(!b)return;this.notifications=this.notifications.filter(x=>x.id!==b.dataset.dismissNotice);if(this.toast?.id===b.dataset.dismissNotice)this.toast=null;this.saveNotices();this.updateNotifications();};this.$('#toast-close').onclick=()=>this.dismissToast();this.$('#toast-open').onclick=()=>{this.toast=null;dialog.showModal();this.updateNotifications();};}
 bindCompanionOptions(){const dialog=this.$('#companion-options');if(!dialog)return;this.$('#open-companion-options').onclick=()=>{dialog.showModal();this.updateCompanionOptions();this.readCompanionHashMode();clearInterval(this.peerTimer);this.peerTimer=setInterval(()=>{if(!dialog.open)return;this.peerIndex=(this.peerIndex||0)+1;this.updateCompanionOptions();},5000);};this.$('#close-companion-options').onclick=()=>dialog.close();dialog.onclose=()=>clearInterval(this.peerTimer);this.$('#companion-hash-read').onclick=()=>this.readCompanionHashMode();this.$('#companion-hash-save').onclick=()=>this.readCompanionHashMode(true);this.$('#companion-hash-mode').onchange=e=>{this.hashSetting().draft=e.target.value;this.updateHashSetting();};this.$('#discover-companion').onclick=()=>this.discoverCompanion();this.$('#announce-people').onclick=()=>this.announcePeople();this.all('[data-peer-step]').forEach(b=>b.onclick=()=>{this.peerIndex=(this.peerIndex||0)+Number(b.dataset.peerStep);this.updateCompanionOptions();});}
 hashSetting(){this.hashSettings??=new Map();if(!this.hashSettings.has(this.entry))this.hashSettings.set(this.entry,{mode:null,draft:'',feedback:''});return this.hashSettings.get(this.entry);}
 updateHashSetting(){
  const select=this.$('#companion-hash-mode');if(!select)return;
  const state=this.hashSetting(),blocked=this.busy||this.sending||this.panelReloading||!this.entry||!this._hass?.user?.is_admin;
  this.text('#companion-hash-current',state.mode==null?'Bieżące ustawienie: nieodczytane':`Bieżące ustawienie: ${state.mode+1} ${state.mode===0?'bajt':'bajty'}`);
  this.$('#companion-hash-status').dataset.phase=state.phase||'';this.text('#companion-hash-status',!this._hass?.user?.is_admin?'Zmiana i odczyt wymagają konta administratora HA.':state.feedback);
  select.value=state.draft;select.disabled=!!blocked||state.mode==null;
  this.$('#companion-hash-read').disabled=!!blocked;
  this.$('#companion-hash-save').disabled=!!blocked||state.mode==null||!['0','1','2'].includes(state.draft)||Number(state.draft)===state.mode;
 }
 async readCompanionHashMode(save=false){
  if(this.busy||this.sending||this.panelReloading||!this.entry||!this._hass?.user?.is_admin)return;
  const entry=this.entry,epoch=this.epoch,state=this.hashSetting(),requested=state.draft;
  if(save&&(state.mode==null||!['0','1','2'].includes(requested)||Number(requested)===state.mode))return;
  this.notice='';this.busy=true;state.phase='pending';state.feedback=save?'Zapisywanie na companionie…':'Odczytywanie z companiona…';this.updateNotice();
  let sent=false;
  try{
   if(save){await this.service('execute_command',{command:`set_path_hash_mode ${requested}`,record_to_console:false},entry);sent=true;}
   const mode=model.companionHashMode(await this.service('execute_command',{command:'send_device_query',record_to_console:false},entry));
   if(epoch!==this.epoch||entry!==this.entry)return;
   state.mode=mode;state.draft=String(mode);
   if(save&&mode!==Number(requested))throw Error('Odczyt radia nie potwierdził wybranego ustawienia.');
   state.phase='success';state.feedback=save?`✓ Zapisano i potwierdzono: ${mode+1} ${mode===0?'bajt':'bajty'}.`:'Odczytano bieżące ustawienie z radia.';
  }catch(error){if(epoch===this.epoch&&entry===this.entry){if(!save||sent)state.mode=null;state.phase='error';state.feedback=`${sent?'Zapis wysłany, ale bez potwierdzenia. ':''}Błąd: ${error.message}`;this.notice='Błąd ustawienia hashy companiona: '+error.message;}}
  finally{this.busy=false;if(epoch===this.epoch)this.updateNotice();}
 }
 async discoverCompanion(){if(this.scan||this.busy||this.sending||this.panelReloading||!this.entry)return;if(!this._hass?.user?.is_admin){this.notice='Wyszukiwanie wymaga konta administratora HA.';this.updateNotice();return;}const entry=this.entry,epoch=this.epoch,tag=crypto.getRandomValues(new Uint32Array(1))[0]||1;const bytes=new Uint8Array(4);new DataView(bytes.buffer).setUint32(0,tag,true);const tagHex=[...bytes].map(x=>x.toString(16).padStart(2,'0')).join('');this.scan={entry,tag:tagHex,found:new Set()};this.busy=true;this.notice='Wyszukiwanie nadajników w pobliżu…';this.updateNotice();this.updateCompanionOptions();try{await this.service('execute_command',{command:`send_node_discover_req(255, True, tag=${tag})`,record_to_console:false},entry);if(epoch!==this.epoch||entry!==this.entry)return;this.notice='Wysłano zapytanie. Nasłuchiwanie odpowiedzi przez 15 s…';this.scanTimer=setTimeout(()=>{if(!this.scan)return;const count=this.scan.found.size;this.scan=null;this.notice=count?`Wyszukiwanie zakończone: odpowiedziało ${count} nadajników.`:'Brak odpowiedzi na wyszukiwanie. Sprawdź zasięg i obsługę discovery w firmware; to nie dowodzi braku nadajników.';this.updateNotice();this.updateCompanionOptions();},15000);}catch(e){if(epoch===this.epoch){this.scan=null;this.notice=`Wyszukiwanie: błąd — ${e.message}`;}}finally{this.busy=false;if(epoch===this.epoch){this.updateNotice();this.updateCompanionOptions();}}}
 receiveDiscovery(data){if(!['EventType.DISCOVER_RESPONSE','DISCOVER_RESPONSE'].includes(data.event_type))return;const p=data.payload||{};const key=String(p.pubkey||'').toLowerCase();if(!/^[a-f\d]{12,64}$/.test(key))return;this.heardPeers??=new Map();const number=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;const item={key,snr:number(p.SNR),rssi:number(p.RSSI),snrIn:number(p.SNR_in),at:Date.now(),hops:number(p.path_len),type:p.node_type};this.heardPeers.set(`${this.entry}/${key}`,item);if(this.heardPeers.size>150)this.heardPeers.delete(this.heardPeers.keys().next().value);if(this.scan?.entry===this.entry&&String(p.tag).toLowerCase()===this.scan.tag)this.scan.found.add(key);this.updateCompanionOptions();}
 updateCompanionOptions(){const dialog=this.$('#companion-options');if(!dialog?.open)return;this.updateHashSetting();this.text('#options-companion-name',this.entries().find(x=>x.id===this.entry)?.name||'Wybierz companiona');this.text('#options-action-state',this.notice);const peers=[...(this.heardPeers||new Map()).entries()].filter(([key])=>key.startsWith(this.entry+'/')).map(([,value])=>value).sort((a,b)=>b.at-a.at);const index=peers.length?((this.peerIndex||0)%peers.length+peers.length)%peers.length:0,p=peers[index];this.text('#peer-count',peers.length?`${index+1} / ${peers.length} · zmiana co 5 s`:'Brak pomiarów discovery w tej sesji');this.text('#discovery-state',this.scan?'Nasłuchiwanie odpowiedzi…':peers.length?'Ostatnie odpowiedzi; nie oznaczają stałego połączenia.':'Uruchom wyszukiwanie. Wyniki wymagają zgodnego firmware i zdarzeń radia.');const button=this.$('#discover-companion');if(button)button.disabled=!!this.scan||!!this.busy||!!this.sending||!this.entry||!this._hass?.user?.is_admin;this.all('[data-peer-step]').forEach(b=>b.disabled=peers.length<2);if(!p){this.html('#peer-card','<p class="muted">Nie przypisujemy ostatniego SNR companiona do konkretnego nadajnika bez jego odpowiedzi.</p>');return;}const matches=this.contacts.filter(c=>c.id.startsWith(p.key)||p.key.startsWith(c.id));const name=matches.length===1?matches[0].name:`Nadajnik ${p.key.slice(0,12)}`;const q=radioQuality('last_snr',{state:p.snr});const age=Math.max(0,Math.floor((Date.now()-p.at)/1000)),stale=age>120;const bars=p.snr===null?0:p.snr>=8?4:p.snr>=0?3:p.snr>=-10?2:1;this.html('#peer-card',`<div class="peer-visual"><span>${icon('mdi:radio-handheld')}<small>Companion</small></span><div class="signal-bars ${stale?'stale':q?.tone||''}" role="img" aria-label="${esc(stale?'Pomiar historyczny':q?.label||'Brak SNR')}">${[1,2,3,4].map(n=>`<i class="${n<=bars?'lit':''}"></i>`).join('')}</div><span>${icon('mdi:radio-tower')}<small>${esc(name)}</small></span></div><b>${esc(name)}</b><code>${esc(p.key)}</code><p class="${stale?'muted':q?.tone||''}">${esc(stale?'Pomiar historyczny':q?.label||'Brak SNR')}</p><dl><div><dt>SNR odbierany tutaj</dt><dd>${p.snr===null?'—':esc(chartValue(p.snr))+' dB'}</dd></div><div><dt>RSSI odbierany tutaj</dt><dd>${p.rssi===null?'—':esc(chartValue(p.rssi))+' dBm'}</dd></div><div><dt>SNR zgłoszony przez nadajnik</dt><dd>${p.snrIn===null?'—':esc(chartValue(p.snrIn))+' dB'}</dd></div><div><dt>Trasa odpowiedzi</dt><dd>${p.hops===0?'Bezpośrednio':p.hops===null?'Nieznana':esc(p.hops)+' hopów · pomiar ostatniego odcinka'}</dd></div></dl><small>Odpowiedź discovery ${esc(time(p.at/1000))} · ${age} s temu${stale?' · wymaga ponownego pomiaru':''}</small>`);}


 resetChannelArchive(slot){this.messages=this.messages.filter(d=>d.entry_id!==this.entry||d.message_type!=='channel'||String(d.channel_idx)!==String(slot));this.drafts.delete(this.entry+'/channel/'+slot);this.draftQuotes.delete(this.entry+'/channel/'+slot);if(this.target===String(slot)&&this.$('#draft'))this.$('#draft').value='';try{localStorage.setItem(this.archiveKey()+'/slot/'+slot,String(Date.now()));}catch{}this.persistArchive();}
 bindDismiss(){this.all('dialog').forEach(dialog=>{let outside=false;const isOutside=e=>{const r=dialog.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;};dialog.addEventListener('pointerdown',e=>outside=e.target===dialog&&isOutside(e));dialog.addEventListener('click',e=>{if(outside&&e.target===dialog&&isOutside(e))dialog.close();outside=false;});});}
 archiveKey(){return `meshcore:messages:v1:${this._hass?.user?.id||'local'}/${this.entry}`;}
 restoreArchive(){if(!this.entry||this.restoredArchive===this.archiveKey())return;this.restoredArchive=this.archiveKey();try{const data=JSON.parse(localStorage.getItem(this.archiveKey())||'[]');if(Array.isArray(data))for(const d of data.filter(d=>d?.entry_id===this.entry&&typeof d.message==='string'&&d.message.length<=2000&&['channel','direct'].includes(d.message_type)&&Date.parse(d.timestamp)>Date.now()-7*86400000).slice(-300)){if(!this.messages.some(m=>model.messageKey(m)===model.messageKey(d)))this.messages.push({...d,cached:true});}}catch{}this.messages=this.messages.slice(-600);}
 persistArchive(){clearTimeout(this.archiveTimer);if(!this.entry)return;try{const records=this.messages.filter(d=>d.entry_id===this.entry&&typeof d.message==='string'&&!d.history).slice(-300).map(d=>({...d,rx_log_data:d.rx_log_data?.slice(-8)}));localStorage.setItem(this.archiveKey(),JSON.stringify(records));}catch{this.cacheWarning='Nie udało się zapisać wiadomości lokalnie (pamięć przeglądarki).';}}
 queueArchive(){clearTimeout(this.archiveTimer);this.archiveTimer=setTimeout(()=>this.persistArchive(),250);}
 channelFavorites(){const key=`meshcore:channel-favorites:v1:${this._hass?.user?.id||'local'}/${this.entry}`;this.channelFavoriteStore??=new Map();if(!this.channelFavoriteStore.has(key)){let value=[];try{value=JSON.parse(localStorage.getItem(key)||'[]');}catch{}this.channelFavoriteStore.set(key,new Set(Array.isArray(value)?value.filter(x=>/^\d{1,3}$/.test(x)):[]));}return {key,values:this.channelFavoriteStore.get(key)};}
 toggleChannelFavorite(id){const {key,values}=this.channelFavorites();values.has(id)?values.delete(id):values.add(id);try{localStorage.setItem(key,JSON.stringify([...values]));}catch{}this.renderTargets();}
 bindChatTools(){if(!this.$('#chat-manage'))return;if(this.$('#channel-favorite'))this.$('#channel-favorite').onclick=()=>this.toggleChannelFavorite(this.target);this.$('#chat-manage').onclick=()=>this.openChatManagement();this.$('#chat-manage-close').onclick=()=>this.$('#chat-manage-dialog').close();this.$('#clear-server-history').onclick=()=>this.clearServerHistory();this.$('#channel-form').onsubmit=e=>{e.preventDefault();this.saveChannel();};this.$('#delete-channel').onclick=()=>this.deleteChannel();this.$('#channel-region-form').onsubmit=e=>{e.preventDefault();this.saveChannelRegionSettings();};this.$('#channel-slot').oninput=()=>this.updateChannelSlot();this.$('#contact-search').oninput=()=>this.filterDiscoveredContacts();this.$('#contact-type').onchange=()=>this.filterDiscoveredContacts();if(this.$('#contact-list-type'))this.$('#contact-list-type').onchange=()=>{this.contactListType=this.$('#contact-list-type').value;this.renderTargets();};if(this.$('#channel-favorites-only'))this.$('#channel-favorites-only').onclick=()=>{this.channelOnlyFavorites=!this.channelOnlyFavorites;this.renderTargets();};this.$('#contact-form').onsubmit=e=>{e.preventDefault();this.addChatContact();};this.$('#chat-clear-local').onclick=()=>{this.messages=this.messages.filter(d=>d.entry_id!==this.entry||!matches(d,this.mode(),this.target));this.persistArchive();this.renderMessages();this.notice='Usunięto lokalną kopię tej rozmowy. Archiwum HA pozostaje bez zmian.';this.updateNotice();};}
 openChatManagement(){this.managementEntry=this.entry;this.$('#archive-clear-confirm').checked=false;const channel=this.config.view==='channels';this.$('#channel-form').hidden=!channel;this.$('#channel-region-form').hidden=!channel;this.$('#channel-region-shortcuts').value=this.scopeShortcuts().join(', ');this.$('#contact-form').hidden=channel;this.text('#chat-manage-title',channel?'Kanały na companionie':'Dodaj kontakt do companiona');this.text('#chat-manage-companion',this.entries().find(x=>x.id===this.entry)?.name||'Wybierz companiona');this.text('#chat-manage-status','');this.$('#channel-secret').value='';this.$('#contact-value').value='';this.$('#channel-overwrite').checked=false;this.$('#channel-delete-confirm').checked=false;const slot=this.channels.some(c=>c.id===this.target)?this.target:String(Array.from({length:256},(_,i)=>i).find(i=>!this.channels.some(c=>c.id===String(i)))??0);this.$('#channel-slot').value=slot;this.updateChannelSlot();this.$('#contact-discovered').innerHTML='<option value="">Wybierz odkryty kontakt…</option>'+this.contacts.filter(c=>!c.added).map(c=>`<option value="${esc(c.id)}">${esc(c.name)} · ${esc(c.id)}</option>`).join('');this.$('#contact-search').value='';this.$('#contact-type').value='1';this.filterDiscoveredContacts();this.$('#chat-manage-dialog').showModal();this.updateManagementButtons();}
 filterDiscoveredContacts(){const select=this.$('#contact-discovered'),previous=select.value;const list=filterContacts(this.contacts.filter(c=>!c.added),this.$('#contact-search').value,this.$('#contact-type').value);select.innerHTML='<option value="">Wybierz odkryty kontakt…</option>'+list.map(c=>`<option value="${esc(c.id)}">${esc(c.name)} · ${esc(contactType(c.type))} · ${esc(c.id)}</option>`).join('');if(list.some(c=>c.id===previous))select.value=previous;this.text('#contact-filter-count',`${list.length} pasujących odkrytych kontaktów`);}
 updateChannelSlot(){const slot=this.$('#channel-slot')?.value,c=this.channels.find(c=>c.id===slot);this.$('#channel-name').value=c?.name||'';this.$('#channel-region-setting').value=this.readChannelScope(this.channelScopeKey(slot));this.$('#channel-region-setting').disabled=!this.channelScopeKey(slot);this.text('#channel-region-status','');this.$('#channel-overwrite').checked=false;this.$('#channel-delete-confirm').checked=false;this.text('#channel-slot-state',c?`Slot ${slot}: ${c.name}. Zapis zastąpi obecny kanał.`:`Slot ${slot}: nie jest na liście skonfigurowanych kanałów. Radio sprawdzi dostępność slotu.`);this.updateManagementButtons();}
 updateManagementButtons(){const admin=!!this._hass?.user?.is_admin,blocked=this.busy||this.sending||this.panelReloading||!this.entry||!admin;this.all('#channel-form button,#contact-form button,#clear-server-history').forEach(b=>b.disabled=!!blocked);this.text('#management-access',admin?'Zmiany zostaną zapisane na wybranym companionie.':'Zapis wymaga konta administratora HA.');}
 async manageCommand(command,success){if(this.busy||this.sending||this.panelReloading)return false;if(!this.entry||this.managementEntry!==this.entry)throw Error('Companion się zmienił. Otwórz okno ponownie.');if(!this._hass?.user?.is_admin)throw Error('Zapis wymaga administratora HA.');const entry=this.entry,epoch=this.epoch;this.busy=true;this.text('#chat-manage-status','Zapisywanie na companionie…');this.updateNotice();this.updateManagementButtons();try{await this.service('execute_command',{command,record_to_console:false},entry);if(epoch!==this.epoch||entry!==this.entry)return false;this.text('#chat-manage-status',success);this.notice=success;await this.refreshData();return true;}catch(e){this.text('#chat-manage-status',`Błąd: ${e.message}`);this.notice=`Błąd zarządzania rozmowami: ${e.message}`;return false;}finally{this.busy=false;this.updateNotice();this.updateManagementButtons();}}
 async saveChannel(){try{const slot=Number(this.$('#channel-slot').value),name=this.$('#channel-name').value.trim(),key=this.$('#channel-secret').value.trim();const plan=model.channelPlan(slot,name,key);if(this.channels.some(c=>c.id===String(slot))&&!this.$('#channel-overwrite').checked)throw Error('Zaznacz zgodę na zastąpienie istniejącego kanału.');if(await this.manageCommand(plan.command,`Zapisano kanał ${name} w slocie ${slot}.`)){this.$('#channel-secret').value='';this.resetChannelArchive(slot);this.chooseTarget(String(slot));}}catch(e){this.text('#chat-manage-status',e.message);}}
 async deleteChannel(){try{const slot=Number(this.$('#channel-slot').value);if(!this.channels.some(c=>c.id===String(slot)))throw Error('Wybierz istniejący kanał.');if(!this.$('#channel-delete-confirm').checked)throw Error('Zaznacz potwierdzenie usunięcia kanału z radia.');if(await this.manageCommand(model.channelDelete(slot),`Usunięto kanał ze slotu ${slot}.`)){const {key,values}=this.channelFavorites();values.delete(String(slot));this.resetChannelArchive(slot);try{localStorage.setItem(key,JSON.stringify([...values]));}catch{}if(this.target===String(slot)){this.saveDraft();this.target='';this.$('#draft').value='';this.renderTargets();this.loadHistory();}this.updateChannelSlot();}}catch(e){this.text('#chat-manage-status',e.message);}}
 async addChatContact(){try{const mode=this.$('#contact-mode').value,value=mode==='discovered'?this.$('#contact-discovered').value:this.$('#contact-value').value.trim();const plan=model.contactPlan(mode,value,this.contacts);if(plan.existing){this.chooseTarget(plan.existing);this.$('#chat-manage-dialog').close();return;}if(await this.manageCommand(plan.command,'Zapisano kontakt na companionie.')){this.$('#contact-value').value='';if(plan.id){this.chooseTarget(plan.id);}}}catch(e){this.text('#chat-manage-status',e.message);}}


 navigateIntegration(domain){this.all('dialog[open]').forEach(d=>d.close());history.pushState(null,'','/config/integrations/integration/'+domain);window.dispatchEvent(new Event('location-changed'));}
 openCompanions(){const all=entries(this.rows,this.devices);this.html('#companion-list',all.map(item=>{const state=this._hass.states[metricEntity(this.rows,item.id,'node_status')];return '<div><b>'+esc(item.name)+'</b><small>'+esc(state?.state||'Stan nieznany')+'</small><code>'+esc(item.id)+'</code></div>';}).join('')||'<p>Brak skonfigurowanych companionów.</p>');this.$('#companions-dialog').showModal();}
 bindCompanions(){this.$('#companions-close').onclick=()=>this.$('#companions-dialog').close();this.$('#companion-add').onclick=()=>this.navigateIntegration('meshcore');this.$('#dashboard-options').onclick=()=>this.navigateIntegration('meshcore_dashboard');for(const id of ['companion-add','dashboard-options'])this.$('#'+id).disabled=!this._hass?.user?.is_admin;}
 async clearServerHistory(){if(!this._hass?.user?.is_admin||this.busy||!this.entry)return;if(!this.$('#archive-clear-confirm').checked){this.text('#chat-manage-status','Potwierdź usunięcie archiwum tego companiona.');return;}const entry=this.entry;this.busy=true;this.updateNotice();try{await this._hass.callWS({type:'meshcore_dashboard/clear_history',entry_id:entry});this.messages=this.messages.filter(d=>d.entry_id!==entry);this.persistArchive();this.history=[];this.renderMessages();this.text('#chat-manage-status','Usunięto archiwum i lokalną kopię wiadomości tego companiona.');}catch(e){this.text('#chat-manage-status','Archiwum: '+e.message);}finally{this.busy=false;this.updateNotice();}}
 constructor(){super();this.attachShadow({mode:'open'});this.rows=[];this.devices=[];this.contacts=[];this.channels=[];this.messages=[];this.rfTextPackets=[];this.directReceptionTimer=0;this.pendingDirectReceptions=[];this.transmissions=new Map();this.history=[];this.unsubs=[];this.epoch=0;this.historyToken=0;this.chartToken=0;this.dataRequest=0;this.drafts=new Map();this.draftQuotes=new Map();this.channelScopes=new Map();this.channelScopeShortcuts=new Map();this.logs=new Map();this.replies=new Map();this.results=new Map();this.target='';this.rpt='';}
 $(selector){return this.shadowRoot.querySelector(selector);}
 all(selector){return this.shadowRoot.querySelectorAll(selector);}
 setConfig(config){
  if(!titles[config.view||'overview'])throw Error('MeshCore: nieznany widok.');
  if(config.channels&&(!Array.isArray(config.channels)||config.channels.some(x=>!Number.isInteger(x)||x<0||x>255)))throw Error('channels: lista indeksów 0–255.');
  this.saveDraft();this.config={...config,view:config.view||'overview'};this.entry=config.entry_id||'';this.target='';this.targets={};this.rpt='';this.render();
  if(this.isConnected&&this._hass)this.start();
 }
 set hass(hass){this._hass=hass;this.applyAppearance();if(this.isConnected&&this.config&&(this.connection!==hass.connection||!this.started))this.start();else this.scheduleStateUpdate();}
 watchedStateIds(){const key=[this.entry,this.config?.view,this.rows,this.contacts,this.rpt,this.config?.entities,this.config?.rpt_entities];if(this.watchKey&&key.every((v,i)=>v===this.watchKey[i]))return this.watchIds;this.watchKey=key;const ids=new Set();for(const [name] of METRICS){const id=this.entity(name);if(id)ids.add(id);}for(const name of ['node_status','last_message_delivery','rate_limiter_tokens']){const id=this.entity(name);if(id)ids.add(id);}if(this.config?.view==='rpt'){for(const row of this.rows){if(row.config_entry_id===this.entry&&row.unique_id?.includes('_neighbor_'))ids.add(row.entity_id);}for(const c of this.repeaters()){const id=this.entity('online',c.id);if(id)ids.add(id);}for(const name of ['battery_percentage','last_rssi','last_snr','uptime','nb_sent','nb_recv','recv_errors','airtime','rx_airtime']){const id=this.rpt&&this.entity(name,this.rpt);if(id)ids.add(id);}}this.watchIds=ids;return ids;}
 stateChanged(){const ids=this.watchedStateIds();let changed=this.snapshotIds!==ids;if(changed){this.snapshotIds=ids;this.stateSnapshot=new Map();}for(const id of ids){const s=this._hass?.states?.[id],old=this.stateSnapshot.get(id);if(!old||old[0]!==s||old[1]!==s?.state||old[2]!==s?.attributes){this.stateSnapshot.set(id,[s,s?.state,s?.attributes]);changed=true;}}return changed;}
 scheduleStateUpdate(){if(!this.config||!this.isConnected||!this.stateChanged()||this.stateFrame)return;this.stateFrame=requestAnimationFrame(()=>{this.stateFrame=0;if(this.isConnected)this.update();});}
 scheduleMessages(){if(this.messageFrame)return;this.messageFrame=requestAnimationFrame(()=>{this.messageFrame=0;if(this.isConnected){this.renderMessages();this.updateConsole();}});}
 connectedCallback(){this.flushArchive=()=>this.persistArchive();window.addEventListener('pagehide',this.flushArchive);this.motionQuery=matchMedia('(prefers-reduced-motion: reduce)');this.resumeMesh=()=>{this.startMeshAnimation();if(!document.hidden){this.markChannelRead();this.refreshChannelActivity();}};document.addEventListener('visibilitychange',this.resumeMesh);this.motionQuery.addEventListener('change',this.resumeMesh);this.measureViewport=()=>{if(!this.isConnected)return;const top=Math.max(0,this.getBoundingClientRect().top);this.style.setProperty('--meshcore-height',`${Math.max(260,(window.visualViewport?.height||innerHeight)-top)}px`);};window.addEventListener('resize',this.measureViewport);window.visualViewport?.addEventListener('resize',this.measureViewport);requestAnimationFrame(this.measureViewport);if(this._hass&&this.config)this.start();}
 disconnectedCallback(){window.removeEventListener('pagehide',this.flushArchive);document.removeEventListener('visibilitychange',this.resumeMesh);this.motionQuery?.removeEventListener('change',this.resumeMesh);window.removeEventListener('resize',this.measureViewport);window.visualViewport?.removeEventListener('resize',this.measureViewport);this.saveDraft();this.networkMap?.destroy();this.mapRequest=(this.mapRequest||0)+1;this.visualObserver?.disconnect();cancelAnimationFrame(this.meshFrame);this.meshFrame=0;this.stop();}
 getCardSize(){return 12;}
 setLoading(loading,message=''){this.panelReloading=loading;if(message)this.notice=message;if(!loading){this.all('button,select').forEach(button=>button.disabled=false);this.update();}else this.updateNotice();}
 exportState(){this.saveDraft();return {heardPeers:this.heardPeers,peerIndex:this.peerIndex,view:this.config.view,neighborScans:this.neighborScans,peopleScan:this.peopleScan,neighbors:this.neighbors,channelOnlyFavorites:this.channelOnlyFavorites,contactListType:this.contactListType,chartHours:this.chartHours,onlyFavorites:this.onlyFavorites,traces:this.traces,rptPane:this.rptPane,targets:{...this.targets},entry:this.entry,target:this.target,rpt:this.rpt,drafts:new Map(this.drafts),draftQuotes:new Map(this.draftQuotes),channelScopes:new Map(this.channelScopes),channelScopeShortcuts:new Map(this.channelScopeShortcuts),messages:[...this.messages],transmissions:new Map(this.transmissions),logs:new Map(this.logs),replies:new Map(this.replies),results:new Map(this.results)};}
 restoreState(state){if(!state)return;if(this.config.panel_mode&&titles[state.view])this.config.view=state.view;for(const key of ['neighborScans','peopleScan','neighbors','channelOnlyFavorites','contactListType','heardPeers','peerIndex','chartHours','onlyFavorites','traces','rptPane','targets','entry','target','rpt','drafts','draftQuotes','channelScopes','channelScopeShortcuts','messages','transmissions','logs','replies','results'])if(state[key]!==undefined)this[key]=state[key];this.render();}
 switchView(view){if(!titles[view]||view===this.config.view||this.panelReloading)return;this.saveDraft();this.targets={...this.targets,[this.mode()]:this.target};this.config={...this.config,view};this.target=this.targets[this.mode()]||'';this.restoreLastChannel();this.history=[];this.historyToken++;this.chartToken++;this.chartData=null;if(!this.busy&&!this.sending)this.notice='';this.render();this.loadHistory();this.loadChart();}
 stop(){clearTimeout(this.unreadTimer);clearTimeout(this.feedbackTimer);if(this.entry&&this.restoredArchive===this.archiveKey())this.persistArchive();clearTimeout(this.archiveTimer);clearInterval(this.discoveryTicker);this.discoveryTicker=null;for(const timer of this.collectionTimers?.values()||[])clearTimeout(timer);this.collectionTimers?.clear();clearInterval(this.peerTimer);clearTimeout(this.scanTimer);clearTimeout(this.toastTimer);clearTimeout(this.chartTimer);this.toast=null;this.scan=null;this.traceTask?.cancel();cancelAnimationFrame(this.stateFrame);cancelAnimationFrame(this.messageFrame);clearTimeout(this.registryTimer);clearTimeout(this.directReceptionTimer);this.directReceptionTimer=0;this.rfTextPackets=[];this.pendingDirectReceptions=[];this.stateFrame=0;this.messageFrame=0;this.epoch++;this.dataRequest++;this.dataLoading=false;this.started=false;this.eventsReady=false;for(const unsub of this.unsubs.splice(0))unsub();this.connection=null;}
 entries(){if(this.entriesRows!==this.rows||this.entriesDevices!==this.devices){this.entriesRows=this.rows;this.entriesDevices=this.devices;this.entryList=entries(this.rows,this.devices).filter(e=>!this.config.companion_ids?.length||this.config.companion_ids.includes(e.id));}return this.entryList;}
 entity(key,prefix=''){if(this.lookupRows!==this.rows||this.lookupConfig!==this.config?.entities||this.lookupRPTConfig!==this.config?.rpt_entities){this.lookupRows=this.rows;this.lookupConfig=this.config?.entities;this.lookupRPTConfig=this.config?.rpt_entities;this.entityLookup=new Map();}const id=`${this.entry}/${prefix}/${key}`;if(!this.entityLookup.has(id))this.entityLookup.set(id,metricEntity(this.rows,this.entry,key,prefix,prefix?this.config?.rpt_entities?.[prefix]:this.config?.entities));return this.entityLookup.get(id);}
 state(key,prefix=''){return this._hass?.states?.[this.entity(key,prefix)];}
 mode(){return this.config?.view==='direct'?'direct':'channel';}
 options(){return this.mode()==='channel'?this.channels:this.contacts.filter(x=>x.added);}
 repeaters(){return this.contacts.filter(x=>x.type===2);}
 favoriteSet(){this.favoriteStore??=new Map();const key=`meshcore:favorites:v1:${this._hass?.user?.id||'local'}/${this.entry}`;if(!this.favoriteStore.has(key)){let saved=[];try{const value=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(value))saved=value.filter(v=>typeof v==='string'&&/^[a-f\d]{12}$/i.test(v)).slice(0,2000);}catch{}this.favoriteStore.set(key,new Set(saved));}return {key,values:this.favoriteStore.get(key)};}
 toggleFavorite(id=this.rpt){if(!id)return;const previous=this.rpt;const {key,values}=this.favoriteSet();if(values.has(id))values.delete(id);else values.add(id);try{localStorage.setItem(key,JSON.stringify([...values]));}catch{}if(this.onlyFavorites&&!values.has(this.rpt))this.rpt=this.repeaters().find(c=>values.has(c.id))?.id||'';this.renderTargets();this.updateRPT();if(previous!==this.rpt){this.chartData=null;this.loadChart();}this.updateNotice();}
 selected(){return this.repeaters().find(x=>x.id===this.rpt);}
 draftKey(){return `${this.entry}/${this.mode()}/${this.target}`;}
 remoteKey(key=this.rpt){return `${this.entry}/${key}`;}
 saveDraft(){const input=this.$('#draft');if(input)this.drafts.set(this.draftKey(),input.value);}
 async service(service,data={},entry=this.entry){
  if(!entry)throw Error('Wybierz companiona.');
  const result=await this._hass.callWS({type:'call_service',domain:'meshcore',service,service_data:{...data,entry_id:entry},return_response:true});
  const response=result?.response??result;
  if(!response||typeof response!=='object')throw Error('Integracja nie zwróciła odpowiedzi.');
  if(response.error)throw Error(`${response.error}${response.detail?': '+response.detail:''}`);
  return response;
 }
 async sendCompanionAdvert(flood){if(this.busy||this.sending||this.panelReloading||!this.entry)return;if(!this._hass?.user?.is_admin){this.notice='Advert wymaga konta administratora HA.';this.updateNotice();return;}this.busy=true;const entry=this.entry,epoch=this.epoch;this.notice=`Companion: wysyłanie advertu ${flood?'flood':'lokalnego'}…`;this.updateNotice();try{await this.service('execute_command',{command:`send_advert ${flood?'true':'false'}`,record_to_console:false},entry);if(epoch===this.epoch)this.notice=`Companion: radio przyjęło advert ${flood?'flood':'lokalny (zero-hop)'}.`;}catch(error){if(epoch===this.epoch)this.notice=`Błąd advertu: ${error.message}`;}finally{this.busy=false;if(epoch===this.epoch)this.updateNotice();}}
 async start(){
  this.stop();const epoch=this.epoch,hass=this._hass;this.started=true;this.connection=hass.connection;this.notice='Ładowanie integracji…';this.render();
  try{
   const [rows,devices]=await Promise.all([hass.callWS({type:'config/entity_registry/list'}),hass.callWS({type:'config/device_registry/list'})]);
   if(epoch!==this.epoch)return;this.rows=rows.filter(r=>r.platform==='meshcore');this.devices=devices;
   const list=this.entries();if(!this.entry&&list.length===1)this.entry=list[0].id;
   if(this.entry&&!list.some(x=>x.id===this.entry))throw Error('Nie znaleziono skonfigurowanego entry_id MeshCore.');
   for(const type of ['meshcore_message','meshcore_delivery_update','meshcore_message_sent','meshcore_message_send_failed','entity_registry_updated','device_registry_updated']){
    const unsub=await hass.connection.subscribeEvents(event=>{if(epoch===this.epoch)this.onEvent(event);},type);
    if(epoch!==this.epoch){unsub();return;}this.unsubs.push(unsub);
   }
   if(epoch!==this.epoch)return;this.eventsReady=true;this.notice='';this.render();this.subscribeRadioText(hass,epoch);await this.refreshData();
  }catch(error){if(epoch!==this.epoch)return;this.eventsReady=false;for(const unsub of this.unsubs.splice(0))unsub();this.notice=`Nie udało się połączyć: ${error.message||error}. Użyj Ponów połączenie.`;this.render();}
 }
 scheduleRegistry(event){const d=event.data||{};if(event.event_type==='entity_registry_updated'&&d.entity_id&&!d.entity_id.includes('meshcore')&&!this.rows.some(r=>r.entity_id===d.entity_id))return;if(event.event_type==='device_registry_updated'&&d.device_id&&d.action!=='create'&&!this.rows.some(r=>r.device_id===d.device_id))return;clearTimeout(this.registryTimer);this.registryTimer=setTimeout(()=>{if(this.isConnected)this.refreshRegistry();},200);}
 async refreshRegistry(){if(this.registryPromise)return this.registryPromise;const epoch=this.epoch;this.registryPromise=(async()=>{try{const [rows,devices]=await Promise.all([this._hass.callWS({type:'config/entity_registry/list'}),this._hass.callWS({type:'config/device_registry/list'})]);if(epoch!==this.epoch)return;this.rows=rows.filter(r=>r.platform==='meshcore');this.devices=devices;this.update();}catch(e){if(epoch===this.epoch){this.notice=`Rejestr urządzeń: ${e.message}`;this.updateNotice();}}})();try{await this.registryPromise;}finally{this.registryPromise=null;}}
 async refreshData(){this.restoreArchive();
  if(!this.entry||this.dataLoading)return;const request=++this.dataRequest,epoch=this.epoch,entry=this.entry;this.dataLoading=true;this.updateNotice();
  try{
   const [c,ch,info]=await Promise.all([this.service('get_contacts',{},entry),this.service('get_channels',{},entry),this._hass?.user?.is_admin?this.service('execute_command',{command:'send_appstart',record_to_console:false},entry).catch(()=>null):Promise.resolve(null)]);
   if(epoch!==this.epoch||entry!==this.entry)return;
   this.companionNames??=new Map();if(typeof info?.name==='string')this.companionNames.set(entry,info.name);else this.companionNames.delete(entry);this.contacts=contacts(c.contacts);this.channels=channels(ch.channels,this.config.channels);this.restoreLastChannel();this.refreshChannelActivity();
   const visibleRepeaters=this.repeaters().filter(c=>!this.onlyFavorites||this.favoriteSet().values.has(c.id));if(!visibleRepeaters.some(x=>x.id===this.rpt))this.rpt=visibleRepeaters.find(x=>x.added)?.id||visibleRepeaters[0]?.id||'';
   this.updatedAt=new Date();this.notice='';this.update();this.updateBytes();this.loadHistory();this.loadChart();
  }catch(e){if(epoch===this.epoch&&entry===this.entry){this.notice=`Nie pobrano kontaktów / kanałów: ${e.message}`;this.updateNotice();}}
  finally{if(request===this.dataRequest){this.dataLoading=false;this.updateNotice();}}
 }
 async chooseEntry(entry){if(this.busy||this.sending||this.dataLoading)return;this.persistArchive();clearTimeout(this.scanTimer);this.scan=null;this.saveDraft();this.chartToken++;this.historyToken++;this.entry=entry;this.unreadCounts={};this.target='';this.targets={};this.rpt='';this.history=[];this.contacts=[];this.channels=[];this.chartData=null;this.notice='';this.pending=null;this.render();await this.refreshData();}

 async subscribeRadioText(hass,epoch){
  try{
   const unsubscribe=await hass.connection.subscribeEvents(event=>{
    const data=event.data;
    if(epoch!==this.epoch||!this.entry||data?.entry_id!==this.entry)return;
    if(['SELF_INFO','EventType.SELF_INFO'].includes(data.event_type)&&typeof data.payload?.name==='string'){this.companionNames??=new Map();this.companionNames.set(this.entry,data.payload.name);this.updateBytes();}
    const packet=radioTextPacket(data);
    this.receiveDiscovery(data);if(packet)this.rfTextPackets=[...this.rfTextPackets.slice(-95),packet];
   },'meshcore_raw_event');
   if(epoch===this.epoch)this.unsubs.push(unsubscribe);else unsubscribe();
  }catch{
   // Received messages still have their standard statistics if raw events are unavailable.
  }
 }
 queueDirectReception(message){
  const registryKey=this.rows.find(row=>row.entity_id===this.entity('node_status'))?.unique_id;
  const receiveKey=String(registryKey||'').match(/_node_status_([\da-f]{6})$/i)?.[1]
   ||String(message.entity_id||'').match(/^binary_sensor\.meshcore_([\da-f]{6})_/i)?.[1];
  if(!receiveKey)return;
  this.pendingDirectReceptions.push({message,receiveKey});
  if(this.directReceptionTimer)return;
  this.directReceptionTimer=setTimeout(()=>{
   this.directReceptionTimer=0;
   const pending=this.pendingDirectReceptions.splice(0).filter(item=>item.message.entry_id===this.entry);
   const matches=pending.map(({message,receiveKey})=>matchDirectReception(message,this.rfTextPackets,receiveKey));
   const used=new Set();
   pending.forEach(({message},i)=>{
    const packet=matches[i];
    if(packet&&matches.indexOf(packet)===matches.lastIndexOf(packet)){
     this.messages=upsert(this.messages,{...message,radioReception:packet});this.queueArchive();
     used.add(packet);
    }
   });
   if(used.size){
    const cutoff=Date.now()/1000-3;
    this.rfTextPackets=this.rfTextPackets.filter(packet=>!used.has(packet)&&packet.at>=cutoff);
    this.scheduleMessages();
   }
  },200);
 }
 onEvent(event){
  if(['entity_registry_updated','device_registry_updated'].includes(event.event_type)){this.scheduleRegistry(event);return;}
  const d=event.data||{};if(d.message_type==='direct'&&!d.outgoing&&d.pubkey_prefix){const key=`${d.entry_id}/${d.pubkey_prefix.slice(0,12).toLowerCase()}`,scan=this.neighborScans?.get(key);if(scan){if(/OK.*Discover sent/i.test(d.message||'')){scan.confirmed=true;scan.until=Date.now()+60000;}else if(/err|unknown command|not supported/i.test(d.message||'')){scan.error=String(d.message).slice(0,250);scan.until=0;if(d.entry_id===this.entry)this.notice='Błąd odkrywania sąsiadów RPT: '+scan.error;}this.updateNeighborDiscovery();}}if(!this.entry||d.entry_id!==this.entry)return;
  const type=event.event_type,previous=this.transmissions.get(this.entry);
  const retry=this.retryTask;if(retry?.entry===d.entry_id&&d.message_type==='channel'&&String(d.channel_idx)===retry.target){if(type==='meshcore_message_send_failed')retry.failed=true;if(type==='meshcore_message_sent'&&d.message===retry.message)retry.accepted=true;}
  const latest=recordTransmission(previous,type,d);
  if(latest!==previous){this.transmissions.set(this.entry,latest);this.updateTransmission();}
  if(type==='meshcore_message'&&!d.outgoing){this.pulseMesh('rx');if(d.message_type==='channel'){if(this.config.view==='channels'&&String(d.channel_idx)===this.target)this.markChannelRead();this.scheduleChannelActivity();}}
  if(type==='meshcore_message_sent'&&d.send_id){const sent={...d,outgoing:true,...(d.message_type==='channel'?{collecting:true}:{}),pubkey_prefix:d.pubkey_prefix||d.contact_public_key,timestamp:typeof d.timestamp==='number'?new Date(d.timestamp*1000).toISOString():d.timestamp||new Date().toISOString()};this.messages=upsert(this.messages,sent);this.watchCollection(sent);this.queueArchive();this.scheduleMessages();}
  if(type==='meshcore_message_sent'&&(!previous||previous.send_id!==d.send_id))this.pulseMesh('tx');
  if(['meshcore_message','meshcore_delivery_update'].includes(type)){
   const data={...d,cached:false,observation_expired:false};if(event.event_type==='meshcore_delivery_update'&&d.progressive===false)data.collecting=false;
   this.messages=upsert(this.messages,data);this.watchCollection(data);if(type==='meshcore_message')this.persistArchive();else this.queueArchive();this.scheduleMessages();
   if(type==='meshcore_message'&&d.message_type==='direct'&&!d.outgoing)this.queueDirectReception(data);
   if(d.message_type==='direct'&&!d.outgoing&&d.pubkey_prefix){const key=this.remoteKey(d.pubkey_prefix.slice(0,12));this.replies.set(key,[...(this.replies.get(key)||[]),d].slice(-20));}
  }
  if(event.event_type==='meshcore_message_sent'){
   const p=this.pending;
   if(p&&p.entry===this.entry&&matches(d,p.mode,p.target)&&d.message===p.message&&(!p.sendId||p.sendId===d.send_id)){
    p.accepted=true;p.sendId=d.send_id;this.clearAcceptedDraft(p);this.notice=d.progressive?'Radio przyjęło wiadomość. Oczekiwanie na ACK…':d.message_type==='direct'?(d.ack_received?'Dostarczono · ACK':'Brak potwierdzenia ACK'):'Radio przyjęło wiadomość kanałową.';
   }
  }
  if(event.event_type==='meshcore_message_send_failed'){
   this.notice=`Błąd nadania companiona: ${d.reason}${d.detail?' · '+d.detail:''}`;
   if(this.pending&&d.message_type===this.pending.mode&&(d.message_type==='direct'||String(d.channel_idx)===this.pending.target))this.pending.failed=true;
  }
  this.updateNotice();
 }
 watchCollection(data){if(!data.send_id)return;this.collectionTimers??=new Map();const key=`${data.entry_id}/${data.send_id}`;clearTimeout(this.collectionTimers.get(key));this.collectionTimers.delete(key);const message=this.messages.find(m=>m.entry_id===data.entry_id&&m.send_id===data.send_id);if(!message?.outgoing||message.message_type!=='channel'||!(message.collecting||message.progressive))return;this.collectionTimers.set(key,setTimeout(()=>{this.collectionTimers.delete(key);if(!this.messages.some(m=>m.entry_id===data.entry_id&&m.send_id===data.send_id))return;const patch={entry_id:data.entry_id,send_id:data.send_id,collecting:false,progressive:false,observation_expired:true};this.messages=upsert(this.messages,patch);const last=this.transmissions.get(data.entry_id);if(last?.send_id===data.send_id)this.transmissions.set(data.entry_id,{...last,...patch});this.updateTransmission();this.scheduleMessages();this.queueArchive();},30000));}
 updateTransmission(){
  const target=this.$('#delivery');if(!target)return;
  const result=lastTransmission(this.state('last_message_delivery'),this.transmissions.get(this.entry));
  if(!result){this.html(target,'<p class="muted delivery-empty">Brak ostatniego nadania</p>');return;}
  const index=result.channelIndex??String(result.receiver||'').match(/^channel_(\d+)$/)?.[1];
  const contact=String(result.contact||'').slice(0,12).toLowerCase();
  const destination=result.channel
   ?this.channels.find(c=>c.id===String(index))?.name||(index!=null?`Kanał ${index}`:result.receiver||'Kanał')
   :this.contacts.find(c=>c.id===contact)?.name||result.receiver||contact||'Wiadomość prywatna';
  const date=result.timestamp==null?'':time(result.timestamp);
  this.html(target,`<strong class="transmission-status ${result.tone}">${esc(result.label)}</strong><div class="delivery-meta"><span>${esc(destination)}</span>${date&&date!=='—'?`<span>${esc(date)}</span>`:''}</div>${result.message?`<p class="message-text">${esc(result.message)}</p>`:''}${result.detail?`<small class="muted">${esc(result.detail)}</small>`:''}`);
 }
 pulseMesh(direction){this.meshPulse={direction,at:performance.now(),route:(this.meshRoute=(this.meshRoute||0)+1)};}
 startMeshAnimation(){
  cancelAnimationFrame(this.meshFrame);this.meshFrame=0;
  if(!this.isConnected||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches){this.drawMesh();return;}
  let last=0;const tick=now=>{this.meshFrame=0;if(!this.isConnected||document.hidden)return;
   if(now-last>80){last=now;const p=this.meshPulse,progress=p?(now-p.at)/1050:2;this.meshTime=now;this.drawMesh(progress<1?{...p,progress}:null);}
   this.meshFrame=requestAnimationFrame(tick);
  };this.meshFrame=requestAnimationFrame(tick);
 }
 drawMesh(pulse){
  const canvas=this.$('.mesh-background');if(!canvas)return;
  const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
  const scale=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(width*scale)||canvas.height!==Math.round(height*scale)){
   canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
  }
  const ctx=canvas.getContext('2d');if(!ctx)return;
  ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,width,height);
  const light=this.hasAttribute('light'),ink=light?'25,99,150':'115,189,239';
  const now=this.meshTime||0,cols=Math.max(6,Math.ceil(width/48));
  if(this.hexGeometry?.width!==width||this.hexGeometry?.height!==height)this.hexGeometry={width,height,...hexMesh(width,height,32)};
  const {nodes,links,cells}=this.hexGeometry;
  for(const [index,cell] of cells.entries()){if(index%5!==0)continue;ctx.beginPath();cell.forEach((v,i)=>i?ctx.lineTo(...nodes[v]):ctx.moveTo(...nodes[v]));ctx.closePath();ctx.fillStyle=`rgba(${ink},${light?.035:.045})`;ctx.fill();}
  ctx.beginPath();for(const [a,b] of links){ctx.moveTo(...nodes[a]);ctx.lineTo(...nodes[b]);}ctx.strokeStyle=`rgba(${ink},${light ? .16 : .20})`;ctx.lineWidth=.8;ctx.stroke();
  for(const [i,[x,y]] of nodes.entries()){ctx.beginPath();ctx.arc(x,y,i%7===0?2.3:1.6,0,Math.PI*2);ctx.fillStyle=`rgba(${ink},${i%7===0 ? .65 : .35})`;ctx.fill();}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const adjacency=Array.from({length:nodes.length},()=>[]);for(const [a,b] of links){adjacency[a].push(b);adjacency[b].push(a);}
  const count=Math.max(6,Math.floor(cols*.6));
  for(let i=0;i<count;i++){
   const phase=now/1400+i*.73,step=Math.floor(phase),t=phase-step,seed=i*17+Math.floor(step/4)*11;
   let from=(seed%nodes.length+nodes.length)%nodes.length,previous=-1;
   for(let n=0;n<step%4;n++){const choices=adjacency[from].filter(x=>x!==previous);const next=choices[(i+n)%choices.length];previous=from;from=next;}
   const choices=adjacency[from].filter(x=>x!==previous),to=choices[(i+step%4)%choices.length],a=nodes[from],b=nodes[to];
   const color=i%3===0?(light?'44,114,58':'177,228,162'):ink,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
   ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(x,y);ctx.strokeStyle=`rgba(${color},.4)`;ctx.lineWidth=1.5;ctx.stroke();const glow=ctx.createRadialGradient(x,y,0,x,y,8);glow.addColorStop(0,`rgba(${color},.55)`);glow.addColorStop(1,`rgba(${color},0)`);ctx.fillStyle=glow;ctx.fillRect(x-8,y-8,16,16);ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fillStyle=`rgba(${color},.95)`;ctx.fill();
  }
  if(pulse){const center=nodes.reduce((best,p,i)=>Math.hypot(p[0]-width*.5,p[1]-height*.5)<Math.hypot(nodes[best][0]-width*.5,nodes[best][1]-height*.5)?i:best,0),a=nodes[center],color=pulse.direction==='tx'?'177,228,162':ink;for(const to of adjacency[center]){const b=nodes[to],t=pulse.direction==='tx'?pulse.progress:1-pulse.progress;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);ctx.strokeStyle=`rgba(${color},${1-pulse.progress})`;ctx.lineWidth=2.5;ctx.stroke();}}

 }
 channelScopeKey(targetId=this.target){
  const target=this.channels.find(channel=>channel.id===targetId);
  if(!this.entry||!target)return '';
  return 'meshcore:channel-scope:v1:'+JSON.stringify([this._hass?.user?.id||'local',this.entry,target.id,target.name]);
 }
 readChannelScope(key){
  if(!key)return '';
  if(this.channelScopes.has(key))return this.channelScopes.get(key);
  try{return model.channelScope(localStorage.getItem(key)||'');}catch{return '';}
 }
 writeChannelScope(key,scope){
  if(!key)return;
  this.channelScopes.set(key,scope);
  try{if(scope)localStorage.setItem(key,scope);else localStorage.removeItem(key);}catch{}
 }
 scopeShortcutKey(){return 'meshcore:channel-scope-shortcuts:v1:'+JSON.stringify([this._hass?.user?.id||'local',this.entry]);}
 scopeShortcuts(){
  const key=this.scopeShortcutKey();
  if(!this.channelScopeShortcuts.has(key)){
   let values=['pl','pl-mz','waw'];
   try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved))values=saved.map(code=>model.channelScope(code)).filter(Boolean).slice(0,6);
   }catch{}
   this.channelScopeShortcuts.set(key,values);
  }
  return this.channelScopeShortcuts.get(key);
 }
 applyChannelScope(scope){
  const input=this.$('#channel-scope'),mode=this.$('#channel-scope-mode');
  input.value=scope;
  input.setCustomValidity('');
  const preset=[...mode.options].some(option=>option.value==='preset:'+scope);
  mode.value=preset?'preset:'+scope:scope?'custom':'default';
 }
 saveChannelRegionSettings(){
  const status=this.$('#channel-region-status');
  if(!this.entry||this.managementEntry!==this.entry){this.text(status,'Wybierz companiona.');return;}
  const key=this.channelScopeKey(this.$('#channel-slot').value);
  try{
   const scope=key?model.channelScope(this.$('#channel-region-setting').value):'';
   const codes=[...new Set(this.$('#channel-region-shortcuts').value.split(',').map(code=>model.channelScope(code)).filter(Boolean))];
   if(codes.length>6)throw Error('Wpisz najwyżej 6 skrótów.');
   this.writeChannelScope(key,scope);
   const shortcutKey=this.scopeShortcutKey();
   this.channelScopeShortcuts.set(shortcutKey,codes);
   try{localStorage.setItem(shortcutKey,JSON.stringify(codes));}catch{}
   if(key&&key===this.channelScopeKey())this.applyChannelScope(scope);
   this.updateChannelScope();
   this.text(status,key?'Zapisano region kanału i skróty.':'Zapisano skróty.');
  }catch(error){this.text(status,error.message);}
 }
 updateChannelScope(){
  const input=this.$('#channel-scope');if(!input)return;
  const mode=this.$('#channel-scope-mode'),key=this.channelScopeKey();
  if(input.scopeKey!==key){
   input.scopeKey=key;
   this.applyChannelScope(this.readChannelScope(key));
  }
  const custom=mode.value==='custom';
  this.$('#scope-prompt').hidden=!!key;
  this.$('.scope-controls').hidden=!key;
  mode.disabled=!key||this.sending||this.panelReloading;
  input.hidden=!custom;
  input.required=custom;
  input.disabled=mode.disabled||!custom;
  this.$('#scope-note').hidden=!key||mode.value==='default';
  const shortcuts=this.$('#scope-shortcuts');
  this.html(shortcuts,this.scopeShortcuts().map(code=>`<button type="button" class="scope-shortcut" data-scope="${esc(code)}">${esc(code)}</button>`).join(''));
  let current='';try{current=this.selectedChannelScope();}catch{}
  for(const button of shortcuts.children){
   button.disabled=mode.disabled;
   button.setAttribute('aria-pressed',String(button.dataset.scope===current));
  }
 }
 selectedChannelScope(){
  const mode=this.$('#channel-scope-mode')?.value;
  if(mode?.startsWith('preset:'))return model.channelScope(mode.slice(7));
  if(mode!=='custom')return '';
  const scope=model.channelScope(this.$('#channel-scope').value);
  if(!scope)throw Error('Wpisz nazwę regionu.');
  return scope;
 }
 saveChannelScope(){
  const input=this.$('#channel-scope');if(!input?.scopeKey)return;
  try{
   const scope=this.selectedChannelScope();
   input.setCustomValidity('');
   if(this.$('#channel-scope-mode').value!=='custom')input.value=scope;
   this.writeChannelScope(input.scopeKey,scope);
  }catch(error){input.setCustomValidity(error.message);}
 }
 renderDraftQuote(){
  const preview=this.$('#draft-quote');if(!preview)return;
  const quote=this.draftQuotes.get(this.draftKey());
  preview.hidden=!quote;
  this.text('#draft-quote-author',quote?.author||'');
  this.text('#draft-quote-text',quote?.excerpt||'');
 }
 selectMessageQuote(message){
  const input=this.$('#draft');
  if(!input||!this.target||this.sending||this.panelReloading)return;
  const quote=model.messageQuote(message);
  if(!quote)return;
  this.draftQuotes.set(this.draftKey(),quote);
  this.updateBytes();input.focus();
 }
 clearAcceptedDraft(pending){
  const input=pending.key===this.draftKey()?this.$('#draft'):null;
  const draft=input?.value??this.drafts.get(pending.key)??'';
  if(draft.trim()!==pending.draft||this.draftQuotes.get(pending.key)!==pending.quote)return;
  this.drafts.delete(pending.key);this.draftQuotes.delete(pending.key);
  if(input){input.value='';this.updateBytes();}
 }
 async send(){
  if(this.sending||this.panelReloading||!this.eventsReady)return;const input=this.$('#draft');
  try{
   const key=this.draftKey(),draft=input.value.trim(),quote=this.draftQuotes.get(key);
   const call=sendData(this.entry,this.mode(),this.target,model.withMessageQuote(draft,quote),this.options(),this.selectedChannelScope());
   const pending={entry:this.entry,mode:this.mode(),target:this.target,message:call.data.message,key,draft,quote};this.pending=pending;this.sending=true;this.notice='Przekazywanie do radia…';this.updateNotice();
   await this._hass.callService('meshcore',call.service,call.data);
   if(pending.accepted&&!pending.failed)this.clearAcceptedDraft(pending);
   else if(!pending.failed)this.notice='Brak potwierdzenia przyjęcia przez radio. Sprawdź wynik przed ponownym nadaniem.';
  }catch(e){this.notice=`Nie wysłano: ${e.message||e}`;}finally{this.sending=false;this.updateNotice();this.updateBytes();}
 }
 messageEntity(){if(!this.target)return;return this.rows.find(r=>{
  if(r.config_entry_id!==this.entry||!r.entity_id.startsWith('binary_sensor.'))return false;
  const a=this._hass.states[r.entity_id]?.attributes||{};
  return this.mode()==='channel'?a.channel_index!==undefined&&String(a.channel_index)===this.target:a.public_key&&String(a.public_key).slice(0,12).toLowerCase()===this.target;
 })?.entity_id;}
 async loadHistory(){
  if(!['channels','direct'].includes(this.config.view))return;
  const token=++this.historyToken,epoch=this.epoch,key=this.draftKey(),entry=this.entry,mode=this.mode(),target=this.target;
  this.markChannelRead();this.scheduleChannelActivity();this.history=[];this.historyNotice=target?'Pobieranie archiwum…':'';this.renderMessages();if(!entry||!target)return;
  let cutoff=0;try{if(mode==='channel')cutoff=Number(localStorage.getItem(this.archiveKey()+'/slot/'+target)||0);}catch{}
  const start=new Date(Math.max(Date.now()-7*86400000,cutoff)),end=new Date(),entity=this.messageEntity();
  let backendError='',legacyError='';
  const [stored,legacy]=await Promise.all([
   this._hass.callWS({type:'meshcore_dashboard/history',entry_id:entry,mode,target,limit:300,since:+start/1000}).catch(e=>{backendError=String(e.message||e);return {messages:[]};}),
   entity?this._hass.callApi('GET','logbook/'+encodeURIComponent(start.toISOString())+'?end_time='+encodeURIComponent(end.toISOString())+'&entity='+encodeURIComponent(entity)).catch(e=>{legacyError=String(e.message||e);return [];}):Promise.resolve([])
  ]);
  if(token!==this.historyToken||epoch!==this.epoch||key!==this.draftKey())return;
  const records=[...(Array.isArray(stored.messages)?stored.messages:[]).filter(d=>d.entry_id===entry&&matches(d,mode,target)).map(d=>({...d,history:true,structured:true})),...(Array.isArray(legacy)?legacy:[]).map(r=>model.archiveRecord(r,entry,mode,target)).filter(Boolean)];
  const unique=new Map();for(const d of records){const at=new Date(d.timestamp).toISOString();if(Date.parse(at)>=+start)unique.set([at,d.message,!!d.outgoing].join('/'),{...d,timestamp:at});}
  this.history=[...unique.values()].sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp)).slice(-300);
  if(!this.history.length&&!backendError&&Array.isArray(legacy))this.history=legacy.filter(r=>r.entity_id===entity&&r.message&&r.when&&!r.message.startsWith('MESHCORE_ARCHIVE_V1 ')).slice(-100).map(r=>({history:true,message:r.message,timestamp:r.when,entity_id:r.entity_id}));
  this.historyNotice=backendError?'Archiwum integracji niedostępne: '+backendError:stored.enabled===false?'Zapis nowych wiadomości w HA jest wyłączony w opcjach integracji.':'Archiwum HA + zapis lokalny · ostatnie 7 dni';if(legacyError&&!backendError)this.historyNotice+=' · starszy Logbook niedostępny';this.renderMessages();
 }
 async loadChart(){
  clearTimeout(this.chartTimer);
  if(!['overview','rpt'].includes(this.config.view)||!this.entry)return;
  if(this.config.view==='rpt'&&!this.rpt){this.chartToken++;this.chartData=null;this.chartNotice='Wybierz repeater z listy.';this.renderChart();return;}
  const prefix=this.config.view==='rpt'?this.rpt:'',token=++this.chartToken,epoch=this.epoch;
  const ids=['nb_sent','nb_recv'].map(k=>this.entity(k,prefix));this.chartData=null;this.chartNotice='Ładowanie historii…';this.renderChart();
  if(ids.some(x=>!x)){this.chartNotice='Brak liczników historii. Włącz diagnostykę companiona lub śledzenie RPT w integracji.';this.renderChart();return;}
  try{
   const end=new Date(),start=new Date(+end-86400000);
   const result=await this._hass.callApi('GET',`history/period/${encodeURIComponent(start.toISOString())}?filter_entity_id=${encodeURIComponent(ids.join(','))}&end_time=${encodeURIComponent(end.toISOString())}&minimal_response&no_attributes`);
   if(token!==this.chartToken||epoch!==this.epoch)return;
   this.chartData=ids.map(id=>rates(result.find(rows=>rows[0]?.entity_id===id)||[]));this.chartEnd=+end;this.chartNotice='Średnia pak./min między odczytami. Przerwa = brak danych lub restart licznika. Bez dopisywania zer.';
  }catch(e){if(token===this.chartToken&&epoch===this.epoch)this.chartNotice=`Historia niedostępna: ${e.message}`;}
  if(token===this.chartToken&&epoch===this.epoch){this.renderChart();this.chartTimer=setTimeout(()=>{if(this.isConnected)this.loadChart();},60000);}
 }
 render(){
  if(!this.config)return;clearInterval(this.peerTimer);
  this.visualObserver?.disconnect();this.networkMap?.destroy();this.networkMap=null;this.mapRequest=(this.mapRequest||0)+1;
  cancelAnimationFrame(this.meshFrame);this.meshFrame=0;
  this.shadowRoot.innerHTML=shell(this);
  const banner=this.$('.mesh-background'),chart=this.$('#chart');
  this.visualObserver=new ResizeObserver(records=>{
   for(const {target} of records){
    if(target===banner)this.drawMesh();
    if(target===chart)this.renderChart();
   }
  });
  this.visualObserver.observe(banner);this.startMeshAnimation();
  if(chart)this.visualObserver.observe(chart);
  this.$('#companion').onchange=e=>{if(e.target.value==='__manage__'){e.target.value=this.entry;this.openCompanions();}else this.chooseEntry(e.target.value);};this.bindCompanions();this.bindAppearance();this.$('#retry').onclick=()=>this.start();this.$('#refresh').onclick=()=>this.refreshData();
  this.$('#reload-panel').onclick=()=>{if(this.busy||this.sending||this.panelReloading)return;this.onRefresh?.();};
  this.all('[data-view]').forEach(button=>button.onclick=()=>this.switchView(button.dataset.view));
  if(this.$('#target-picker'))this.$('#target-picker').onchange=e=>this.chooseTarget(e.target.value);
  this.all('[data-rpt-pane]').forEach(button=>button.onclick=()=>{this.rptPane=button.dataset.rptPane;this.$('.rpt-layout').dataset.pane=this.rptPane;this.all('[data-rpt-pane]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));});
  if(this.$('#ha-menu'))this.$('#ha-menu').onclick=()=>this.dispatchEvent(new CustomEvent('hass-toggle-menu',{bubbles:true,composed:true}));
  if(this.$('#search'))this.$('#search').oninput=()=>this.renderTargets();if(this.$('#contact-list-type'))this.$('#contact-list-type').value=this.contactListType||'1';
  this.all('[data-companion]').forEach(button=>button.onclick=()=>this.sendCompanionAdvert(button.dataset.companion==='flood'));this.bindMetricChoices();this.bindNetworkMap();this.resumeDiscoveryTimer();this.bindNotifications();this.bindCompanionOptions();this.bindChatTools();this.bindDismiss();
  this.all('[data-chart-hours]').forEach(button=>button.onclick=()=>{this.chartHours=Number(button.dataset.chartHours);this.renderChart();});
  const scope=this.$('#channel-scope'),scopeMode=this.$('#channel-scope-mode');
  if(scope){
   scope.oninput=()=>{this.saveChannelScope();this.updateChannelScope();};
   this.$('#scope-shortcuts').onclick=event=>{
    const button=event.target.closest('button[data-scope]');
    if(!button||button.disabled)return;
    this.applyChannelScope(button.dataset.scope);
    this.saveChannelScope();
    this.updateChannelScope();
   };
   scopeMode.onchange=()=>{
    this.updateChannelScope();
    this.saveChannelScope();
    if(!scope.hidden)scope.focus();
   };
  }
  if(this.$('#cancel-draft-quote'))this.$('#cancel-draft-quote').onclick=()=>{this.draftQuotes.delete(this.draftKey());this.updateBytes();this.$('#draft').focus();};
  if(this.$('#draft')){const input=this.$('#draft');input.value=this.drafts.get(this.draftKey())||'';input.oninput=()=>{this.saveDraft();this.updateBytes();};input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();this.$('#compose').requestSubmit();}};this.$('#compose').onsubmit=e=>{e.preventDefault();this.send();};this.$('#history-refresh').onclick=async()=>{await this.refreshRegistry();this.loadHistory();};this.updateBytes();}
  if(this.config.view==='rpt')this.bindRPT();if(this.$('#chart-refresh'))this.$('#chart-refresh').onclick=()=>this.loadChart();this.update();this.renderMessages();this.renderChart();
 }
 stationArtwork(x=0,y=0,size=72){return `<svg class="station-artwork" x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 96 96" aria-label="Stacja przekaźnikowa MeshCore"><path d="M48 4 L86 26 V70 L48 92 L10 70 V26Z" fill="#182e3d" stroke="#69bcf4" stroke-opacity=".6"/><path d="M22 72 L48 60 L74 72 L48 84Z" fill="#284655"/><path d="M35 72 L48 29 L61 72 M40 56 H56 M37 66 L55 49 M41 46 L58 63" fill="none" stroke="#b3d4df" stroke-width="3" stroke-linejoin="round"/><circle cx="48" cy="25" r="5" fill="#b9e8a4"/><path d="M34 16 Q23 25 34 35 M62 16 Q73 25 62 35 M26 9 Q8 25 26 43 M70 9 Q88 25 70 43" fill="none" stroke="#65bfff" stroke-width="3" stroke-linecap="round"/><path d="M41 78 H55" stroke="#b9e8a4" stroke-width="3" stroke-linecap="round"/></svg>`;}
 renderMetricOrder(){for(const zone of ['top','bottom']){const list=this.metricDraft?.[zone]||[];this.html('#metric-order-'+zone,list.map((key,i)=>`<div class="metric-order-row"><span>${i+1}. ${esc(METRICS.find(d=>d[0]===key)?.[1]||key)}</span><button type="button" data-order-zone="${zone}" data-order-key="${key}" data-order-move="-1" aria-label="Przesuń ${esc(key)} w górę (${zone})" ${i===0?'disabled':''}>↑</button><button type="button" data-order-zone="${zone}" data-order-key="${key}" data-order-move="1" aria-label="Przesuń ${esc(key)} w dół (${zone})" ${i===list.length-1?'disabled':''}>↓</button></div>`).join('')||'<p class="caption">Brak wybranych parametrów.</p>');}}
 bindTraceSuggestions(){
  this.traceSuggestOpen=null;
  for(const kind of ['path','search']){const input=this.$(kind==='path'?'#trace-path':'#trace-rpt-search'),box=this.$(kind==='path'?'#trace-path-suggestions':'#trace-search-suggestions');
   box.onpointerdown=e=>e.preventDefault();box.onclick=e=>{const b=e.target.closest('[data-suggest-id]');if(b)this.selectTraceSuggestion(kind,b.dataset.suggestId);};
   input.onkeydown=e=>{if(this.traceSuggestOpen!==kind)return;const buttons=[...box.querySelectorAll('button')];if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.closeTraceSuggestions();}else if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();this.traceSuggestIndex=Math.max(0,Math.min(buttons.length-1,(this.traceSuggestIndex??-1)+(e.key==='ArrowDown'?1:-1)));buttons.forEach((b,i)=>b.setAttribute('aria-selected',String(i===this.traceSuggestIndex)));const selected=buttons[this.traceSuggestIndex];if(selected){input.setAttribute('aria-activedescendant',selected.id);selected.scrollIntoView({block:'nearest'});}}else if(e.key==='Enter'){e.preventDefault();if(buttons.length)this.selectTraceSuggestion(kind,buttons[Math.max(0,this.traceSuggestIndex??0)].dataset.suggestId);}};
   input.onfocus=()=>{if(this.skipSuggestFocus)return;if(input.value.trim())this.showTraceSuggestions(kind);};input.onblur=()=>setTimeout(()=>{if(this.traceSuggestOpen===kind&&this.shadowRoot.activeElement!==input)this.closeTraceSuggestions();},0);
  }
  this.$('#trace-form').addEventListener('pointerdown',e=>{if(!e.target.closest('.trace-autocomplete'))this.closeTraceSuggestions();});
 }
 closeTraceSuggestions(){this.traceSuggestOpen=null;for(const [input,box] of [['#trace-path','#trace-path-suggestions'],['#trace-rpt-search','#trace-search-suggestions']]){this.$(box)?.setAttribute('hidden','');this.$(input)?.setAttribute('aria-expanded','false');this.$(input)?.removeAttribute('aria-activedescendant');}}
 showTraceSuggestions(kind){
  if(this.busy)return;const input=this.$(kind==='path'?'#trace-path':'#trace-rpt-search'),query=kind==='path'?traceToken(input.value,input.selectionStart??input.value.length).query:input.value;
  this.closeTraceSuggestions();if(!query.trim())return;const list=suggestRepeaters(this.repeaters(),query),box=this.$(kind==='path'?'#trace-path-suggestions':'#trace-search-suggestions');
  this.traceSuggestOpen=kind;this.traceSuggestIndex=-1;this.html(box,list.map((c,i)=>`<button id="trace-${kind}-suggestion-${i}" type="button" role="option" aria-selected="false" data-suggest-id="${esc(c.id)}"><b>${esc(c.name)}</b><small>${esc(c.id)} · ${c.added?'na radiu':'odkryty'} · dodaj hop</small></button>`).join('')||'<p class="caption">Brak pasujących RPT.</p>');box.hidden=false;input.setAttribute('aria-expanded','true');
 }
 selectTraceSuggestion(kind,id){
  try{const input=this.$('#trace-path'),width=Number(this.$('#trace-width').value),old=input.value,parts=old.trim().split(/[\s,;→>]+/).filter(Boolean);let next;
   if(kind==='path'){const t=traceToken(old,input.selectionStart??old.length);next=old.slice(0,t.start)+id.slice(0,width*2)+old.slice(t.end);}else next=[...parts,id.slice(0,width*2)].join(',');
   traceSequence(next,width,this.$('#trace-return').checked);input.value=next.trim();this.rememberTraceIds(id);this.$('#trace-mode').value='manual';this.closeTraceSuggestions();if(kind==='search')this.$('#trace-rpt-search').value='';this.traceEdited();this.skipSuggestFocus=true;input.focus();this.skipSuggestFocus=false;input.setSelectionRange(input.value.length,input.value.length);this.text('#trace-picker-status','Dodano RPT do sekwencji.');
  }catch(e){this.text('#trace-picker-status',e.message);}
 }
 rememberTraceIds(preferred){const width=Number(this.$('#trace-width').value),parts=this.$('#trace-path').value.trim().split(/[\s,;→>]+/).filter(Boolean);this.traceHopIds=parts.map((hash,i)=>{const prev=this.traceHopIds?.[i];if(prev?.startsWith(hash.toLowerCase()))return prev;if(preferred?.startsWith(hash.toLowerCase()))return preferred;const matches=this.repeaters().filter(c=>c.id.startsWith(hash.toLowerCase()));return matches.length===1?matches[0].id:null;});this.traceHashWidth=width;}
 traceEdited(){this.traces?.delete(this.remoteKey());this.renderTraceResult();this.updateTracePreview();}
 bindNetworkMap(){
  const dialog=this.$('#network-map-dialog');this.$('#network-map-close').onclick=()=>dialog.close();dialog.onclose=()=>{this.mapRequest=(this.mapRequest||0)+1;this.networkMap?.destroy();this.networkMap=null;};
 }
 networkMapData(){
  const target=this.selected(),{rows,snapshot}=this.neighborRows(),related=new Map(),missingNames=[];
  if(target)related.set(target.id,target);
  for(const row of rows){if(row.contact?.type===2)related.set(row.contact.id,row.contact);else if(!row.contact)missingNames.push(row.name);}
  const nodes=[...related.values()].map(c=>{const point=coordinates(c);if(!point){missingNames.push(c.name);return null;}return {id:c.id,name:c.name,...point};}).filter(Boolean),edges=[];
  const originPoint=coordinates(target),origin=originPoint?{...originPoint,id:target.id,name:target.name}:null;
  for(const row of rows){const neighbor=row.contact;if(!origin||neighbor?.type!==2||!coordinates(neighbor))continue;edges.push({from:neighbor.id,to:target.id,snr:row.snr,rssi:row.rssi,at:row.age==null?(snapshot?.at??null):Date.now()-row.age*1000});}
  return {nodes,edges,missing:missingNames.length,missingNames,origin,targetName:target?.name||'RPT',targetId:target?.id||''};
 }
 async openNetworkMap(){
  const dialog=this.$('#network-map-dialog');if(!dialog.open)dialog.showModal();const request=this.mapRequest=(this.mapRequest||0)+1,data=this.networkMapData();this.networkMap?.destroy();this.networkMap=null;this.text('#network-map-title','Sąsiedzi RPT · '+data.targetName);this.text('#network-map-origin',data.origin?'Punkt odniesienia: GPS RPT '+data.targetName:'Wybrany RPT '+data.targetName+' nie podał współrzędnych GPS. Pokazujemy tylko sąsiadów ze znaną pozycją; nie zastępujemy pozycji RPT lokalizacją companiona ani domu.');this.text('#network-map-missing-count',`${data.missing} stacji bez współrzędnych`);this.text('#network-map-missing-names',data.missingNames.join(', ')||'Wszystkie stacje mają współrzędne.');
  try{const {NetworkMap}=await import(assetURL('./network-map.js'));if(request!==this.mapRequest||!dialog.open||!this.isConnected)return;this.networkMap=new NetworkMap(this.$('#network-map-body'),data);}catch(e){if(request===this.mapRequest)this.text('#network-map-body','Nie udało się otworzyć mapy: '+e.message);}
 }

 setRPTFeedback(key,phase,text,action){this.rptFeedback??=new Map();this.rptFeedback.set(key,{phase,text,action,until:phase==='success'?Date.now()+6000:0});clearTimeout(this.feedbackTimer);this.feedbackTimer=setTimeout(()=>this.updateRPTFeedback(),6200);this.updateRPTFeedback();}
 updateRPTFeedback(){const node=this.$('#rpt-action-feedback');if(!node)return;const item=this.rptFeedback?.get(this.remoteKey()),visible=item&&(!item.until||item.until>Date.now());node.hidden=!visible;node.dataset.phase=item?.phase||'';this.html(node,visible?`<span class="feedback-symbol" aria-hidden="true">${item.phase==='pending'?'':item.phase==='success'?'✓':'!'}</span><span>${esc(item.text)}</span>`:'');this.all('[data-action]').forEach(b=>{const loading=!!this.busy&&item?.phase==='pending'&&b.dataset.action===item.action;b.toggleAttribute('data-loading',loading);b.setAttribute('aria-busy',String(loading));});}
 metricPreferenceKey(){return `meshcore:metric-choices:v1:${this._hass?.user?.id||'local'}/${this.entry}`;}
 metricSelection(zone){
  const key=this.metricPreferenceKey();this.metricPreferences??=new Map();if(!this.metricPreferences.has(key)){let value={};try{value=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}this.metricPreferences.set(key,value);}
  const fallback=zone==='top'?['nb_sent','nb_recv',this.config.view==='overview'?'last_rssi':'battery_percentage','last_snr','tx_queue_len','recv_errors']:METRICS.filter(([k])=>!['nb_sent','nb_recv','battery_percentage','battery_voltage','last_rssi','last_snr','tx_queue_len','recv_errors'].includes(k)).map(([k])=>k);
  return metricChoices(this.metricPreferences.get(key)[zone],fallback);
 }
 bindMetricChoices(){
  const dialog=this.$('#metrics-dialog');this.$('#metrics-close').onclick=()=>dialog.close();
  const fill=()=>{this.metricDraft={top:this.metricSelection('top'),bottom:this.metricSelection('bottom')};for(const zone of ['top','bottom']){const values=this.metricSelection(zone);this.all(`[data-zone="${zone}"]`).forEach(c=>c.checked=values.includes(c.value));}this.renderMetricOrder();};this.all('[data-zone]').forEach(box=>box.onchange=()=>{const zone=box.dataset.zone;this.metricDraft[zone]=box.checked?[...this.metricDraft[zone].filter(k=>k!==box.value),box.value]:this.metricDraft[zone].filter(k=>k!==box.value);this.renderMetricOrder();});this.$('#metrics-form').onclick=e=>{const b=e.target.closest('[data-order-key]');if(!b)return;const list=this.metricDraft[b.dataset.orderZone],i=list.indexOf(b.dataset.orderKey),next=i+Number(b.dataset.orderMove);if(i>=0&&next>=0&&next<list.length){[list[i],list[next]]=[list[next],list[i]];this.renderMetricOrder();}};
  const open=this.$('#edit-metrics');if(open){open.disabled=!this.entry;open.onclick=()=>{this.metricEditingKey=this.metricPreferenceKey();fill();this.text('#metrics-save-status','');dialog.showModal();};}
  this.$('#metrics-defaults').onclick=()=>{const key=this.metricPreferenceKey();this.metricPreferences?.delete(key);try{localStorage.removeItem(key);}catch{}fill();this.update();this.text('#metrics-save-status','Przywrócono widok domyślny.');};
  this.$('#metrics-form').onsubmit=e=>{e.preventDefault();if(this.metricEditingKey!==this.metricPreferenceKey())return;const value={};for(const zone of ['top','bottom'])value[zone]=[...this.metricDraft[zone]];this.metricPreferences.set(this.metricPreferenceKey(),value);try{localStorage.setItem(this.metricPreferenceKey(),JSON.stringify(value));this.text('#metrics-save-status','Zapisano widok.');}catch{this.text('#metrics-save-status','Widok zmieniony, ale przeglądarka nie pozwala zapisać ustawień.');}this.update();dialog.close();};
 }
 renderTracePicker(){
  const picker=this.$('#trace-rpt-picker');if(!picker)return;const query=this.$('#trace-rpt-search').value.toLowerCase(),selected=picker.value;
  const width=Number(this.$('#trace-width').value),list=this.repeaters().filter(c=>`${c.name} ${c.id}`.toLowerCase().includes(query));
  this.html(picker,'<option value="">Wybierz RPT…</option>'+list.map(c=>`<option value="${esc(c.id)}">${esc(c.name)} · ${esc(c.id.slice(0,width*2))} · ${c.added?'na radiu':'odkryty'}</option>`).join(''));if(list.some(c=>c.id===selected))picker.value=selected;
  const parts=this.$('#trace-path').value.trim().split(/[\s,;→>]+/).filter(Boolean);
  this.html('#trace-hop-list',parts.map((hash,i)=>{const matches=this.repeaters().filter(c=>c.id.startsWith(hash.toLowerCase()));const name=matches.length===1?matches[0].name:matches.length>1?`${hash} · ${matches.length} pasujące RPT`:hash;return `<div class="trace-hop-chip"><small>${i+1}</small><b>${esc(name)}</b><code>${esc(hash)}</code><button type="button" data-hop-index="${i}" data-move="-1" aria-label="Przesuń hop ${i+1} w lewo" ${i===0?'disabled':''}>←</button><button type="button" data-hop-index="${i}" data-move="1" aria-label="Przesuń hop ${i+1} w prawo" ${i===parts.length-1?'disabled':''}>→</button><button type="button" data-hop-index="${i}" data-move="0" aria-label="Usuń hop ${i+1}">×</button></div>`;}).join(''));
  this.all('#trace-hop-list button').forEach(b=>{const i=Number(b.dataset.hopIndex),move=Number(b.dataset.move);b.disabled=!!this.busy||(move<0&&i===0)||(move>0&&i===parts.length-1);});this.$('#trace-add-hop').disabled=!!this.busy;this.$('#trace-rpt-picker').disabled=!!this.busy;this.$('#trace-rpt-search').disabled=!!this.busy;
 }
 resumeDiscoveryTimer(){
  if(this.discoveryTicker||!this.isConnected)return;
  if(![...(this.neighborScans?.values()||[])].some(s=>discoveryRemaining(s))&&!discoveryRemaining(this.peopleScan))return;
  this.discoveryTicker=setInterval(()=>{this.updateNeighborDiscovery();this.updatePeopleDiscovery();if(this.peopleScan&&!this.peopleScan.finished&&!discoveryRemaining(this.peopleScan)){this.peopleScan.finished=true;if(this.peopleScan.entry===this.entry)this.refreshData();}if(![...(this.neighborScans?.values()||[])].some(s=>discoveryRemaining(s))&&!discoveryRemaining(this.peopleScan)){clearInterval(this.discoveryTicker);this.discoveryTicker=null;if(this.peopleScan&&!this.peopleScan.finished){this.peopleScan.finished=true;if(this.peopleScan.entry===this.entry)this.refreshData();}}},1000);
 }
 updateNeighborDiscovery(){
  const target=this.$('#neighbor-discovery-state');if(!target)return;const scan=this.neighborScans?.get(this.remoteKey()),remaining=discoveryRemaining(scan);
  target.hidden=!scan;this.text(target,scan?.error?'RPT odrzucił odkrywanie: '+scan.error:remaining?`${scan.confirmed?'RPT potwierdził odkrywanie':'Polecenie przekazano do radia'} · zbieranie odpowiedzi: ${remaining} s. Potem pobierz sąsiadów.`:scan?`Minęło 60 s. ${scan.confirmed?'RPT potwierdził polecenie.':'Nie otrzymano potwierdzenia wykonania z RPT.'} Kliknij „2. Pobierz sąsiadów”.`:'');
  const progress=this.$('#neighbor-discovery-progress');if(progress){progress.hidden=!remaining;progress.value=60-remaining;}
  const get=this.$('[data-action="neighbours"]'),start=this.$('[data-action="discover_neighbours"]'),allowed=this.selected()?.added&&this._hass?.user?.is_admin&&!this.busy&&!this.panelReloading;
  if(get)get.disabled=!allowed||remaining>0;if(start)start.disabled=!allowed||remaining>0;
 }
 async announcePeople(){
  if(this.busy||this.sending||this.panelReloading||!this.entry||!this._hass?.user?.is_admin||discoveryRemaining(this.peopleScan))return;
  const entry=this.entry;await this.sendCompanionAdvert(false);if(this.entry!==entry||/błąd/i.test(this.notice))return;
  this.peopleScan={entry,until:Date.now()+60000,initial:this.contacts.filter(c=>c.type===1).map(c=>c.id),finished:false};this.updatePeopleDiscovery();this.resumeDiscoveryTimer();
 }
 updatePeopleDiscovery(){
  const target=this.$('#people-discovery-state');if(!target)return;const scan=this.peopleScan?.entry===this.entry?this.peopleScan:null,remaining=discoveryRemaining(scan),people=this.contacts.filter(c=>c.type===1);
  const button=this.$('#announce-people');if(button)button.disabled=!!this.busy||!!this.sending||!this.entry||!this._hass?.user?.is_admin||remaining>0;
  this.text(target,scan?remaining?`Advert lokalny przyjęty przez companion. Nasłuch advertów osób: ${remaining} s. Osoby muszą same rozgłosić obecność.`:`Nasłuch zakończony. Nowe osoby na liście: ${people.filter(c=>!scan.initial.includes(c.id)).length}. Brak nowych advertów nie oznacza braku osób w okolicy.`:'Advert lokalny pozwala osobom w bezpośrednim zasięgu odkryć Twój companion.');
  this.html('#people-discovery-list',people.length?`<details><summary>Znane i odkryte osoby (${people.length})</summary>${people.map(c=>`<p><b>${esc(c.name)}</b> <code>${esc(c.id)}</code> · ${c.added?'na radiu':'odkryty'}</p>`).join('')}</details>`:'');
 }

 metric(key,prefix='',label){
  const d=METRICS.find(x=>x[0]===key)||[key,label||key,'blue','mdi:gauge'],entity=this.entity(key,prefix),state=this._hass?.states?.[entity];
  return `<button class="surface metric ${d[2]}" data-metric="${esc(key)}" data-entity="${esc(entity||'')}" ${entity?'':'disabled'}><span>${icon(d[3])}${esc(label||d[1])}${!prefix&&['nb_sent','nb_recv'].includes(key)?`<abbr>${key==='nb_sent'?'TX':'RX'}</abbr>`:''}</span><div class="metric-reading"><strong>${esc(format(state))}</strong>${['last_rssi','last_snr','noise_floor'].includes(key)?'<span class="radio-quality" hidden></span>':''}</div><small>${state?.last_updated?'Odczyt '+esc(time(state.last_updated)):'Brak pomiaru'}</small></button>`;
 }
 infoRows(rows){return `<dl>${rows.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;}
 moreInfo(entity){this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId:entity}}));}
 bindEntities(){if(this.entityListener)return;this.entityListener=true;this.shadowRoot.addEventListener('click',event=>{const button=event.target.closest?.('[data-entity]');if(button?.dataset.entity&&!button.disabled)this.moreInfo(button.dataset.entity);});}
 text(selector,value){const element=typeof selector==='string'?this.$(selector):selector;if(element&&element.textContent!==String(value))element.textContent=String(value);}
 html(selector,value){const element=typeof selector==='string'?this.$(selector):selector;if(element&&element.renderedHTML!==value){element.innerHTML=value;element.renderedHTML=value;}}
 syncMetrics(selector,definitions,prefix=''){
  const container=this.$(selector);if(!container)return;
  const defs=definitions.map(d=>Array.isArray(d)?d:[d]);
  const key=JSON.stringify(defs.map(([k,label])=>[k,label,this.entity(k,prefix)]));
  if(container.metricKey!==key){
   container.metricKey=key;container.innerHTML=defs.map(([k,label])=>this.metric(k,prefix,label)).join('');
  }
  [...container.children].forEach((button,i)=>{
   const [metric]=defs[i],entity=this.entity(metric,prefix),state=this._hass.states[entity];
   this.text(button.querySelector('strong'),format(state));
   this.text(button.querySelector('small'),state?.last_updated?'Odczyt '+time(state.last_updated):'Brak pomiaru');
   const badge=button.querySelector('.radio-quality');
   if(badge){
    const quality=radioQuality(metric,state);
    badge.hidden=!quality;
    badge.className=`radio-quality ${quality?.tone||''}`;
    badge.title=metric==='last_snr'?'Wyższy SNR = sygnał lepiej odróżnia się od szumu. Ujemny SNR też może działać w LoRa. Ocena orientacyjna, zależy od SF i warunków.':'Ocena orientacyjna, zależna od ustawień radia i warunków odbioru';
    this.text(badge,quality?.label||'');
   }
   button.disabled=!entity;
  });
 }
 update(){
  if(!this.$('main')||!this._hass)return;
  const state=this.state('node_status')?.state;this.connectionStates??=new Map();const previous=this.connectionStates.get(this.entry);this.connectionStates.set(this.entry,state);if(previous&&previous!==state&&['online','offline','unavailable'].includes(state)){this.notice=state==='online'?'Companion: połączenie przywrócone.':'Companion: utracono połączenie z radiem.';}this.text('#online',state==='online'?'● Połączony':state==='offline'||state==='unavailable'?'● Rozłączony':'● Stan nieznany');this.$('#online').className=state==='online'?'green':'muted';
  this.syncMetrics('#summary',this.metricSelection('top'));this.$('#summary')?.toggleAttribute('hidden',!this.metricSelection('top').length);
  this.syncMetrics('#full-metrics',this.metricSelection('bottom'));this.$('.metrics-details')?.toggleAttribute('hidden',!this.metricSelection('bottom').length);
  if(this.$('#companion-name'))this.$('#companion-name').textContent=this.entries().find(x=>x.id===this.entry)?.name||'Wybierz companiona';
  this.updateCompanionOptions();this.updatePeopleDiscovery();this.updateTransmission();
  if(this.$('#network'))this.html('#network',this.infoRows([['Kontakty na radiu',this.contacts.filter(x=>x.added).length],['Kanały',this.channels.length],['Repeatery na radiu',this.repeaters().filter(x=>x.added).length],['Kredyty zapytań',format(this.state('rate_limiter_tokens'))],['Zaktualizowano',this.updatedAt?time(this.updatedAt):'—']]));
  if(this.$('#companion-params'))this.html('#companion-params',this.infoRows(['frequency','tx_power','uptime','last_rssi','last_snr','tx_airtime','rx_airtime'].map(k=>[METRICS.find(x=>x[0]===k)[1],format(this.state(k))])));
  if(this.$('#targets'))this.renderTargets();
  if(this.config.view==='rpt')this.updateRPT();this.bindEntities();this.updateNotice();this.stateChanged();
 }
 updateNotice(){
  this.updateChannelScope();this.updateManagementButtons();this.updateNotifications();this.updateCompanionOptions();const n=this.$('#notice');if(n){this.text(n,this.notice||'');n.hidden=!this.notice;}
  const send=this.$('#send');if(send){send.disabled=!!this.sending||!this.entry||!this.eventsReady||!this.options().some(x=>x.id===this.target);this.html(send,this.sending?'Wysyłanie…':`${icon('mdi:send')} Wyślij`);}
  const companion=this.$('#companion');if(companion)companion.disabled=!!this.config?.entry_id||!!this.busy||!!this.sending||!!this.dataLoading;
  this.all('.target,#target-picker,[data-view]').forEach(b=>b.disabled=!!this.panelReloading);
  this.all('[data-action],#add-confirm,#add-rpt,#console-form button,#login-form button').forEach(b=>b.disabled=!!this.busy||!this.entry||(!this.selected()?.added&&!['add-confirm','add-rpt'].includes(b.id)&&!(b.dataset.action==='trace'&&this.selected()&&this._hass?.user?.is_admin))||(!this._hass?.user?.is_admin&&b.dataset.action!=='trace'));
  this.all('[data-companion]').forEach(button=>button.disabled=!!this.busy||!!this.sending||!!this.panelReloading||!this.entry||!this._hass?.user?.is_admin);
  const traceStart=this.$('#trace-start');if(traceStart){traceStart.disabled=!!this.busy||!this.selected()||(this.$('#trace-mode')?.value!=='manual'&&!this.selected()?.added)||(this.$('#trace-mode')?.value==='manual'&&!this._hass?.user?.is_admin);if(this.$('#trace-mode')?.value==='manual')try{traceSequence(this.$('#trace-path').value,Number(this.$('#trace-width').value),this.$('#trace-return').checked);}catch{traceStart.disabled=true;}}
  if(this.$('#trace-mode')){const manual=this.$('#trace-mode').value==='manual';this.$('#trace-return').disabled=!!this.busy||!manual;this.$('#trace-mode').disabled=!!this.busy;this.$('#trace-timeout').disabled=!!this.busy;this.$('#trace-width').disabled=!!this.busy;this.$('#trace-path').disabled=!!this.busy||!manual;this.$('#trace-use-route').disabled=!!this.busy;}
  if(this.$('#rpt-favorite'))this.$('#rpt-favorite').disabled=!this.rpt;this.renderTracePicker();
  if(this.$('#refresh'))this.$('#refresh').disabled=!!this.dataLoading||!this.entry;
  this.updateNeighborDiscovery();this.updateRPTFeedback();if(this.panelReloading){this.all('button,select').forEach(button=>button.disabled=true);}
  const reload=this.$('#reload-panel');if(reload){reload.disabled=!!this.panelReloading||!!this.busy||!!this.sending;this.text(reload,this.panelReloading?'Odświeżanie…':'Odśwież panel');}
 }
 updateBytes(){
  const input=this.$('#draft');if(!input)return;
  const quote=this.draftQuotes.get(this.draftKey());
  const message=model.withMessageQuote(input.value,quote);
  const size=new TextEncoder().encode(message).length,name=this.companionNames?.get(this.entry);
  const limit=this.mode()==='direct'?160:typeof name==='string'?Math.max(0,160-new TextEncoder().encode(name+': ').length):null;
  const counter=this.$('#byte-count'),tooLong=size>(limit??160);
  this.text(counter,String(size)+' B UTF-8'+(limit!=null?' / '+limit+' B':'')+(quote?' · z cytatem':'')+(tooLong?' · za długa':''));
  counter.classList.toggle('over-limit',tooLong);
  counter.title=limit==null?'Limit kanału zależy od nazwy nadawcy. Nie udało się odczytać nazwy z radia.':`Limit: ${limit} bajtów UTF-8, z uwzględnieniem cytatu.`;
  this.renderDraftQuote();
 }
 renderTargets(){
  const container=this.$('#targets');if(!container)return;const rpt=this.config.view==='rpt',starred=rpt||this.config.view==='channels',query=this.$('#search').value.toLowerCase();
  const favorites=rpt?this.favoriteSet().values:this.config.view==='channels'?this.channelFavorites().values:new Set();const allOptions=rpt?this.repeaters().filter(c=>!this.onlyFavorites||favorites.has(c.id)).sort((a,b)=>Number(favorites.has(b.id))-Number(favorites.has(a.id))):this.options().filter(c=>this.config.view!=='channels'||!this.channelOnlyFavorites||favorites.has(c.id)).filter(c=>this.config.view!=='direct'||filterContacts([c],query,this.contactListType||'1').length).sort((a,b)=>Number(favorites.has(b.id))-Number(favorites.has(a.id))).filter(c=>`${c.name} ${c.id}`.toLowerCase().includes(query)),selected=rpt?this.rpt:this.target;
  if(!container.targetNodes){container.targetNodes=new Map();container.replaceChildren();container.emptyMessage=document.createElement('p');container.emptyMessage.className='muted empty-list';container.emptyMessage.textContent='Brak odbiorców. Odśwież listę i sprawdź konfigurację integracji.';container.append(container.emptyMessage);}
  const ids=new Set(allOptions.map(x=>x.id));for(const [id,node] of container.targetNodes)if(!ids.has(id)){(node.targetRow||node).remove();container.targetNodes.delete(id);}
  const picker=this.$('#target-picker');if(picker&&!picker.optionNodes){picker.optionNodes=new Map();picker.replaceChildren(new Option('Wybierz '+(rpt?'RPT':'odbiorcę'),''));picker.onblur=()=>this.renderTargets();}
  if(picker)for(const [id,node] of picker.optionNodes)if(!ids.has(id)){node.remove();picker.optionNodes.delete(id);}
  let visible=0,pickerCursor=picker?.options[1]||null;
  let cursor=container.firstElementChild;
  for(const x of allOptions){let button=container.targetNodes.get(x.id);if(!button){button=document.createElement('button');button.className='target';button.dataset.id=x.id;button.innerHTML=`<span>${icon(rpt?'mdi:radio-tower':this.mode()==='channel'?'mdi:pound':'mdi:account')}<strong></strong><em class="channel-unread" hidden></em></span><small></small>${rpt?'<i class="dot"></i>':''}`;button.onclick=()=>this.chooseTarget(button.dataset.id);container.targetNodes.set(x.id,button);if(starred){const wrapper=document.createElement('div');wrapper.className='target-row';const star=document.createElement('button');star.className='favorite-toggle';star.onclick=()=>rpt?this.toggleFavorite(button.dataset.id):this.toggleChannelFavorite(button.dataset.id);wrapper.append(button,star);button.targetRow=wrapper;container.insertBefore(wrapper,container.emptyMessage);}else container.insertBefore(button,container.emptyMessage);}
   const unread=!rpt&&this.mode()==='channel'?Math.max(0,Number(this.unreadCounts?.[x.id])||0):0,badge=button.querySelector('.channel-unread');if(badge){badge.hidden=!unread;this.text(badge,unread>99?'99+':String(unread));badge.title=`Nieprzeczytane: ${unread}. Wiadomości z dostępnego archiwum od ostatniego otwarcia kanału w tej przeglądarce.`;}const row=button.targetRow||button;if(row!==cursor)container.insertBefore(row,cursor);cursor=row.nextElementSibling;
   const status=rpt?this.remoteOnline(x):null;this.text(button.querySelector('strong'),x.name);this.text(button.querySelector('small'),rpt?status.label:this.mode()==='channel'?'Kanał '+x.id:x.id);button.classList.toggle('active',x.id===selected);button.hidden=!`${x.name} ${x.id}`.toLowerCase().includes(query);if(!button.hidden)visible++;
   const dot=button.querySelector('.dot');if(dot&&dot.className!=='dot '+status.tone)dot.className='dot '+status.tone;
   if(starred){const star=button.targetRow.querySelector('.favorite-toggle');this.text(star,favorites.has(x.id)?'★':'☆');star.setAttribute('aria-label',(favorites.has(x.id)?'Usuń ':'Dodaj ')+x.name+(favorites.has(x.id)?' z ulubionych':' do ulubionych'));star.setAttribute('aria-pressed',String(favorites.has(x.id)));button.targetRow.hidden=button.hidden;}
   if(picker){let option=picker.optionNodes.get(x.id);if(!option){option=new Option('',x.id);picker.optionNodes.set(x.id,option);picker.add(option);}if(option!==pickerCursor)picker.insertBefore(option,pickerCursor);pickerCursor=option.nextElementSibling;if(!option.textContent||!picker.matches(':focus'))this.text(option,(favorites.has(x.id)?'★ ':'')+x.name+(rpt?' · '+status.label:unread?` (${unread>99?'99+':unread})`:''));}
  }
  const favoritesFilter=this.$('#channel-favorites-only');if(favoritesFilter){favoritesFilter.setAttribute('aria-pressed',String(!!this.channelOnlyFavorites));this.text(favoritesFilter,this.channelOnlyFavorites?'★ Tylko ulubione':'☆ Wszystkie kanały');}const channelStar=this.$('#channel-favorite');if(channelStar){channelStar.disabled=!this.channels.some(c=>c.id===this.target);channelStar.setAttribute('aria-pressed',String(favorites.has(this.target)));this.text(channelStar,(favorites.has(this.target)?'★':'☆')+' Ulubiony');}container.emptyMessage.hidden=visible>0;if(picker&&picker.value!==selected)picker.value=selected;if(rpt&&this.$('#favorites-only')){this.$('#favorites-only').setAttribute('aria-pressed',String(!!this.onlyFavorites));this.text(this.$('#favorites-only'),this.onlyFavorites?'★ Ulubione':'☆ Ulubione');}
 }
 chooseTarget(id){if(this.panelReloading)return;if(!this.busy&&!this.sending)this.notice='';if(this.config.view==='rpt'){this.rpt=id;this.chartData=null;this.updateRPT();this.loadChart();}else{this.saveDraft();this.target=id;this.$('#draft').value=this.drafts.get(this.draftKey())||'';this.updateBytes();this.loadHistory();}this.renderTargets();this.updateNotice();}

 receptionSummary(summary,rx,count=0){if(!summary.readingNodes){summary.innerHTML='<span></span><span></span><span></span><span class="reception-count"></span><span class="message-hash-width"></span>';summary.readingNodes=[...summary.children];}const reading=(v,u)=>v==null?'—':receptionNumber.format(v)+' '+u;['RSSI '+reading(rx.rssi,'dBm'),'SNR '+reading(rx.snr,'dB'),hopLabel(rx.hops),count>1?'RX ×'+count:''].forEach((value,i)=>this.text(summary.readingNodes[i],value));summary.readingNodes[3].hidden=count<2;this.text(summary.readingNodes[4],rx.hashBytes?rx.hashBytes+'b':'—b');summary.readingNodes[4].title=rx.hashBytes?'Szerokość hasha ścieżki odebranego pakietu; nie jest odczytem obecnego ustawienia nadawcy.':'Brak danych o szerokości hasha w odebranym pakiecie.';}
 receptionBadges(rx){
  const reading=(value,unit)=>value==null?'—':`${receptionNumber.format(value)} ${unit}`;
  return `<span>RSSI ${reading(rx.rssi,'dBm')}</span><span>SNR ${reading(rx.snr,'dB')}</span><span>${hopLabel(rx.hops)}</span>`;
 }
 receptionRoute(rx,repeaters){
  if(!rx.path?.length){
   return `<p>${rx.path?.length===0?'Bez repeaterów':'Brak danych o trasie tej wiadomości'}</p>`;
  }
  const route=repeaterHops(rx.path,repeaters);
  const hops=route.map(({hash,name,ambiguous})=>`<li><span>${esc(name||(ambiguous?'Kilka RPT pasuje do hasha':'Nieznany RPT'))}</span><code>${esc(hash.toUpperCase())}</code></li>`).join('');
  return `<b>${rx.inferred?'Prawdopodobna trasa z logu radia':'Trasa odbioru'}</b><ol>${hops}</ol>`;
 }
 renderReception(node,message,incoming){
  const details=node.querySelector('details');
  const summary=details.querySelector('summary'),body=details.querySelector('.rx-copies');
  const copies=message.message_type==='channel'?message.rx_log_data||[]:[];
  details.hidden=!incoming&&!copies.length;
  if(details.hidden)return;
  details.classList.add('message-reception');
  const repeaters=this.repeaters();
  if(message.message_type==='direct'){
   const rx={...directReception(message),hashBytes:model.messageHashBytes(message)};
   this.receptionSummary(summary,rx);
   this.html(body,this.receptionRoute(rx,repeaters));
   return;
  }
  const receptions=copies.map(copy=>({...channelReception(copy),hashBytes:model.messageHashBytes(copy)}));
  const first=receptions[0]||{...channelReception(message),hashBytes:model.messageHashBytes(message)};
  this.receptionSummary(summary,first,receptions.length);
  this.html(body,receptions.length?
   receptions.map((rx,i)=>`<section class="reception-copy"><div><b>Odbiór ${i+1}</b><div class="reception-readings">${this.receptionBadges(rx)}</div></div>${this.receptionRoute(rx,repeaters)}</section>`).join(''):
   this.receptionRoute(first,repeaters));
 }
 renderRetransmission(node,message){
  const state=model.retransmissionStatus(message),badge=node.querySelector('.retransmission-status'),retry=node.querySelector('.retry-message');
  badge.hidden=!state;
  if(state){
   node.querySelector('.delivery-status').hidden=true;
   badge.className='retransmission-status '+state.phase;badge.title=state.label;badge.setAttribute('aria-label',state.label);
   this.text(badge.querySelector('.retransmission-count'),state.count??'—');
   this.text(badge.querySelector('.retransmission-mark'),state.phase==='confirmed'?'✓':state.phase==='pending'?'●':'');
  }else node.querySelector('.delivery-status').hidden=false;
  retry.hidden=!state?.retry;
  let valid=true;retry.title='Wyślij ponownie tę treść na tym samym kanale, z pierwotnym wyborem regionu';try{model.retryChannelMessage(message,this.entry,this.channels);}catch(error){valid=false;retry.title=error.message;}
  retry.disabled=!valid||this.sending||this.busy||this.panelReloading||!this.eventsReady||!!node.retrying;
  const feedback=node.querySelector('.retry-feedback');feedback.hidden=!node.retryFeedback;this.text(feedback,node.retryFeedback||'');
 }
 async retryMessage(message,node){
  if(this.sending||this.busy||this.panelReloading||!this.eventsReady||node.retrying||!model.retransmissionStatus(message)?.retry)return;
  try{
   const call=model.retryChannelMessage(message,this.entry,this.channels);
   this.pending=null;this.retryTask={entry:this.entry,target:String(message.channel_idx),message:call.data.message};node.retrying=true;node.retryFeedback='Ponowne nadawanie…';this.sending=true;this.renderMessages();this.updateNotice();
   // A resend is a new send with a new send_id. Keep the original bubble and
   // the compose draft intact; do not use the current target or region picker.
   await this._hass.callService('meshcore',call.service,call.data);
   node.retryFeedback=this.retryTask?.failed?'Radio nie przyjęło ponownego nadania.':this.retryTask?.accepted?'Ponownie przekazano do radia.':'Brak potwierdzenia przyjęcia przez radio.';
  }catch(error){node.retryFeedback='Błąd ponownego nadania: '+(error.message||error);}
  finally{this.retryTask=null;node.retrying=false;this.sending=false;this.renderMessages();this.updateNotice();}
 }
 channelVisits(){
  const key='meshcore:channel-visits:v1:'+JSON.stringify([this._hass?.user?.id||'local',this.entry]);
  if(this.visitsKey!==key){this.visitsKey=key;try{const saved=JSON.parse(localStorage.getItem(key)||'{}');this.visits={last:saved.last,seen:saved.seen&&typeof saved.seen==='object'&&!Array.isArray(saved.seen)?saved.seen:{}};}catch{this.visits={seen:{}};}}
  return this.visits;
 }
 channelVisitId(channel){return JSON.stringify([channel.id,channel.name]);}
 saveChannelVisits(){try{const visits=this.channelVisits();visits.seen=Object.fromEntries(Object.entries(visits.seen).filter(([,t])=>Number.isFinite(t)&&t>0).sort((a,b)=>b[1]-a[1]).slice(0,512));localStorage.setItem(this.visitsKey,JSON.stringify(visits));}catch{}}
 restoreLastChannel(){if(this.config.view!=='channels')return;const last=this.channelVisits().last,channel=this.channels.find(c=>c.id===last?.id&&c.name===last?.name);if(channel&&this.options().some(c=>c.id===channel.id))this.target=channel.id;}
 markChannelRead(){
  if(this.config.view!=='channels'||document.hidden||!this.isConnected)return;
  const channel=this.channels.find(c=>c.id===this.target);if(!channel)return;
  const visits=this.channelVisits();visits.last={id:channel.id,name:channel.name};visits.seen[this.channelVisitId(channel)]=Date.now()+1;this.saveChannelVisits();
  this.unreadCounts??={};this.unreadCounts[channel.id]=0;
 }
 scheduleChannelActivity(){clearTimeout(this.unreadTimer);this.unreadTimer=setTimeout(()=>{if(this.isConnected)this.refreshChannelActivity();},250);}
 async refreshChannelActivity(){
  if(!this.entry||!this.channels.length)return;
  const entry=this.entry,epoch=this.epoch,token=this.unreadToken=(this.unreadToken||0)+1,visits=this.channelVisits(),since={};
  for(const channel of this.channels){const id=this.channelVisitId(channel);if(!Number.isFinite(visits.seen[id])||visits.seen[id]<=0)visits.seen[id]=Date.now();since[channel.id]=visits.seen[id]/1000;}
  this.saveChannelVisits();
  try{
   const response=await this._hass.callWS({type:'meshcore_dashboard/channel_activity',entry_id:entry,since});
   if(epoch!==this.epoch||entry!==this.entry||token!==this.unreadToken)return;
   this.unreadCounts=response.counts&&typeof response.counts==='object'?response.counts:{};
  }catch{
   if(epoch!==this.epoch||entry!==this.entry||token!==this.unreadToken)return;
   this.unreadCounts={};for(const message of this.messages)if(message.entry_id===entry&&message.message_type==='channel'&&!message.outgoing&&new Date(message.timestamp).getTime()/1000>since[String(message.channel_idx)])this.unreadCounts[String(message.channel_idx)]=(this.unreadCounts[String(message.channel_idx)]||0)+1;
  }
  if(this.config.view==='channels'&&!document.hidden&&this.target)this.unreadCounts[this.target]=0;
  this.renderTargets();
 }
 renderMessages(){
  const container=this.$('#messages');if(!container)return;this.$('#conversation-title').textContent=this.options().find(x=>x.id===this.target)?.name||'Wybierz rozmowę';this.$('#history-notice').textContent=this.target?((this.historyNotice||'')+(this.cacheWarning?' · '+this.cacheWarning:'')):'';
  const live=this.messages.filter(d=>d.entry_id===this.entry&&matches(d,this.mode(),this.target));
  const rows=[...this.history.filter(h=>!live.some(d=>d.entity_id===h.entity_id&&Math.abs(new Date(d.timestamp)-new Date(h.timestamp))<1500&&h.message.includes(d.message))),...live];rows.sort((a,b)=>new Date(a.timestamp)-new Date(b.timestamp));
  const near=container.scrollHeight-container.scrollTop-container.clientHeight<60,previousCount=container.messageNodes?.size||0;
  if(!rows.length){container.messageNodes=null;this.html(container,`<div class="empty">${this.target?'Brak wiadomości. Nowe pojawią się na żywo.':'Wybierz odbiorcę z listy.'}</div>`);return;}
  if(!container.messageNodes){container.replaceChildren();container.renderedHTML=null;container.messageNodes=new Map();}
  const keys=new Set();let cursor=container.firstElementChild;
  for(const d of rows){const key=d.history?`h/${d.entity_id}/${d.timestamp}/${d.message}`:`m/${d.send_id||d.entity_id+'/'+d.timestamp}`;keys.add(key);let node=container.messageNodes.get(key);if(!node){node=document.createElement('article');node.innerHTML=`<div class="bubble-head"><b></b><time></time><button type="button" class="quote-message" hidden>${icon('mdi:reply-outline')} Cytuj</button></div><blockquote class="chat-quote bubble-quote" hidden><b></b><span></span></blockquote><p class="message-text"></p><div class="delivery-row"><small class="delivery-status"></small><span class="retransmission-status" role="status" aria-live="polite"><b class="retransmission-count"></b><span class="retransmission-mark" aria-hidden="true"></span></span><button type="button" class="retry-message" title="Wyślij tę wiadomość ponownie" aria-label="Wyślij tę wiadomość ponownie" hidden>↻</button><small class="retry-feedback" role="status"></small></div><div class="message-meta"><small class="message-region"></small><details><summary></summary><div class="rx-copies"></div></details></div>`;node.querySelector('.quote-message').onclick=()=>this.selectMessageQuote(node.messageSource);node.querySelector('.retry-message').onclick=()=>this.retryMessage(node.messageSource,node);container.messageNodes.set(key,node);}
   const incoming=(!d.history||d.structured)&&!d.outgoing;
   if(node.messageSource!==d||(incoming||d.rx_log_data?.length)&&node.routeContacts!==this.contacts){
    node.messageSource=d;node.routeContacts=this.contacts;node.className='bubble'+(d.outgoing?' outgoing':'');
    this.text(node.querySelector('b'),d.history?(d.structured?(d.outgoing?'Ty · archiwum HA':(d.sender_name||'Nadawca')+' · archiwum HA'):'Logbook'):d.outgoing?'Ty':d.sender_name||d.pubkey_prefix||'Nieznany nadawca');
    this.text(node.querySelector('time'),time(d.timestamp));
    const quoted=model.splitQuotedMessage(d.message);
    const quoteBlock=node.querySelector('.bubble-quote');
    quoteBlock.hidden=!quoted.excerpt;
    this.text(quoteBlock.querySelector('b'),quoted.author||'');
    this.text(quoteBlock.querySelector('span'),quoted.excerpt||'');
    this.text(node.querySelector('.message-text'),quoted.body);
    node.querySelector('.quote-message').hidden=!incoming||!quoted.body?.trim();
    this.text(node.querySelector('.delivery-status'),d.history&&!d.structured?'Archiwum · brak danych o potwierdzeniu':incoming?'':delivery(d)+((d.history||d.cached)?' · zapis historyczny':''));
    const region=model.messageRegion(d),regionNode=node.querySelector('.message-region');
    regionNode.hidden=!region;if(region){this.text(regionNode,region.label);regionNode.title=region.title;regionNode.classList.toggle('unknown',!region.known);}
    this.renderReception(node,d,incoming);
   }
   this.renderRetransmission(node,d);
   if(node!==cursor){const fresh=!node.isConnected;container.insertBefore(node,cursor);if(fresh&&!d.history&&!d.cached&&!matchMedia('(prefers-reduced-motion: reduce)').matches)node.animate([{opacity:0,transform:`translateY(8px) translateX(${d.outgoing?'6':'-6'}px)`},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});}cursor=node.nextElementSibling;
  }
  for(const [key,node] of container.messageNodes)if(!keys.has(key)){node.remove();container.messageNodes.delete(key);}if(near&&rows.length>previousCount)container.scrollTop=container.scrollHeight;
 }
 renderChart(){
  const container=this.$('#chart');if(!container)return;
  const hours=this.chartHours||6,width=Math.round(container.clientWidth),available=Math.round(container.clientHeight);
  this.all('[data-chart-hours]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.chartHours)===hours)));
  if(width<110)return;
  if(container.chartData===this.chartData&&container.chartNotice===this.chartNotice&&container.chartHours===hours&&container.chartWidth===width&&container.chartHeight===available)return;
  const selected=container.chartHours===hours&&container.chartData===this.chartData?container.chartTime:null;
  Object.assign(container,{chartData:this.chartData,chartNotice:this.chartNotice,chartHours:hours,chartWidth:width,chartHeight:available});
  const end=this.chartEnd||Date.now(),start=end-hours*3600000;
  const series=(this.chartData||[]).map(rows=>chartPoints(rows.filter(p=>p.t>=start&&(p.from??p.t)<=end),start,end));
  const points=series.flat();
  if(!points.length){
   container.innerHTML=`<p class="empty">${esc(this.chartData?`Brak odczytów w ostatnich ${hours} h.`:this.chartNotice||'Historia zostanie pobrana po połączeniu.')}</p>`;
   return;
  }
  const compact=width<420,rpt=this.config.view==='rpt';
  const height=rpt?Math.max(80,Math.min(160,available-44)):Math.max(80,Math.min(220,available-66));
  const left=36,right=width-14,top=12,bottom=height-27;
  const peak=Math.max(...points.map(p=>p.value),.05);
  const magnitude=10**Math.floor(Math.log10(peak/3));
  const step=[1,2,2.5,5,10].find(n=>n*magnitude>=peak/3)*magnitude;
  const divisions=Math.ceil(peak/step),high=divisions*step;
  const x=t=>left+(t-start)/(end-start)*(right-left);
  const y=v=>bottom-v/high*(bottom-top);
  const position=p=>[x(p.t),y(p.value)].map(n=>n.toFixed(1)).join(',');
  const clock=t=>new Date(t).toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit',timeZone:this._hass?.config?.time_zone});
  const marks=compact?2:4;
  const horizontal=Array.from({length:divisions+1},(_,i)=>{
   const level=i*step,py=y(level);
   return `<path class="grid-line" d="M${left} ${py} H${right}"/><text x="${left-5}" y="${py+4}" text-anchor="end">${esc(chartValue(level))}</text>`;
  }).join('');
  const times=Array.from({length:marks+1},(_,i)=>{
   const t=start+i/marks*(end-start);
   return `<text x="${x(t)}" y="${height-7}" text-anchor="${i===0?'start':i===marks?'end':'middle'}">${esc(clock(t))}</text>`;
  }).join('');
  const intervals=series.flat().map(p=>[Math.max(start,p.from??p.t),p.t]).sort((a,b)=>a[0]-b[0]);let covered=start;const gaps=[];for(const [a,b] of intervals){if(a>covered)gaps.push([covered,a]);covered=Math.max(covered,b);}if(covered<end)gaps.push([covered,end]);const gapMarkup=gaps.filter(([a,b])=>x(b)-x(a)>42).map(([a,b])=>`<rect class="chart-missing" x="${x(a)}" y="${top}" width="${x(b)-x(a)}" height="${bottom-top}"/><text class="chart-missing-label" x="${(x(a)+x(b))/2}" y="${top+12}" text-anchor="middle">Brak pomiarów</text>`).join('');const traces=series.map((rows,i)=>{
   const color=i?'rx':'tx';
   if(!rows.length)return '';
   if(rows.length===1)return `<polyline class="${color}-line" points="${position({t:Math.max(start,rows[0].from??rows[0].t),value:rows[0].value})} ${position(rows[0])}"/>`;
   const groups=[];for(const p of rows){if(!groups.length||groups.at(-1).at(-1).segment!==p.segment)groups.push([]);groups.at(-1).push(p);}return groups.map(group=>{const samples=[{t:Math.max(start,group[0].from??group[0].t),value:group[0].value},...group];return `<polygon class="${color}-area" points="${x(samples[0].t)},${bottom} ${samples.map(position).join(' ')} ${x(samples.at(-1).t)},${bottom}"/><polyline class="${color}-line" points="${samples.map(position).join(' ')}"/>`;}).join('');
  }).join('');
  container.innerHTML=`
   <div class="chart-key"><span class="green">↑ TX</span><span class="blue">↓ RX</span><small>pak./min · ${hours} h</small></div>
   <svg class="radio-chart" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Tempo wysyłania i odbierania pakietów">
    <defs><linearGradient id="radio-rx-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--blue)" stop-opacity=".2"/><stop offset="1" stop-color="var(--blue)" stop-opacity=".01"/></linearGradient><linearGradient id="radio-tx-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--green)" stop-opacity=".15"/><stop offset="1" stop-color="var(--green)" stop-opacity=".01"/></linearGradient><clipPath id="radio-plot-clip"><rect x="${left}" y="${top-3}" width="${right-left}" height="${bottom-top+6}"/></clipPath></defs>${horizontal}${times}${gapMarkup}<g clip-path="url(#radio-plot-clip)">${traces}</g>
    <path id="chart-focus" class="chart-focus"/>
    ${series.map((_,i)=>`<circle id="chart-dot-${i}" r="3" class="${i?'rx-dot':'tx-dot'}"/>`).join('')}
   </svg>
   <p class="chart-note" title="${esc(this.chartNotice||'')}">Ostatni pomiar: ${esc(time(Math.max(...points.map(p=>p.t))/1000))} · Linia łączy średnie między odczytami; przerwy = brak danych.</p><div class="chart-controls"><div class="chart-readout"><time></time><span class="green" data-chart-value="0"></span><span class="blue" data-chart-value="1"></span></div>
   <input class="chart-cursor" type="range" min="0" max="1000" value="1000" aria-label="Godzina odczytu na wykresie"></div>`;
  const graph=container.querySelector('svg'),slider=container.querySelector('.chart-cursor');
  const paint=t=>{
   container.chartTime=t;
   slider.value=String(Math.round((t-start)/(end-start)*1000));
   slider.setAttribute('aria-valuetext',clock(t));
   this.text(container.querySelector('.chart-readout time'),clock(t));
   graph.querySelector('#chart-focus').setAttribute('d',`M${x(t)} ${top} V${bottom}`);
   series.forEach((rows,i)=>{
    const point=rows.find(p=>t>=(p.from??p.t)&&t<=p.t);
    this.text(container.querySelector(`[data-chart-value="${i}"]`),`${i?'RX':'TX'} ${chartValue(point?.value)}`);
    const dot=graph.querySelector('#chart-dot-'+i);
    dot.style.display=point?'':'none';
    if(point){dot.setAttribute('cx',x(point.t));dot.setAttribute('cy',y(point.value));}
   });
  };
  slider.oninput=()=>paint(start+Number(slider.value)/1000*(end-start));
  graph.onpointermove=event=>{
   const rect=graph.getBoundingClientRect();
   const fraction=Math.min(1,Math.max(0,((event.clientX-rect.left)*width/rect.width-left)/(right-left)));
   paint(start+fraction*(end-start));
  };
  paint(selected??Math.max(...points.map(p=>p.t)));
 }
 neighborRows(key=this.remoteKey()){
  const target=key.slice(key.indexOf("/")+1),snapshot=this.neighbors?.get(key),sensorRows=[];
  for(const row of this.rows){
   if(row.config_entry_id!==this.entry)continue;
   const match=String(row.unique_id||'').match(/_repeater_([a-f\d]+)_neighbor_([a-f\d]+)_snr$/i);
   if(!match||!target||!match[1].toLowerCase().startsWith(target))continue;
   const state=this._hass.states[row.entity_id],a=state?.attributes||{},snr=Number(state?.state);
   const at=typeof a.last_updated==='number'?a.last_updated*1000:Date.parse(a.last_updated);
   sensorRows.push({id:String(a.pubkey_prefix||match[2]).toLowerCase(),name:a.resolved_name,snr:state?.state!=null&&String(state.state).trim()!==''&&Number.isFinite(snr)?snr:null,rssi:null,age:Number.isFinite(at)?Math.max(0,(Date.now()-at)/1000):null});
  }
  const source=snapshot?.rows||sensorRows;
  
  const rows=source.map(n=>{const contacts=this.contacts.filter(c=>c.id.startsWith(n.id)||n.id.startsWith(c.id));const c=contacts.length===1?contacts[0]:null;return {...n,name:c?.name||n.name||n.id,contact:c,age:n.age==null?null:n.age+(snapshot?Math.max(0,(Date.now()-snapshot.at)/1000):0)};}).sort((a,b)=>(b.snr??-999)-(a.snr??-999));
  return {rows,snapshot};
 }
 renderNeighbors(){
  const container=this.$('#neighbors-graph');if(!container)return;const {rows,snapshot}=this.neighborRows();
  const shown=rows,gh=Math.max(210,shown.length*36),mid=gh/2;
  const graph=shown.length?`<div class="neighbor-graph-scroll"><svg class="neighbor-topology" viewBox="0 0 540 ${gh}" role="img" aria-label="Sąsiedzi i jakość sygnału odebranego przez wybrany repeater"><defs><marker id="neighbor-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7" fill="currentColor"/></marker></defs>${shown.map((n,i)=>{const y=shown.length===1?mid:25+i*(gh-50)/(shown.length-1),tone=radioQuality('last_snr',{state:n.snr})?.tone||'muted';return `<g class="${tone}"><title>${esc(n.name)} · SNR ${esc(chartValue(n.snr))} dB${n.age==null?'':' · usłyszany '+Math.floor(n.age/60)+' min temu'}</title><path d="M330 ${y} Q240 ${y} 111 ${mid}" marker-end="url(#neighbor-arrow)"/><circle cx="340" cy="${y}" r="7"/><text x="355" y="${y-3}">${esc(n.name.slice(0,22))}</text><text x="355" y="${y+13}" class="neighbor-reading">${n.snr==null?'SNR —':esc(chartValue(n.snr))+' dB'}${n.age==null?'':' · '+Math.floor(n.age/60)+' min'}</text></g>`;}).join('')}${this.stationArtwork(53,mid-38,70)}<text x="88" y="${mid+55}" text-anchor="middle">${esc((this.selected()?.name||'RPT').slice(0,23))}</text></svg></div>`:'<p class="muted">Pobierz sąsiadów, aby zobaczyć graf. Pusta tabela nie oznacza braku stacji w okolicy.</p>';
  this.html(container,`${graph}<p class="caption">${rows.length}${snapshot?.total>rows.length?' / '+esc(snapshot.total):''} sąsiadów · ${snapshot?'odczyt '+esc(time(snapshot.at/1000)):'sensory HA'}<br>Strzałka: sąsiad → RPT · schemat bez GPS. Wyższy SNR zwykle oznacza większy zapas odbioru.</p>`);
 }
 remoteOnline(c){
  if(!c.added)return {label:'Odkryty · brak monitoringu',tone:'muted'};const s=this.state('online',c.id),r=this.results.get(this.remoteKey(c.id));
  if(s?.state==='on')return {label:'Odpowiada',tone:'green'};if(s?.state==='off')return {label:'Brak odpowiedzi',tone:'amber'};if(s?.state==='unavailable')return {label:'Dane niedostępne',tone:'muted'};
  if(r?.success&&Date.now()-r.at<300000)return {label:'Odpowiedź '+time(new Date(r.at)),tone:'green'};return {label:'Stan nieznany',tone:'muted'};
 }
 updateRPT(){
  if(!this.$('#rpt-summary'))return;
  const c=this.selected(),list=this.repeaters(),s=c?this.remoteOnline(c):{label:'Wybierz RPT',tone:'muted'};
  this.html('#rpt-summary',[['Repeatery',list.length,'mdi:radio-tower'],['Odpowiadają',list.filter(x=>this.remoteOnline(x).tone==='green').length,'mdi:check-circle-outline'],['Brak odpowiedzi',list.filter(x=>this.remoteOnline(x).tone==='amber').length,'mdi:alert-outline'],['Bez bieżącego pomiaru',list.filter(x=>this.remoteOnline(x).tone==='muted').length,'mdi:help-circle-outline']].map(([label,n,i])=>`<div class="surface metric"><span>${icon(i)}${label}</span><strong>${n}</strong></div>`).join(''));
  this.text('#rpt-name',c?.name||'Wybierz RPT');this.text('#rpt-key',c?.id||'');this.text('#rpt-online',s.label);this.$('#rpt-online').className=s.tone;this.text('#rpt-actions-title',c?'Zarządzanie · '+c.name:'Zarządzanie RPT');this.text('#rpt-route',c?path(c):'—');
  if(c)this.syncMetrics('#rpt-metrics',[['battery_percentage','Bateria'],['last_rssi','RSSI'],['last_snr','SNR'],['nb_sent','Pakiety TX'],['nb_recv','Pakiety RX'],['recv_errors','Błędy RX']],c.id);else{this.$('#rpt-metrics').metricKey=null;this.html('#rpt-metrics','<p class="muted">Brak wybranego repeatera.</p>');}
  if(c)this.syncMetrics('#rpt-more-metrics',[['uptime','Czas pracy'],['airtime','TX airtime'],['rx_airtime','RX airtime']],c.id);else this.html('#rpt-more-metrics','');
  this.text('#remote-result',this.results.get(this.remoteKey())?.text||'Brak zapytania w tej sesji. Akcje wysyłają pojedyncze zapytania do wybranego RPT.');this.bindEntities();this.updateConsole();this.renderNeighbors();
  const favorite=this.$('#rpt-favorite');if(favorite){const active=this.favoriteSet().values.has(this.rpt);this.text(favorite,active?'★':'☆');favorite.setAttribute('aria-pressed',String(active));favorite.setAttribute('aria-label',(active?'Usuń z':'Dodaj do')+' ulubionych');}
  this.updateNeighborDiscovery();this.text('#console-target',c?`${c.name} · ${c.id}`:'Wybierz RPT');this.renderTraceResult();
 }
 bindRPT(){
  this.$('#open-network-map').onclick=()=>this.openNetworkMap();
  this.all('[data-action]').forEach(b=>b.onclick=()=>b.dataset.action==='trace'?this.openTrace():this.runRPT(b.dataset.action));
  this.$('#rpt-favorite').onclick=()=>this.toggleFavorite();this.$('#favorites-only').onclick=()=>{this.onlyFavorites=!this.onlyFavorites;const favorites=this.favoriteSet().values;if(this.onlyFavorites&&!favorites.has(this.rpt))this.rpt=this.repeaters().find(c=>favorites.has(c.id))?.id||'';this.renderTargets();this.updateRPT();this.loadChart();this.updateNotice();};
  const consoleDialog=this.$('#console-dialog');this.$('#open-console').onclick=()=>{this.$('#console-modal-body').append(this.$('.console'));consoleDialog.showModal();this.$('#command').focus();};this.$('#close-console').onclick=()=>consoleDialog.close();consoleDialog.onclose=()=>{this.$('#console-home')?.append(this.$('.console'));};
  this.$('#clear-console').onclick=()=>{this.logs.delete(this.remoteKey());this.replies.delete(this.remoteKey());this.updateConsole();};this.all('[data-cli]').forEach(button=>button.onclick=()=>{this.$('#command').value=button.dataset.cli;this.$('#command').focus();});
  this.$('#command').onkeydown=event=>{if(!['ArrowUp','ArrowDown'].includes(event.key))return;const history=(this.logs.get(this.remoteKey())||[]).filter(x=>x.label.startsWith('Polecenie: ')).map(x=>x.label.slice(11));if(!history.length)return;event.preventDefault();this.consoleHistoryIndex=Math.min(history.length,Math.max(0,(this.consoleHistoryIndex??history.length)+(event.key==='ArrowUp'?-1:1)));this.$('#command').value=history[this.consoleHistoryIndex]||'';};
  this.bindTraceSuggestions();this.$('#trace-rpt-search').oninput=()=>{this.renderTracePicker();this.showTraceSuggestions('search');};this.$('#trace-add-hop').onclick=()=>{try{this.selectTraceSuggestion('search',this.$('#trace-rpt-picker').value);}catch(e){this.text('#trace-picker-status',e.message);}};this.$('#trace-hop-list').onclick=e=>{const b=e.target.closest('[data-hop-index]');if(!b||this.busy)return;const list=this.$('#trace-path').value.trim().split(/[\s,;→>]+/).filter(Boolean),i=Number(b.dataset.hopIndex),move=Number(b.dataset.move);if(move){const next=i+move;if(next>=0&&next<list.length){[list[i],list[next]]=[list[next],list[i]];if(this.traceHopIds)[this.traceHopIds[i],this.traceHopIds[next]]=[this.traceHopIds[next],this.traceHopIds[i]];}}else{list.splice(i,1);this.traceHopIds?.splice(i,1);}this.$('#trace-path').value=list.join(',');this.traceEdited();};this.$('#trace-close').onclick=()=>this.$('#trace-dialog').close();this.$('#trace-form').onsubmit=e=>{e.preventDefault();this.runRPT('trace');};this.$('#trace-clear-route').onclick=()=>{this.$('#trace-path').value='';this.traceHopIds=[];this.traceEdited();};for(const id of ['#trace-mode','#trace-width','#trace-path','#trace-return'])this.$(id).oninput=()=>{if(id==='#trace-width'&&this.traceHopIds?.every(Boolean)){this.$('#trace-path').value=this.traceHopIds.map(key=>key.slice(0,Number(this.$('#trace-width').value)*2)).join(',');}if(id==='#trace-path')this.traceHopIds=[];this.rememberTraceIds();this.traceEdited();if(id==='#trace-path')this.showTraceSuggestions('path');};
  this.$('#trace-use-route').onclick=()=>{const c=this.selected();if(!c)return;const width=(Number(c.out_path_hash_mode||0)+1)*2;this.$('#trace-mode').value='manual';if(![2,4,8].includes(width)){this.text('#trace-picker-status','Szerokość zapisanej trasy nie jest obsługiwana przez ten tryb trace.');return;}this.$('#trace-width').value=String(width/2);this.$('#trace-path').value=(String(c.out_path||'').match(new RegExp(`.{1,${width}}`,'g'))||[]).concat([c.id.slice(0,width)]).join(',');this.traceHopIds=[];this.rememberTraceIds();this.traceEdited();};
  this.$('#login-form').onsubmit=e=>{e.preventDefault();const p=this.$('#password'),value=p.value;p.value='';this.runRPT('login',value);};
  this.$('#console-form').onsubmit=e=>{e.preventDefault();this.consoleHistoryIndex=undefined;this.runRPT('console',this.$('#command').value);};
  this.$('#rpt-device').onclick=()=>{const row=this.rows.find(r=>r.entity_id===this.entity('nb_sent',this.rpt));if(row?.device_id){history.pushState(null,'',`/config/devices/device/${encodeURIComponent(row.device_id)}`);window.dispatchEvent(new Event('location-changed'));}else{this.notice='Dodaj RPT do śledzonych stacji: Ustawienia → Urządzenia i usługi → MeshCore → Konfiguruj.';this.updateNotice();}};
  this.$('#add-rpt').onclick=()=>{const s=this.$('#discovered-rpt');s.innerHTML=this.repeaters().filter(x=>!x.added).map(x=>`<option value="${esc(x.id)}">${esc(x.name)} · ${esc(x.id)}</option>`).join('');if(!s.options.length){this.notice='Brak odkrytych RPT do dodania. Sprawdź odkryte kontakty w integracji.';this.updateNotice();return;}this.$('#add-dialog').showModal();};
  this.$('#add-cancel').onclick=()=>this.$('#add-dialog').close();this.$('#add-confirm').onclick=()=>{const key=this.$('#discovered-rpt').value;this.$('#add-dialog').close();this.runRPT('add','',key);};
 }
 openTrace(){const c=this.selected();if(!c)return;const key=this.remoteKey();if(this.traceDialogKey!==key){this.traceDialogKey=key;this.$('#trace-rpt-search').value='';this.text('#trace-picker-status','');this.$('#trace-mode').value='manual';this.$('#trace-width').value='2';this.$('#trace-path').value=c.id.slice(0,4);this.traceHopIds=[c.id];this.$('#trace-return').checked=true;}this.text('#trace-target',`Wybrany RPT: ${c.name} · ${c.id}`);this.updateTracePreview();this.renderTraceResult();this.$('#trace-dialog').showModal();}
 updateTracePreview(){if(!this.$('#trace-preview'))return;this.renderTracePicker();const c=this.selected();if(!c)return;try{const manual=this.$('#trace-mode').value==='manual';const plan=manual?traceSequence(this.$('#trace-path').value,Number(this.$('#trace-width').value),this.$('#trace-return').checked):null;const label=(hash,index)=>this.repeaters().find(r=>r.id===this.traceHopIds?.[index])?.name||(()=>{const matches=this.repeaters().filter(r=>r.id.startsWith(hash));return matches.length===1?matches[0].name:hash;})();const names=plan?.outbound.map(label)||[];this.text('#trace-preview',manual?(plan.returnPath?[...names,...names.slice(0,-1).reverse()]:names).join(' → '):`Do ${c.name}: ${path(c)}. Integracja zbada trasę zapisaną lub najpierw ją odkryje.`);}catch(error){this.text('#trace-preview',error.message);}this.updateNotice();}
 renderTraceResult(){
  const container=this.$('#trace-result');if(!container)return;const result=this.traces?.get(this.remoteKey());if(!result){this.html(container,'<p class="muted">Uruchom badanie, aby zobaczyć przebieg i jakość poszczególnych odcinków.</p>');return;}if(result.error){this.html(container,`<p class="notice">${esc(result.error)}</p>`);return;}
  const t=result.trace||{};if(t.mode==='oneway'){this.html(container,'<p class="trace-oneway">Companion przyjął próbę jednokierunkową. Bez potwierdzenia przejścia całej trasy.</p>');return;}
  const companion='Companion',rows=traceReadings(t,this.repeaters(),companion),read=n=>n==null?'—':new Intl.NumberFormat('pl-PL',{maximumFractionDigits:2}).format(n),finite=rows.filter(r=>r.snr!=null),minimum=finite.length?Math.min(...finite.map(r=>r.snr)):null,ms=Number.isFinite(t.round_trip_ms)?t.round_trip_ms:null;
  const tower='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 28L16 10L22 28M12 22H20M12 25L19 17M13 17L20 25M9 7Q4 12 9 17M23 7Q28 12 23 17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16" cy="8" r="2.5" fill="currentColor"/></svg>';
  const bars=r=>`<span class="trace-signal-bars" role="img" aria-label="${esc(r.quality?.label||'Brak pomiaru SNR')}">${[1,2,3,4].map(n=>`<i class="${n<=r.bars?'lit':''}"></i>`).join('')}</span>`;
  this.html(container,`<section class="trace-report"><div class="trace-report-heading"><h3>Wynik badania trasy</h3><span>Odcinki pomiarowe: ${rows.length}</span></div><div class="trace-report-stats"><div><small>Czas przejścia RTT</small><strong>${read(ms==null?null:ms/1000)} <em>s</em></strong><span>${ms==null?'Brak pomiaru czasu':read(ms)+' ms'}</span></div><div><small>Najmniejszy SNR</small><strong>${read(minimum)} <em>dB</em></strong><span>Z odczytem SNR: ${finite.length}</span></div><div><small>Odbiór w companionie</small><strong>${read(rows.find(r=>r.final)?.snr??null)} <em>dB</em></strong><span>Ostatni odcinek powrotny</span></div></div>${rows.length?`<div class="trace-flow-scroll"><div class="trace-route-flow" style="--trace-stops:${rows.length+1}"><article class="trace-stop trace-origin"><div class="trace-stop-symbol">${tower}</div><b>${esc(companion)}</b><small>Nadanie</small></article>${rows.map(r=>`<article class="trace-stop ${r.quality?.tone||'muted'}" title="${esc(r.ambiguous?'Hash pasuje do: '+r.candidates.join(', '):r.hash?'Identyfikator hopa: '+r.hash:'Odbiornik końcowy')}"><div class="trace-stop-symbol">${tower}<span>${r.index+1}</span></div><b>${esc(r.name)}</b><small class="trace-direction">${esc(r.direction)}</small><div class="trace-stop-reading">${bars(r)}<strong>${read(r.snr)} <em>dB</em></strong></div><small class="trace-quality-label">${esc(r.quality?.label||'Brak pomiaru SNR')}</small>${r.ambiguous?'<small class="trace-ambiguity">Niejednoznaczny skrót</small>':''}</article>`).join('')}</div></div><details class="trace-reading-details"><summary>Szczegóły odcinków i identyfikatory</summary><div class="trace-table-scroll"><table><thead><tr><th>Odcinek</th><th>Nadawca</th><th>Odbiorca</th><th>SNR</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.index+1}</td><td>${esc(r.from)}</td><td>${esc(r.name)}${r.hash?` <code>${esc(r.hash)}</code>`:''}</td><td class="${r.quality?.tone||'muted'}">${read(r.snr)} dB</td></tr>`).join('')}</tbody></table></div><p class="caption">SNR dotyczy odbioru na danym odcinku. Słupki są orientacyjne i zależą m.in. od SF. Nazwy dopasowano do hashy; niejednoznaczne skróty są oznaczone.</p></details>`:'<p class="muted">Radio nie zwróciło pomiarów poszczególnych odcinków.</p>'}</section>`);
 }
 async manualTrace(key,timeout){const entry=this.entry,plan=traceSequence(this.$('#trace-path').value,Number(this.$('#trace-width').value),this.$('#trace-return').checked),tag=crypto.getRandomValues(new Uint32Array(1))[0],started=performance.now();let unsub,timer,finish,done=false,unsubscribed=false;if(!plan.returnPath){await this.service('execute_command',{command:`send_trace 0 ${tag} ${plan.flags} ${plan.bytesHex}`,record_to_console:false},entry);return {trace:{mode:'oneway',requested_path:plan.roundtrip.join(' → '),accepted:true}};}const cleanup=()=>{if(unsub&&!unsubscribed){unsubscribed=true;unsub();}};
  const waiting=new Promise((resolve,reject)=>{finish=(error,payload)=>{if(done)return;done=true;clearTimeout(timer);cleanup();if(this.traceTask?.tag===tag)this.traceTask=null;if(error)reject(error);else resolve({trace:{...payload,hops:payload.path_len??payload.path?.length??0,round_trip_ms:Math.round(performance.now()-started),final_snr:payload.path?.at(-1)?.snr,requested_path:plan.roundtrip.join(' → '),outbound_count:plan.outbound.length,return_path:plan.returnPath,mode:'manual'}});};});waiting.catch(()=>{});this.traceTask={tag,cancel:()=>finish(Error('Badanie przerwane po zamknięciu panelu.'))};
  try{unsub=await this._hass.connection.subscribeEvents(event=>{const d=event.data||{};if(d.entry_id===entry&&['EventType.TRACE_DATA','TRACE_DATA'].includes(d.event_type)&&Number(d.payload?.tag)===tag)finish(null,d.payload);},'meshcore_raw_event');if(done){cleanup();return await waiting;}timer=setTimeout(()=>finish(Error('Timeout: brak odpowiedzi na zadaną trasę.')),timeout*1000);await Promise.race([this.service('execute_command',{command:`send_trace 0 ${tag} ${plan.flags} ${plan.bytesHex}`,record_to_console:false},entry),waiting.then(()=>null)]);return await waiting;}catch(error){finish(error);throw error;}finally{clearTimeout(timer);cleanup();if(this.traceTask?.tag===tag)this.traceTask=null;}
 }
 async runRPT(action,value='',key=this.rpt){
  if(this.busy||this.panelReloading)return;if(action==='neighbours'&&discoveryRemaining(this.neighborScans?.get(this.remoteKey(key))))return;const selected=this.repeaters().find(x=>x.id===key);
  if(!selected||(!selected.added&&action!=='add'&&!(action==='trace'&&this.$('#trace-mode')?.value==='manual'))){this.notice='Wybierz RPT dodany do companiona.';this.updateNotice();return;}
  if(!this._hass.user?.is_admin&&(action!=='trace'||this.$('#trace-mode')?.value==='manual')){this.notice='Ta akcja wymaga konta administratora HA.';this.updateNotice();return;}
  const entry=this.entry,remoteKey=`${entry}/${key}`,epoch=this.epoch,label=action==='login'?'Logowanie (hasło ukryte)':action==='console'?`Polecenie: ${value}`:action;
  if(action==='discover_neighbours'){this.neighborScans??=new Map();this.neighborScans.set(remoteKey,{entry,key,until:Date.now()+60000,confirmed:false,sending:true});this.resumeDiscoveryTimer();}
  this.busy=true;this.setRPTFeedback(remoteKey,'pending',action==='status'?'Odczytywanie statusu…':action==='telemetry'?'Pobieranie telemetrii…':'Wykonywanie zapytania…',action);if(action==='trace')this.html('#trace-result','<p class="trace-pending">Badanie w toku — oczekiwanie na odpowiedź radia…</p>');this.notice=`${selected.name}: ${action==='login'?'logowanie':action}…`;this.updateNotice();
  try{
   const timeout=Number(this.$('#trace-timeout')?.value||15);if(action==='trace'&&(!Number.isFinite(timeout)||timeout<5||timeout>60))throw Error('Timeout musi wynosić od 5 do 60 sekund.');
   const response=action==='trace'?(this.$('#trace-mode')?.value==='manual'?await this.manualTrace(key,timeout):await this.service('trace',{pubkey_prefix:key,timeout},entry)):await this.service('execute_command',{command:command(action,key,value),record_to_console:false},entry);
   if(action==='discover_neighbours'){const scan=this.neighborScans.get(remoteKey);scan.sending=false;if(scan.error)throw Error(scan.error);if(!scan.confirmed)scan.until=Date.now()+60000;this.resumeDiscoveryTimer();}
   if(action==='neighbours'){const data=neighborData(response);if(!data)throw Error('Brak listy sąsiadów w odpowiedzi RPT. Sprawdź uprawnienia, firmware i konsolę.');this.neighbors??=new Map();this.neighbors.set(remoteKey,data);this.neighborScans?.delete(remoteKey);}
   if(['status','telemetry','basic'].includes(action)&&Object.hasOwn(response,'result')&&response.result==null)throw Error('RPT nie zwrócił odpowiedzi na zapytanie.');
   const output=action==='login'?'Żądanie logowania zakończone. Uprawnienia potwierdź odczytem statusu.':JSON.stringify(response,null,2);
   this.setRPTFeedback(remoteKey,'success',action==='status'?'Status RPT odebrany.':action==='telemetry'?'Telemetria RPT odebrana.':action==='trace'?(response.trace?.mode==='oneway'?'Próba jednokierunkowa przekazana do radia.':'Pomiar trasy odebrany.'):'Zapytanie zakończone.',action);
   this.results.set(remoteKey,{success:['status','telemetry','neighbours','basic','trace'].includes(action),at:Date.now(),text:output});this.log(remoteKey,label,output);
   if(action==='trace'){this.traces??=new Map();this.traces.set(remoteKey,{...response,at:Date.now()});}
   if(epoch===this.epoch&&entry===this.entry){this.notice=`${selected.name}: ${['console','advert_local','advert_flood','discover_neighbours'].includes(action)?'radio przyjęło polecenie; odpowiedzi szukaj w konsoli':action==='add'?'dodano do radia; włącz śledzenie w konfiguracji integracji':'zapytanie zakończone'}`;if(action==='console'&&remoteKey===this.remoteKey()&&this.$('#command'))this.$('#command').value='';if(action==='add')await this.refreshData();this.updateRPT();this.renderTargets();if(action==='trace'&&remoteKey===this.remoteKey()&&this.$('#trace-dialog')?.open)requestAnimationFrame(()=>this.$('#trace-result')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));}
  }catch(e){const text=action==='login'?'Nie udało się zalogować. Sprawdź hasło, trasę i uprawnienia.':String(e.message||e);if(action==='trace'){this.traces??=new Map();this.traces.set(remoteKey,{error:text,at:Date.now()});this.renderTraceResult();}if(action==='discover_neighbours'){const scan=this.neighborScans?.get(remoteKey);if(scan){scan.error=text;scan.until=0;scan.sending=false;}}this.setRPTFeedback(remoteKey,'error',text,action);this.log(remoteKey,label,'Błąd: '+text);if(epoch===this.epoch&&entry===this.entry){this.notice=`Błąd zapytania do ${selected.name}: ${text}`;this.updateConsole();}}
  finally{this.busy=false;if(epoch===this.epoch)this.updateNotice();}
 }
 log(key,label,text){this.logs.set(key,[...(this.logs.get(key)||[]),{at:Date.now(),label,text}].slice(-20));}
 updateConsole(){const output=this.$('#console-output');if(!output)return;const key=this.remoteKey(),logs=this.logs.get(key),replies=this.replies.get(key);if(output.consoleKey===key&&output.consoleLogs===logs&&output.consoleReplies===replies)return;output.consoleKey=key;output.consoleLogs=logs;output.consoleReplies=replies;const near=output.scrollHeight-output.scrollTop-output.clientHeight<50;const rows=[...(logs||[]).map(c=>({at:c.at,html:`<b>&gt; ${esc(c.label)}</b><pre>${esc(c.text)}</pre>`})),...(replies||[]).map(d=>({at:+new Date(d.timestamp),html:`<b>← Odpowiedź RPT</b><pre>${esc(d.message)}</pre>`}))].sort((a,b)=>a.at-b.at);output.innerHTML=rows.map(r=>`<div><small>${esc(time(new Date(r.at)))}</small>${r.html}</div>`).join('')||'<p class="muted">Historia wybranego RPT w bieżącej sesji.</p>';if(near)output.scrollTop=output.scrollHeight;}

}
const contentTag=`meshcore-content-${assetVersion.replace(/[^a-z0-9-]/gi,'-').toLowerCase()}`;
if(!customElements.get(contentTag))customElements.define(contentTag,MeshcoreDashboard);
export function createMeshcoreDashboard(config,styles,onRefresh,state){
 const element=document.createElement(contentTag);element.styles=styles;element.onRefresh=onRefresh;element.setConfig(config);element.restoreState(state);
 return {element,setHass:hass=>{element.hass=hass;},setLoading:(loading,message)=>element.setLoading(loading,message),exportState:()=>element.exportState()};
}
