# AgriPrice public price feed

## สถานะตรวจจริง 30 พฤศจิกายน 2569
เปลี่ยนจากการอ่าน HTML เป็น API ทางการ NABC แล้ว ทดสอบจากเครื่องผู้พัฒนาดึงได้ 13 รายการครบข้าวเปลือกหอมมะลิ 105 มันสำปะหลังแป้ง 25% และยางแผ่นดิบชั้น 3 มีข้อมูลวันที่ 2026-11-30 แต่ GitHub-hosted runner ถูก Cloudflare ของต้นทางตอบ HTTP 403 / Just a moment จึงยังไม่สามารถยืนยันการดึงอัตโนมัติบนคลาวด์สำเร็จ ไม่ใช้วิธีข้ามการตรวจสอบดังกล่าว

## ช่องทางทางการและข้อจำกัด
- NABC เอกสาร: https://agriapi.nabc.go.th/home/price
- API: https://agriapi.nabc.go.th/api/daily-prices/product ใช้ product_name แบบชื่อเต็ม, page, limit; ผลลัพธ์มี data_date, product_name, market_name, province, day_price, unit
- รายชื่อสินค้า: https://agriapi.nabc.go.th/api/daily-prices/product-names
- วันที่ล่าสุด: https://agriapi.nabc.go.th/api/daily-prices/latest-date
- แค็ตตาล็อกข้าว: https://catalog.oae.go.th/dataset/daily_price_jasmine-rice
- แค็ตตาล็อกมันสำปะหลัง: https://catalog.oae.go.th/dataset/daily_price_cassava
  ทั้งสองรายการระบุ Creative Commons Attribution Non-Commercial และปรับปรุงรายวันทำการ จึงต้องคงเครดิต สศก./NABC วันที่ แหล่งที่มา และชี้แจงการคัดเลือกข้อมูล การนำไปใช้ร่วมกับโฆษณาหรือหารายได้ต้องตรวจสิทธิ์กับหน่วยงานก่อน ไม่ถือว่าการเข้าถึงฟรีเท่ากับอนุญาตเชิงพาณิชย์
- MOC/กรมการค้าภายใน: https://data.moc.go.th/OpenData/GISProducts และ https://data.moc.go.th/OpenData/GISProductPrice
  มี API gis-products และ gis-product-price สำหรับตัวอย่างราคาขายปลีก/ขายส่ง ไม่เท่ากับราคาหน้าโรงงาน ทดสอบครั้งนี้หมดเวลารอ จึงยังไม่เชื่อมใช้งานหรืออ้างว่าเป็นแหล่งสำรองพร้อมใช้

## การทำงาน
ตั้งเวลา GitHub Actions นาทีที่ 17 ของทุกชั่วโมง อาจล่าช้าได้ ใช้ standard Linux runner ใน public repository ไม่ใช้บริการ Firebase ที่ต้องเปิด billing
ตัวดึงเลือกวันล่าสุดของแต่ละสินค้าจาก API เรียงจังหวัดใกล้อุบลฯ ก่อน แสดงไม่เกิน 12 ตลาดต่อสินค้า ไม่มีการเฉลี่ยหรือแปลงหน่วย ขณะนี้ครอบคลุมสามคุณภาพที่ระบุข้างต้น ไม่ได้ครอบคลุมทุกพันธุ์/ชนิดยาง
ราคาเป็นข้อมูลอ้างอิง ณ ตลาดที่ระบุ ไม่ใช่ราคากลางรับประกัน ไม่ใช่ข้อเสนอซื้อในอุบลฯ และไม่ใช่การรับรองโดยเจ้าหน้าที่
data/latest.json เก็บชุดที่ดึงสำเร็จ; data/status.json เก็บผลรอบล่าสุด เมื่อดึงไม่ได้จะเก็บชุดเดิมและแสดงข้อผิดพลาด
หน้าเว็บอ่านข้อมูลสาธารณะทุก 5 นาที วันที่ตรวจต้นทางแยกจากวันที่ราคา ไม่มีสมาชิก รหัสผ่าน หรือกุญแจ Firebase ใน repository นี้
ทดสอบด้วย node --test scripts/api-core.test.mjs; ดึงด้วย npm run update
บน Windows ที่ใช้ใบรับรองระบบ สามารถใช้ NODE_USE_SYSTEM_CA=1 โดยไม่ปิดการตรวจ TLS

## ขั้นตอนที่ยังต้องทำ
1. ขอให้ NABC อนุญาตการใช้ API จาก GitHub Actions หรือให้ช่องทาง API สำหรับ server-to-server ที่ไม่ติด browser challenge ติดต่อส่วนสารสนเทศปัจจัยการผลิตและราคา cai-info4@oae.go.th ตามแค็ตตาล็อก ไม่รับประกันว่า API token เพียงอย่างเดียวแก้ Cloudflare ได้
2. หากหน่วยงานให้ API token ให้เก็บใน GitHub Actions Secrets ไม่ใส่ในไฟล์สาธารณะ ต้องปรับตามวิธีที่หน่วยงานยืนยัน
3. เมื่อได้รับสิทธิ์ รัน workflow และตรวจทั้งผลสำเร็จและวันที่ใน data/latest.json ก่อนประกาศเปิดใช้งาน
4. หน้าเว็บใน workspace ปรับรองรับ API นี้แล้ว แต่ยังไม่ได้ deploy Firebase Hosting ในรอบนี้ ต้องเชื่อมบัญชี Firebase ให้สำเร็จก่อน

ไม่มีการยืนยัน SLA หรือโควตา API ที่ยังไม่ได้รับจากผู้ให้บริการ แค็ตตาล็อก JSON ของ สศก. ลิงก์กลับ API NABC เดียวกัน จึงไม่ใช่แหล่งสำรองอิสระ
