import {createHash} from 'node:crypto';
import {load} from 'cheerio';
export const SOURCE_URL='https://deeprice.nabc.go.th/report/daily';
export const SOURCE_NAME='ศูนย์สารสนเทศการเกษตร สศก. / ศูนย์ข้อมูลเกษตรแห่งชาติ (NABC)';
export const thaiDay=(now)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
const months=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
const digest=x=>createHash('sha256').update(x).digest('hex');
export function parseReport(html,now=new Date()){
 const $=load(html);$('script,style,noscript,head,button').remove();
 $('br').replaceWith(' ');$('p,div,section,article,h1,h2,h3,h4,td,tr,li').each((_,el)=>{$(el).append(' ');});
 let text=$('body').text().replace(/[๐-๙]/g,c=>String(c.charCodeAt(0)-3664)).replace(/\s+/g,' ').trim();
 if(!text.includes('ราคารับซื้อรายวันสินค้าเกษตรกรรม')||!text.includes('สำนักงานเศรษฐกิจการเกษตร'))throw Error('SOURCE_FORMAT: ไม่พบหัวรายงานทางการตามรูปแบบที่รองรับ');
 const dates=[...text.matchAll(/(?:ประจำวันที่|ราคาประจำวันที่)\s*(\d{1,2})\s+(\S+)\s+(\d{4})/g)].map(m=>{const month=months.indexOf(m[2])+1;const year=Number(m[3])>2400?Number(m[3])-543:Number(m[3]);return `${year}-${String(month).padStart(2,'0')}-${m[1].padStart(2,'0')}`;});
 if(!dates.length||new Set(dates).size!==1)throw Error('SOURCE_DATE: วันที่รายงานหายไปหรือไม่ตรงกัน');
 const priceDate=dates[0];if(!/^\d{4}-\d{2}-\d{2}$/.test(priceDate)||Number.isNaN(Date.parse(priceDate))||new Date(priceDate).toISOString().slice(0,10)!==priceDate||priceDate>thaiDay(now))throw Error('SOURCE_DATE: วันที่รายงานไม่ถูกต้องหรือเป็นวันอนาคต');
 const itemDates=new Map();
 text=text.replace(/📍\s*([^📍]{1,240}?)\s+จ\.\s*([^\s]+?)\s*ราคา\s*ณ\s*(\d{1,2})\s+(\S+)\s+(\d{4})/g,(_,market,province,day,month,year)=>{
 const y=Number(year)>2400?Number(year)-543:Number(year),m=months.indexOf(month)+1;
 const date=`${y}-${String(m).padStart(2,'0')}-${day.padStart(2,'0')}`;
 if(!m||Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date>priceDate)throw Error('SOURCE_ITEM_DATE: วันที่รายตลาดไม่ถูกต้อง');
 itemDates.set(market.trim()+'|'+province,date);return `📍 ${market} จ.${province} `;
 });
 if(/ราคา\s*ณ/.test(text))throw Error('SOURCE_ITEM_DATE: อ่านวันที่รายตลาดไม่ครบ');
 // Fail closed if item structure differs; never infer price from an unrelated number.
 const rubberHeading=$('h3').toArray().find(el=>/^ยางพารา(?:\s|$)/.test($(el).text().trim()));
 const headings=$('h3').toArray();const nextHeading=rubberHeading?headings[headings.indexOf(rubberHeading)+1]:null;
 const rubberStart=rubberHeading?text.indexOf($(rubberHeading).text().trim()):-1;
 const rubberEnd=nextHeading?text.indexOf($(nextHeading).text().trim(),rubberStart+1):text.length;
 const rubberText=rubberStart>=0?text.slice(rubberStart,rubberEnd):'';
 const rubberGrade=rubberText.match(/(ยางพาราแผ่นดิบ\s+ชั้น\s+\d+)\s*📍/)?.[1];
 const rubberMarkets=[...rubberText.matchAll(/📍\s*([^📍]{1,240}?)\s+จ\.\s*([^\s]+)\s+([0-9][0-9,]*(?:\.\d{1,3})?)\s*บาท\s*\/\s*กก\./g)];
 const expectedRubber=Number(rubberText.match(/ยางพารา\s+(\d+)\s+จุดรับซื้อ/)?.[1]);
 if(!rubberGrade||!expectedRubber||rubberMarkets.length!==expectedRubber)throw Error('SOURCE_FORMAT: ไม่พบข้อมูลยางแผ่นดิบครบตามจำนวนจุดรับซื้อ หรือชนิดยางเปลี่ยน ต้องตรวจตัวอ่านใหม่');
 const patterns=[
  {crop:'ข้าวเปลือก',unit:'บาท/ตัน',re:/(ข้าวเปลือก[^📍]{1,240}?)\s*📍\s*([^📍]{1,240}?)\s+จ\.\s*([^\s]+)\s+([0-9][0-9,]*(?:\.\d{1,3})?)\s*บาท\s*\/\s*ตัน/g},
  {crop:'มันสำปะหลังสด',unit:'บาท/กก.',re:/(หัวมัน(?:สำปะหลัง)?สด[^📍]{0,180}?)\s*[·•]\s*บาท\s*\/\s*กก\.\s*📍\s*([^📍]{1,240}?)\s+จ\.\s*([^\s]+)\s+([0-9][0-9,]*(?:\.\d{1,3})?)(?=\s|$)/g}
 ];
 // Repeat shared grade per market so another crop's price cannot inherit rubber's grade.
 const normalizedRubber=rubberMarkets.map(m=>`${rubberGrade} 📍 ${m[1]} จ.${m[2]} ${m[3]}บาท/กก.`).join(' ');
 patterns.push({crop:'ยางพารา',unit:'บาท/กก.',text:normalizedRubber,re:/(ยางพาราแผ่นดิบ\s+ชั้น\s+\d+)\s*📍\s*([^📍]{1,240}?)\s+จ\.\s*([^\s]+)\s+([0-9][0-9,]*(?:\.\d{1,3})?)\s*บาท\/กก\./g});
 const rows=[];for(const {crop,unit,re,text:scope=text} of patterns)for(const m of scope.matchAll(re)){
  const grade=m[1].trim(),market=m[2].trim(),province=m[3],amount=m[4].replaceAll(',','');
  if(!Number.isFinite(Number(amount))||Number(amount)<=0||Number(amount)>1000000)throw Error('SOURCE_PRICE: ราคานอกขอบเขต');
  const rowDate=itemDates.get(market+'|'+province)||priceDate;
  const key=digest(JSON.stringify({crop,grade,market,province,amount,unit,priceDate:rowDate}));
  rows.push({id:`auto-${key.slice(0,40)}`,crop,grade,market,province,amount,unit,priceDate:rowDate,sourceName:SOURCE_NAME,sourceUrl:SOURCE_URL,note:`นำเข้าอัตโนมัติเมื่อ ${thaiDay(now)} ตามวันที่รายงานต้นทาง เจ้าหน้าที่ต้องตรวจหลักฐานก่อนเผยแพร่`,enabled:true,reviewedAt:''});
 }
 if(!rows.some(r=>r.crop==='ข้าวเปลือก')||!rows.some(r=>r.crop==='มันสำปะหลังสด')||rows.length>40)throw Error('SOURCE_FORMAT: อ่านราคาได้ไม่ครบทั้งข้าวและมันสำปะหลัง หรือเกินขอบเขต');
 if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('SOURCE_FORMAT: รายงานมีรายการซ้ำ');
 return {priceDate,stale:priceDate<thaiDay(now),rows,batchId:digest(rows.map(r=>r.id).sort().join('|')),sourceHash:digest(html),extractedText:text.slice(0,30000)};
}
export async function fetchReport(fetchImpl=fetch,now=new Date()){
 const response=await fetchImpl(SOURCE_URL,{signal:AbortSignal.timeout(25000),redirect:'error',headers:{Accept:'text/html','User-Agent':'AgriPriceReferenceImport/1.0'}});
 if(!response.ok)throw Error(`SOURCE_HTTP_${response.status}: ต้นทางตอบกลับไม่สำเร็จ`);
 if(!(response.headers.get('content-type')||'').includes('text/html'))throw Error('SOURCE_FORMAT: ชนิดข้อมูลไม่ใช่ HTML');
 const reader=response.body.getReader();const chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2000000)throw Error('SOURCE_SIZE: รายงานใหญ่เกิน 2 MB');chunks.push(value);}}finally{await reader.cancel();}
 return parseReport(Buffer.concat(chunks).toString('utf8'),now);
}
