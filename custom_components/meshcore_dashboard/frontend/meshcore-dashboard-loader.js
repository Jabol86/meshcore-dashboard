// Stały module_url dla panel_custom. Odśwież panel pobiera cały zestaw modułów i CSS.
let version=new URL(import.meta.url).searchParams.get('v')||'1.7.15';
let refreshSequence=0;
class MeshcoreLoader extends HTMLElement {
 #config;#hass;#app;#panel;#panelSignature;#narrow=false;#loading=false;#request=0;#status=document.createElement('p');
 constructor(){super();this.#status.setAttribute('role','status');this.#status.style.cssText='margin:16px;color:var(--primary-text-color);font:14px system-ui';}
 setConfig(config){
  if(!['overview','channels','direct','rpt'].includes(config.view||'overview'))throw Error('MeshCore: nieznany widok.');
  for(const field of ['entities','rpt_entities'])if(config[field]&& (typeof config[field]!=='object'||Array.isArray(config[field])))throw Error(`MeshCore: ${field} musi być mapą encji.`);
  if(config.channels&&(!Array.isArray(config.channels)||config.channels.some(x=>!Number.isInteger(x)||x<0||x>255)))throw Error('channels: lista indeksów 0–255.');
  this.#config={...config,view:config.view||'overview'};this.#request++;this.#app=undefined;
  this.replaceChildren(this.#status);this.#mount();
 }
 set hass(hass){this.#hass=hass;this.#app?.setHass(hass);}
 set panel(panel){this.#panel=panel;const config=panel?.config||{};const signature=JSON.stringify(config);if(signature!==this.#panelSignature){this.#panelSignature=signature;this.setConfig({...config,panel_mode:true});}}
 set narrow(value){this.#narrow=Boolean(value);this.#app?.element.toggleAttribute('narrow',this.#narrow);}
 // Tylko do inspekcji i podglądu; HA używa standardowego set hass.
 get appElement(){return this.#app?.element;}
 connectedCallback(){if(!this.#config)this.setConfig({...this.#panel?.config,panel_mode:true});else this.#mount();}
 disconnectedCallback(){this.#request++;}
 getCardSize(){return 12;}
 async #mount(refresh=false){
  if(!this.isConnected||!this.#config||this.#loading||(this.#app&&!refresh))return;
  this.#loading=true;const request=this.#request,previous=this.#app;previous?.setLoading(true);
  this.#status.textContent='Ładowanie pulpitu MeshCore…';if(!previous)this.replaceChildren(this.#status);
  try{
   const requestedVersion=refresh?`${Date.now()}-${++refreshSequence}`:version;
   const appURL=new URL('./meshcore-dashboard.js',import.meta.url),cssURL=new URL('./meshcore-dashboard.css',import.meta.url);
   appURL.searchParams.set('version',requestedVersion);cssURL.searchParams.set('version',requestedVersion);
   const [module,styles]=await Promise.all([import(appURL.href),fetch(cssURL.href,{cache:'no-store'}).then(response=>{if(!response.ok)throw Error(`CSS: HTTP ${response.status}`);return response.text();})]);
   if(!this.isConnected||request!==this.#request)return;
   const app=module.createMeshcoreDashboard(this.#config,styles,()=>this.#mount(true),refresh?previous?.exportState():undefined);
   app.element.toggleAttribute('narrow',this.#narrow);app.setHass(this.#hass);if(refresh)version=requestedVersion;this.#app=app;this.replaceChildren(app.element);
  }catch(error){
   if(!this.isConnected||request!==this.#request)return;
   console.error('Pulpit MeshCore:',error);
   if(previous)previous.setLoading(false,'Błąd odświeżania. Zachowano działający panel. Sprawdź pliki JS i CSS, potem spróbuj ponownie.');
   else{
    this.#status.textContent='Nie udało się wczytać pulpitu MeshCore. Sprawdź pliki JS i CSS.';
    const retry=document.createElement('button');retry.textContent='Spróbuj ponownie';retry.addEventListener('click',()=>this.#mount(true));this.replaceChildren(this.#status,retry);
   }
  }finally{this.#loading=false;if(request!==this.#request)this.#mount();}
 }
}
if(!customElements.get('meshcore-dashboard-panel'))customElements.define('meshcore-dashboard-panel',MeshcoreLoader);
