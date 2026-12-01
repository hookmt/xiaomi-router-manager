const fs=require('fs');const vm=require('vm');const assert=require('node:assert/strict');const {webcrypto,createHash}=require('node:crypto');
const ctx={console,URL,URLSearchParams,TextEncoder,Uint8Array,crypto:webcrypto,btoa:x=>Buffer.from(x,'binary').toString('base64'),setTimeout,clearTimeout,localStorage:{getItem(){return null},removeItem(){}},window:{alert(){},confirm(){return true}},document:{addEventListener(){}}};
vm.createContext(ctx);
const source=fs.readFileSync(require('path').join(__dirname,'../mobile/www/app.js'),'utf8');
vm.runInContext(source+`\nglobalThis.hooks={state, getFeature, isLegacyRouter, natApi, natRequest, applyNatAfterAccepted, prepareNatEdit, resolveDdnsProviderId, ddnsEnabled, addDdnsService, ddnsSnapshotProvider, buildSnapshot, shaPasswordChange, backupDownloadPath, readablePortService, resolveRouterModel, renderServices, loadViewData, clearView(name){viewLoaded.delete(name)}, setRenderPortsStatus(fn){renderPortsStatus=fn}, setApi(fn){apiRequest=fn}, setServiceAction(fn){serviceAction=fn}};`,ctx,{filename:'app.js'});
const h=ctx.hooks;const models=['RA72','R3600','RA82','RB01','RC06','RN02'];let checks=0;
function ok(condition,message){assert.ok(condition,message);checks++}
async function main(){
 for (const model of models) {
  const legacy=!['RC06','RN02'].includes(model);
  h.state.connected=true;h.state.stok='valid_token';h.state.natNamespace=null;h.state.initInfo={hardware:model,...(legacy?{}:{features:{wifi:{mlo:'1'}}})};
  ok(h.resolveRouterModel(h.state.initInfo).includes(legacy?'AX':'BE'),`model ${model}`);
  ok(h.isLegacyRouter()===legacy,`mode ${model}`);
  ok(h.getFeature('wifi','mlo','0')===(legacy?'0':'1'),`mlo ${model}`);
  for(const [provider,legacyId,modernId] of [['no-ip.com',1,2],['oray.com',2,1],['3322.org',3,3],['dyndns.com',4,9]]){
   let calls=[];h.setApi(async (...args)=>{calls.push(args);return {code:0}});
   await h.addDdnsService({enabled:'1',domain:'x.example.com',username:'demo',password:'demo'},provider);
   const [endpoint,method,payload]=calls[0];
   if(legacy){const q=new URLSearchParams(endpoint.split('?')[1]);ok(endpoint.startsWith('xqnetwork/add_server?')&&q.get('id')===String(legacyId)&&q.get('domain')==='x.example.com'&&!q.has('hostname')&&!q.has('servername'),`${model} legacy ${provider}`)}
   else ok(endpoint==='xqnetwork/ddns_add'&&method==='POST'&&payload.id===String(modernId),`${model} modern ${provider}`);
  }
  let calls=[];h.setApi(async endpoint=>{calls.push(endpoint);return calls.length===1?{code:404}:{code:0,list:[]}});
  const fallback=await h.natApi('portforward?ftype=1','GET',null,true);
  ok(fallback.code===0&&calls.length===2&&calls[0].startsWith(legacy?'xqnetwork/':'xqsystem/'),`${model} nat fallback`);
  calls=[];h.state.natNamespace=null;h.setApi(async endpoint=>{calls.push(endpoint);throw Error('timeout')});
  await assert.rejects(h.natApi('add_redirect','POST',{sport:10},false));ok(calls.length===1,`${model} no retry`);
  calls=[];h.setApi(async (endpoint)=>{calls.push(endpoint);if(endpoint.includes('portforward'))return {code:0,list:[]};if(endpoint.includes('get_ps_service')){const name=new URLSearchParams(endpoint.split('?')[1]).get('service');return {code:0,[name]:{enable:0}}}if(endpoint.endsWith('/dmz')||endpoint.endsWith('/upnp'))return {code:0,status:0};return {code:0}});
  const snap=await h.buildSnapshot();
  ok(Array.isArray(snap.port_forward.single)&&Array.isArray(snap.port_forward.range)&&!snap.errors.some(x=>x.startsWith('port_forward')),`${model} snapshot`);
  ok(calls.some(x=>x.startsWith((legacy?'xqnetwork':'xqsystem')+'/portforward')),`${model} snapshot namespace`);
  ok(calls.includes('xqsystem/upnp'),`${model} UPnP namespace`);
  ok(calls.some(x=>x.includes('get_hostap_mlo'))===!legacy,`${model} snapshot mlo`);
  h.state.initInfo.newEncryptMode=legacy?0:1;h.state.deviceId='00:11:22:33:44:55';h.setApi(async endpoint=>({code:0,hardware:model,newEncryptMode:legacy?0:1,id:'00:11:22:33:44:55'}));const pack=await h.shaPasswordChange('old-test','new-test');const alg=legacy?'sha1':'sha256';const hash=x=>createHash(alg).update(x).digest('hex');ok(pack.oldPwd===hash(pack.nonce+hash('old-test'+'a2ffa5c9be07488bbb04a3a47d3c5f6a')),`${model} password hash`);
 }
 for(const val of [0,'0'])ok(h.ddnsEnabled({enabled:val})===0,'disabled');
 for(const val of [1,'1'])ok(h.ddnsEnabled({enabled:val})===1,'enabled');
 for(const val of [undefined,null,'unknown',false])ok(h.ddnsEnabled({enabled:val})===null,'unknown is not disabled');
 ok(h.ddnsSnapshotProvider({id:1},{init_info:{}})===null,'legacy id is not provider identity');
 ok(h.ddnsSnapshotProvider({id:1},{init_info:{features:{}}})===null,'modern id is not provider identity');
 h.state.initInfo={hardware:'RC06',features:{}};let cross=[];h.setApi(async (...args)=>{cross.push(args);return {code:0}});
 await h.addDdnsService({enabled:1,domain:'x.example.com',username:'demo',password:'demo'},h.ddnsSnapshotProvider({id:1,servicename:'no-ip.com'},{init_info:{}}));
 ok(cross[0][2].id==='2','legacy No-IP 1 -> modern No-IP 2');
 h.state.initInfo={hardware:'RA72'};cross=[];h.setApi(async (...args)=>{cross.push(args);return {code:0}});
 await h.addDdnsService({enabled:1,domain:'x.example.com',username:'demo',password:'demo'},h.ddnsSnapshotProvider({id:1,servicename:'oray.com'},{init_info:{features:{}}}));
 ok(new URLSearchParams(cross[0][0].split('?')[1]).get('id')==='2','modern Oray 1 -> legacy Oray 2');
 ok(h.ddnsSnapshotProvider({id:1},{})===null,'unknown snapshot provenance must not guess provider');
 ok(h.ddnsSnapshotProvider({id:1,servicename:'unknown.example'})===null,'unrecognized name is not provider identity');
 ok(h.ddnsSnapshotProvider({id:1,service:'1'})===null,'numeric service is not provider identity');
 let initCalls=[];h.state.initInfo={hardware:'RC06',newEncryptMode:1};
 h.setApi(async endpoint=>{initCalls.push(endpoint);throw Error('offline')});
 await assert.rejects(h.shaPasswordChange('old-test','new-test'));checks++;
 ok(initCalls.length===1&&initCalls[0]==='xqsystem/init_info','failed init blocks password packet');
 h.setApi(async()=>({code:0,newEncryptMode:'invalid'}));
 await assert.rejects(h.shaPasswordChange('old-test','new-test'));checks++;
 let missingModeCalls=[];
 h.setApi(async endpoint=>{missingModeCalls.push(endpoint);return {code:0,id:'00:11:22:33:44:55'}});
 await assert.rejects(h.shaPasswordChange('old-test','new-test'));checks++;
 ok(missingModeCalls.length===1 && missingModeCalls[0]==='xqsystem/init_info','missing mode blocks password packet');
 h.setApi(async()=>({code:0,newEncryptMode:0,id:'00:11:22:33:44:55'}));
 const legacyPack=await h.shaPasswordChange('old-test','new-test');
 const sha1=x=>createHash('sha1').update(x).digest('hex');
 ok(legacyPack.oldPwd===sha1(legacyPack.nonce+sha1('old-test'+'a2ffa5c9be07488bbb04a3a47d3c5f6a')),'explicit mode 0 uses legacy SHA-1');
 h.state.natNamespace='xqnetwork';let applyCalls=[];
 h.setApi(async endpoint=>{applyCalls.push(endpoint);if(endpoint.includes('add_redirect'))return {code:0};throw Error('timeout')});
 await h.natRequest('xqsystem/add_redirect',{sport:10});
 await assert.rejects(h.applyNatAfterAccepted(),e=>e.message.includes('Router przyjął zmianę')&&e.message.includes('mogła już zostać zmieniona'));checks++;
 ok(applyCalls.length===2&&applyCalls[1]==='xqnetwork/redirect_apply','accepted NAT then timeout causes no retry');
 applyCalls=[];h.setApi(async endpoint=>{applyCalls.push(endpoint);return {code:404}});
 await assert.rejects(h.applyNatAfterAccepted());checks++;
 ok(applyCalls.length===1,'404 during NAT apply is not retried on another namespace');

 ok(h.resolveDdnsProviderId('cloudflare.com',true)===null,'unsupported legacy provider');
 ok(h.backupDownloadPath({code:0,url:'192.0.2.1/download/test.tar.gz'},'192.0.2.1','valid_token')==='/download/test.tar.gz','backup host/path');
 ok(h.backupDownloadPath({code:0,url:'/download/test.tar.gz'},'192.0.2.1','valid_token')==='/download/test.tar.gz','backup relative');
 ok(h.backupDownloadPath({code:0,file:'test.tar.gz'},'192.0.2.1','valid_token').includes('c_download/test.tar.gz'),'backup modern');
 assert.throws(()=>h.backupDownloadPath({code:0,url:'http://evil.example/download/test.tar.gz'},'192.0.2.1','valid_token'));checks++;
 assert.throws(()=>h.backupDownloadPath({code:0,url:'/download/../secrets'},'192.0.2.1','valid_token'));checks++;
 for(const bad of [{},{enable:null},{enable:'unknown'},{enable:1}])ok(!h.readablePortService('lag',bad),'invalid lag blocked');
 ok(!h.readablePortService('lag',{enable:'0'}),'disabled lag without its saved port/mode cannot be safely changed');
 ok(h.readablePortService('lag',{enable:'0',ports:'1 2',mode:'2'}),'disabled lag complete');
 ok(h.readablePortService('lag',{enable:'1',ports:'1 2',mode:'2'}),'enabled lag complete');
 ok(!h.readablePortService('multiwan',{enable:1,port_map:[],policy:{mode:1}}),'incomplete WAN blocked');
 ok(h.readablePortService('multiwan',{enable:1,port_map:[{name:'WAN2',port:'4'}],policy:{mode:1}}),'complete WAN accepted');
 const payload={sport:100,dport:200,proto:1};ok(h.prepareNatEdit({sport:100,proto:1},payload,false).force===1,'NAT edit uses force');
 assert.throws(()=>h.prepareNatEdit({sport:100,proto:1},{sport:101,dport:200,proto:1},false));checks++;
 const nodes=new Map();
 function element(id=''){return {id,children:[],textContent:'',disabled:false,hidden:false,value:'',checked:false,options:[],selectedOptions:[],append(...items){this.children.push(...items)},replaceChildren(){this.children=[]}}}
 ctx.document.getElementById=id=>{if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id)};
 ctx.document.createElement=()=>element();
 const select=ctx.document.getElementById('ddns-provider');select.options=[{value:'no-ip.com'},{value:'cloudflare.com'},{value:'dyndns.com'}];select.selectedOptions=[select.options[0]];
 h.state.lang='en';h.state.initInfo={hardware:'RA72'};
 h.state.serviceSnapshot={ddns:{code:0,list:[{id:2,servicename:'oray.com',enabled:'0',domain:'test.example.com'},{id:1,servicename:'no-ip.com',domain:'second.example.com'}]},vpn:{code:0,list:[]},status:{code:0,status:3},smart:{code:0,enable:0}};
 const actions=[];h.setServiceAction((...args)=>{actions.push(args)});h.renderServices();
 const rows=nodes.get('ddns-list').children;ok(rows.length===2,'DDNS rows displayed');
 ok(rows[0].children[0].textContent.includes('oray.com')&&rows[0].children[0].textContent.includes('disabled'),'legacy DDNS rendered by servicename/enabled');
 ok(rows[0].children[1].textContent==='Enable','legacy disabled switch label');rows[0].children[1].onclick();
 ok(actions[0][0]==='xqnetwork/server_switch?id=2&on=1','legacy switch contract');
 ok(rows[1].children[0].textContent.includes('unknown')&&rows[1].children.length===3,'unknown state has no toggle');
 ok(select.options[1].disabled && select.options[1].hidden,'unsupported provider disabled in legacy UI');
 ctx.document.querySelectorAll=()=>[];h.setRenderPortsStatus(()=>{});
 h.state.connected=true;h.state.portServices={lag:{enable:1,ports:'1 2',mode:2}};h.clearView('ports');
 h.setApi(async()=>{throw Error('offline')});await h.loadViewData('ports');
 for(const name of ['lag','dualwan','iptv','game']){
  const toggle=nodes.get(`${name}-enabled-chk`);ok(toggle.disabled&&toggle.indeterminate&&!toggle.checked,`${name} unknown state blocked`);
  ok(nodes.get(`btn-save-${name}`).disabled,`${name} cannot be saved`);
 }
 h.clearView('ports');h.setApi(async endpoint=>endpoint.endsWith('service=lag')?{code:0,lag:{enable:'1',ports:'1 2',mode:'2'}}:{code:0});await h.loadViewData('ports');
 ok(!nodes.get('lag-enabled-chk').disabled&&nodes.get('lag-enabled-chk').checked,'valid LAG read enables controls');
 ok(nodes.get('dualwan-enabled-chk').disabled&&nodes.get('dualwan-enabled-chk').indeterminate,'missing WAN remains unknown');
 h.state.initInfo={hardware:'RA72'};h.state.natNamespace=null;h.setApi(async endpoint=>{
  if(endpoint.includes('portforward?ftype=1'))throw Error('offline');
  if(endpoint.includes('portforward?ftype=2'))return {code:0,list:[]};
  if(endpoint.includes('get_ps_service'))return {code:0};
  if(endpoint.endsWith('/dmz')||endpoint.endsWith('/upnp'))return {code:0,status:0};
  return {code:0};
 });
 const partial=await h.buildSnapshot();
 ok(partial.port_forward.single===null&&partial.errors.includes('port_forward_single'),'snapshot preserves failed NAT read');
 ok(Array.isArray(partial.port_forward.range),'snapshot preserves successful NAT read');
 let ddnsWrites=0;h.setApi(async()=>{ddnsWrites++;throw Error('timeout')});
 await assert.rejects(h.addDdnsService({enabled:1,domain:'x.example.com',username:'demo',password:'demo'},'no-ip.com'));
 ok(ddnsWrites===1,'legacy DDNS write is never repeated on timeout');

 console.log(`${checks} assertions passed; 6 simulated models. No router was contacted.`);
}
main().catch(e=>{console.error(e);process.exitCode=1});
