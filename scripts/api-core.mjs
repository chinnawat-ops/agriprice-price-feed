import {createHash} from 'node:crypto';
export const SOURCE_URL='https://agriapi.nabc.go.th/home/price';
const BASE='https://agriapi.nabc.go.th/api/daily-prices/';
export const PRODUCTS=[['ข้าวเปลือกเจ้าหอมมะลิ 105','ข้าวเปลือก','บาท/ตัน'],['หัวมันสำปะหลังสด (แป้ง 25%)','มันสำปะหลังสด','บาท/กก.'],['ยางพาราแผ่นดิบ ชั้น 3','ยางพารา','บาท/กก.']];
export const thaiDay=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
const hash=s=>createHash('sha256').update(s).digest('hex');
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
export function convertRows(data,product,now=new Date()){
 const [name,crop,unit]=product;
 if(!Array.isArray(data)||!data.length)throw Error('EMPTY_PRODUCT');
 const rows=data.map(r=>{
  if(r.product_name!==name||r.unit!==unit||!validDate(r.data_date)||r.data_date>thaiDay(now)||typeof r.day_price!=='number'||!Number.isFinite(r.day_price)||r.day_price<=0||r.day_price>1000000||!/^\d+(\.\d{1,3})?$/.test(String(r.day_price))||!r.market_name?.trim()||!r.province?.trim())throw Error('INVALID_PRICE_ROW');
  return {id:'api-'+hash([name,r.market_name,r.province,r.data_date].join('|')).slice(0,40),crop,grade:name,market:r.market_name,province:r.province,amount:String(r.day_price),unit,priceDate:r.data_date,sourceName:'ศูนย์ข้อมูลเกษตรแห่งชาติ (NABC) / สำนักงานเศรษฐกิจการเกษตร',sourceUrl:SOURCE_URL,note:'ราคาอ้างอิงจากตลาดที่ NABC รายงาน ไม่ใช่ราคากลางรับประกันหรือราคารับซื้อทุกแห่ง',enabled:true,reviewedAt:''};
 });
 const latest=rows.map(r=>r.priceDate).sort().at(-1);
 const regional=['อุบลราชธานี','ศรีสะเกษ','ยโสธร','อำนาจเจริญ','ร้อยเอ็ด','สุรินทร์','บุรีรัมย์','นครราชสีมา'];
 const rank=r=>regional.includes(r.province)?regional.indexOf(r.province):99;
 return [...new Map(rows.filter(r=>r.priceDate===latest).sort((a,b)=>rank(a)-rank(b)||a.market.localeCompare(b.market,'th')).map(r=>[r.id,r])).values()].slice(0,12);
}
export async function fetchReport(fetcher=fetch,now=new Date()){
 async function get(path){
  const res=await fetcher(BASE+path,{headers:{Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(25000)});
  if(!res.ok){console.error('Source response',res.status,res.headers?.get('content-type'),(await res.text?.() || '').slice(0,500));throw Error('SOURCE_HTTP_'+res.status);}
  const text=await res.text();if(text.length>2000000)throw Error('SOURCE_TOO_LARGE');
  const json=JSON.parse(text);if(json.success!==true)throw Error('SOURCE_API_ERROR');return json;
 }
 const rows=[];
 for(const product of PRODUCTS){
  const records=[];let latest=null;
  for(let page=1;page<=5;page++){
   const result=await get('product?'+new URLSearchParams({product_name:product[0],page:String(page),limit:'100'}));
   if(!Array.isArray(result.data)||!result.data.length)throw Error('EMPTY_PRODUCT');
   const dates=result.data.map(r=>r.data_date);
   if(dates.some((d,i)=>!validDate(d)||(i>0&&d>dates[i-1]))||(latest&&dates[0]>latest))throw Error('UNEXPECTED_DATE_ORDER');
   latest??=dates[0];records.push(...result.data.filter(r=>r.data_date===latest));
   if(dates.at(-1)<latest||result.pagination?.total<=page*100)break;
   if(page===5)throw Error('PAGINATION_LIMIT');
  }
  rows.push(...convertRows(records,product,now));
 }
 const priceDate=rows.map(r=>r.priceDate).sort().at(-1),sourceHash=hash(JSON.stringify(rows));
 return {rows,priceDate,sourceHash,batchId:hash(priceDate+sourceHash)};
}
