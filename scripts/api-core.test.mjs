import test from 'node:test';
import assert from 'node:assert/strict';
import {convertRows,fetchReport,PRODUCTS} from './api-core.mjs';
const now=new Date('2026-11-30T00:00:00Z');
const row=(p=PRODUCTS[0])=>({product_name:p[0],unit:p[2],data_date:'2026-11-26',day_price:100,market_name:'ตลาดทดสอบ',province:'ศรีสะเกษ'});
test('preserves source date, grade, unit, and does not claim staff approval',()=>{const r=convertRows([row()],PRODUCTS[0],now)[0];assert.equal(r.priceDate,'2026-11-26');assert.equal(r.grade,PRODUCTS[0][0]);assert.equal(r.reviewedAt,'');});
test('rejects unexpected units, invalid dates, missing markets and invalid prices',()=>{for(const change of [{unit:'USD'},{data_date:'2027-01-01'},{data_date:'2026-02-30'},{market_name:''},{day_price:0},{day_price:NaN},{product_name:'unknown'}])assert.throws(()=>convertRows([{...row(),...change}],PRODUCTS[0],now));});
test('selects latest dates and deduplicates markets',()=>{assert.equal(convertRows([row(),row(),{...row(),data_date:'2026-11-25'}],PRODUCTS[0],now).length,1);});
test('handles all three products and source outages',async()=>{const mock=async url=>{const name=new URL(url).searchParams.get('product_name'),p=PRODUCTS.find(p=>p[0]===name);return {ok:true,text:async()=>JSON.stringify({success:true,data:[row(p)],pagination:{total:1}})}};assert.equal((await fetchReport(mock,now)).rows.length,3);await assert.rejects(fetchReport(async()=>({ok:false,status:403}),now),/SOURCE_HTTP_403/);});
