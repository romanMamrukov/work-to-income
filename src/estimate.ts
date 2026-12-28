import { addDays, calculateInvoice, createId, isoDate, partyFromClient, partyFromSettings, roundMoney } from './domain';
import type { AppState, Invoice, InvoiceLine, WorkItem } from './domain';
export const sectors = ['IT & computers','Electronics & phones','Automotive','Office & network','Electrical','General repair'] as const;
export type Sector = typeof sectors[number];
export type Offer = { id:string; supplier:string; sku:string; name:string; unit:string; price:number; stock:number; asOf:string };
export type Material = { id:string; name:string; sku:string; qty:number; unit:string; cost:number|null; markup:number; supplier:string; asOf:string; confirmed:boolean };
export type Operation = { id:string; title:string; minutes:number; rate:number; source:string; confirmed:boolean; materials:Material[] };
export type Estimate = { id:string; number:string; clientId:string; asset:string; request:string; sector:Sector; operations:Operation[]; tax:number; createdAt:string; validUntil:string; approvedAt:string|null; workIds:string[] };
type Template = { sector:Sector; title:string; keys:string[]; minutes:number; materials:string[] };
export const templates:Template[] = [
 {sector:'IT & computers',title:'Replace SSD',keys:['ssd','solid state','ссд'],minutes:60,materials:['Compatible SSD','Mounting adapter if required']},
 {sector:'IT & computers',title:'Install operating system and drivers',keys:['windows','operating system','операцион'],minutes:120,materials:[]},
 {sector:'IT & computers',title:'Clean internal cooling system',keys:['clean','cooling','чистк','перегрев'],minutes:60,materials:['Thermal compound']},
 {sector:'IT & computers',title:'Replace RAM',keys:['ram','memory','оператив'],minutes:30,materials:['Compatible RAM module']},
 {sector:'IT & computers',title:'Data migration',keys:['migration','transfer','перенос'],minutes:90,materials:[]},
 {sector:'Electronics & phones',title:'Replace display assembly',keys:['display','screen','экран','дисплей'],minutes:90,materials:['Compatible display assembly','Adhesive kit']},
 {sector:'Electronics & phones',title:'Replace battery',keys:['battery','аккумулятор'],minutes:60,materials:['Compatible battery','Adhesive kit']},
 {sector:'Automotive',title:'Replace front brake discs and pads',keys:['brake','тормоз'],minutes:120,materials:['Compatible front brake discs','Compatible front brake pad set','Fitting kit']},
 {sector:'Automotive',title:'Engine oil service',keys:['oil','масл'],minutes:45,materials:['Engine oil to manufacturer specification','Oil filter','Drain plug seal']},
 {sector:'Automotive',title:'Suspension inspection',keys:['suspension','подвес','ходов'],minutes:45,materials:[]},
 {sector:'Office & network',title:'Configure router and network',keys:['router','network','маршрутизатор','сет'],minutes:90,materials:['Compatible router','Patch cables']},
 {sector:'Office & network',title:'Install office workstation',keys:['workstation','office','офис'],minutes:90,materials:['Workstation','Required cables']},
 {sector:'Office & network',title:'Rack equipment installation',keys:['rack','server','сервер'],minutes:120,materials:['Rack mounting kit','Power and network cables']},
 {sector:'Electrical',title:'Site inspection and scope verification',keys:['cable','wiring','socket','электр','провод','розет'],minutes:60,materials:[]},
 {sector:'General repair',title:'Inspection and diagnosis',keys:['diagnos','inspect','диагност','ремонт'],minutes:45,materials:[]}
];
export const blankMaterial = (name='',markup=25):Material=>({id:createId('mat'),name,sku:'',qty:1,unit:'pcs',cost:null,markup,supplier:'',asOf:'',confirmed:false});
export const blankOperation = (rate:number,title=''):Operation=>({id:createId('op'),title,minutes:0,rate,source:'Manual / unverified',confirmed:false,materials:[]});
export function suggestOperations(sector:Sector,request:string,rate:number):Operation[]{
 const query=request.toLowerCase();
 const found=templates.filter(t=>t.sector===sector&&t.keys.some(k=>query.includes(k)));
 return found.length?found.map(t=>({...blankOperation(rate,t.title),minutes:t.minutes,source:'Planning template — not an OEM norm',materials:t.materials.map(n=>blankMaterial(n))})): [blankOperation(rate,request.trim()||'Inspection and scope confirmation')];
}
const validNum=(n:unknown,min=0)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=1e9;
export function validateEstimate(e:Estimate):string[]{
 const errors:string[]=[];
 if(!e.clientId||!e.asset.trim()||!e.request.trim()||!e.operations.length) errors.push('Client, asset, request and operations are required.');
 if(!validNum(e.tax)||e.tax>100||!e.validUntil||e.validUntil<isoDate())errors.push('Valid expiry date and tax rate required.');
 for(const o of e.operations){
 if(!o.title.trim()||!o.source.trim()||!validNum(o.minutes,1)||!validNum(o.rate)||!o.confirmed)errors.push('Confirm operation scope, time and rate: '+o.title);
 for(const m of o.materials){if(!m.name.trim()||!m.unit.trim()||!validNum(m.qty,0.000001)||m.cost===null||!validNum(m.cost)||!validNum(m.markup)||!m.confirmed||!m.supplier.trim()||!m.asOf||m.asOf>isoDate())errors.push('Confirm quantity, compatibility, cost and price source: '+m.name);}
 }
 return errors;
}
export function estimateLines(e:Estimate,work?:WorkItem[]):InvoiceLine[]{
 return e.operations.flatMap((o,i)=>{
 const w=work?.find(w=>w.id===e.workIds[i]);
 const hrs=w?w.minutes/60:o.minutes/60;
 const lines:InvoiceLine[]=[{id:o.id,description:o.title+(w?.completedAt?' · '+w.completedAt.slice(0,10):'')+(w?.comment?' — '+w.comment:''),quantity:hrs,unit:'hours',rate:o.rate,amount:0,...(w?{workItemId:w.id}:{})}];
 return lines.concat(o.materials.filter(m=>m.cost!==null).map(m=>({id:m.id,description:[m.name,m.sku,m.unit==='pcs'?'':m.unit].filter(Boolean).join(' · '),quantity:m.qty,unit:m.unit==='pcs'?'items':m.unit,rate:roundMoney(m.cost!*(1+m.markup/100)),amount:0})));
 });
}
export function estimateTotals(e:Estimate){const missing=e.operations.flatMap(o=>o.materials).filter(m=>m.cost===null).length;return {...calculateInvoice(estimateLines(e),e.tax),missing,minutes:e.operations.reduce((s,o)=>s+o.minutes,0),materialCost:roundMoney(e.operations.flatMap(o=>o.materials).reduce((s,m)=>s+(m.cost??0)*m.qty,0))};}
export function approveEstimate(s:AppState,id:string):AppState{
 const e=s.estimates.find(x=>x.id===id);if(!e||e.approvedAt||validateEstimate(e).length||!s.clients.some(c=>c.id===e.clientId))return s;
 const jobs:WorkItem[]=e.operations.map(o=>({id:createId('work'),clientId:e.clientId,title:o.title,description:e.asset+' · '+e.number,comment:'',status:'planned',rate:o.rate,minutes:0,estimatedMinutes:o.minutes,estimateId:e.id,startedAt:null,invoiceId:null,createdAt:new Date().toISOString()}));
 return {...s,workItems:[...jobs,...s.workItems],estimates:s.estimates.map(x=>x.id===id?{...x,approvedAt:new Date().toISOString(),workIds:jobs.map(w=>w.id)}:x)};
}
export function completedEstimateWork(s:AppState,e:Estimate){const jobs=e.workIds.map(id=>s.workItems.find(w=>w.id===id));return e.approvedAt&&jobs.length===e.operations.length&&jobs.every(w=>w?.status==='done'&&w.minutes>0&&!w.invoiceId)?jobs as WorkItem[]:null;}
export function makeEstimateDocument(s:AppState,e:Estimate,actual=false):Invoice{
 const client=s.clients.find(c=>c.id===e.clientId);if(!client)throw Error('Client missing');
 const jobs=actual?completedEstimateWork(s,e):undefined;
 if(actual&&!jobs)throw Error('Complete and log all work first');
 const totals=calculateInvoice(estimateLines(e,jobs||undefined),e.tax);
 return {id:createId('invoice'),number:actual?s.settings.invoicePrefix+'-'+String(s.settings.nextInvoiceNumber).padStart(4,'0'):e.number,clientId:client.id,issueDate:isoDate(),dueDate:actual?addDays(isoDate(),s.settings.paymentTermsDays):e.validUntil,status:'draft',currency:s.settings.currency,seller:partyFromSettings(s.settings),buyer:partyFromClient(client),...totals,taxRate:e.tax,paidAt:null,notes:e.asset+' · '+(actual?'From estimate '+e.number:'Provisional estimate; subject to inspection and price availability.'),createdAt:new Date().toISOString(),...(actual?{estimateId:e.id}:{})};
}
export function invoiceEstimate(s:AppState,id:string):AppState{
 const e=s.estimates.find(x=>x.id===id);if(!e||!completedEstimateWork(s,e)||s.invoices.some(i=>i.estimateId===id))return s;
 const invoice=makeEstimateDocument(s,e,true);
 if(s.invoices.some(i=>i.number===invoice.number))throw Error('Invoice number already exists; adjust numbering in Settings.');
 return {...s,invoices:[invoice,...s.invoices],settings:{...s.settings,nextInvoiceNumber:s.settings.nextInvoiceNumber+1},workItems:s.workItems.map(w=>e.workIds.includes(w.id)?{...w,invoiceId:invoice.id,status:'invoiced'}:w)};
}
export function parseOffers(csv:string):Offer[]{
 // RFC 4180 quoted fields incl. escaped quotes and newline.
 const rows:string[][]=[];let row:string[]=[],field='',quoted=false;
 const push=()=>{row.push(field);field='';};const end=()=>{push();if(row.some(x=>x.trim()))rows.push(row);row=[];};
 for(let i=0;i<csv.length;i++){const c=csv[i];if(c==='"'){if(quoted&&csv[i+1]==='"'){field+='"';i++;}else if(quoted||!field)quoted=!quoted;else throw Error('Invalid quote');}else if(!quoted&&c===',')push();else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&csv[i+1]==='\n')i++;end();}else field+=c;}
 if(quoted)throw Error('Unclosed quote');end();
 const headers=['supplier','sku','name','unit','price','stock','asOf'];
 if(rows.shift()?.map(x=>x.trim().replace(/^\uFEFF/,'')).join(',')!==headers.join(','))throw Error('Expected supplier,sku,name,unit,price,stock,asOf');
 if(rows.length>20000)throw Error('Maximum 20,000 rows per import');
 return rows.map((r,i)=>{const [supplier,sku,name,unit,p,st,asOf]=r.map(x=>x.trim());const price=Number(p),stock=Number(st);if(r.length!==7||!supplier||!sku||!name||!unit||!p||!st||!validNum(price)||!validNum(stock)||!/^\d{4}-\d{2}-\d{2}$/.test(asOf)||Number.isNaN(Date.parse(asOf))||asOf>isoDate())throw Error('Invalid price row '+(i+2));return {id:createId('offer'),supplier,sku,name,unit,price,stock,asOf};});
}
export function matchingOffers(offers:Offer[],sku:string,qty:number){return offers.filter(o=>sku.trim()&&o.sku.toLowerCase()===sku.trim().toLowerCase()&&o.stock>=qty).sort((a,b)=>a.price-b.price||b.asOf.localeCompare(a.asOf));}

