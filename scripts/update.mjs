import {mkdir,writeFile,rename} from 'node:fs/promises';
import {fetchReport,SOURCE_URL,thaiDay} from './import-core.mjs';
await mkdir('data',{recursive:true});
const now=new Date();
try{
 const report=await fetchReport(fetch,now);
 const rows=report.rows.map(({reviewedAt,...row})=>({...row,note:'ข้อมูลอ้างอิงนำเข้าอัตโนมัติจาก NABC ไม่ใช่การรับรองโดยเจ้าหน้าที่ AgriPrice'}));
 const feed={version:1,reportDate:report.priceDate,checkedAt:now.toISOString(),checkedOn:thaiDay(now),mode:'automatic',sourceUrl:SOURCE_URL,sourceHash:report.sourceHash,batchId:report.batchId,rows};
 await writeFile('data/latest.json.tmp',JSON.stringify(feed,null,2)+'\n');
 await rename('data/latest.json.tmp','data/latest.json');
 await writeFile('data/status.json',JSON.stringify({status:'success',checkedAt:now.toISOString(),reportDate:report.priceDate,rowCount:rows.length},null,2)+'\n');
 console.log(`Updated ${rows.length} prices; report ${report.priceDate}; checked ${now.toISOString()}`);
}catch(error){
 const code=String(error.message).split(':')[0].slice(0,80);
 await writeFile('data/status.json',JSON.stringify({status:'error',checkedAt:now.toISOString(),message:code},null,2)+'\n');
 console.error('Import failed; previous price data preserved:',code);process.exitCode=1;
}