export function applyCatalogPrices(e:Estimate,offers:Offer[]):Estimate{
 return {...e,operations:e.operations.map(o=>({...o,materials:o.materials.map(m=>{
 const best=matchingOffers(offers,m.sku,m.qty).find(x=>x.unit.toLowerCase()===m.unit.toLowerCase());
 if(!best)return m;
 if(best.price===m.cost&&best.asOf===m.asOf&&best.supplier===m.supplier)return m;
 return {...m,cost:best.price,supplier:best.supplier,asOf:best.asOf,confirmed:false};
 })}))};
}
export function suggestWithHistory(sector:Sector,request:string,rate:number,state:AppState):Operation[]{
 return suggestOperations(sector,request,rate).map(o=>{
 const values=state.workItems.filter(w=>w.title===o.title&&w.estimateId&&state.estimates.some(e=>e.id===w.estimateId&&e.sector===sector)&&(w.status==='done'||w.status==='invoiced')&&w.minutes>0).map(w=>w.minutes).sort((a,b)=>a-b);
 if(values.length<3)return o;
 const i=Math.floor(values.length/2);
 return {...o,minutes: Math.round(values.length%2?values[i]:(values[i-1]+values[i])/2),source:'Historical median — '+values.length+' completed operations; review conditions'};
 });
}
