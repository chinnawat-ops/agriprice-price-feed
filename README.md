# AgriPrice public price feed

ข้อมูลราคาอ้างอิงจากสำนักงานเศรษฐกิจการเกษตร / ศูนย์ข้อมูลเกษตรแห่งชาติ (NABC)
ต้นทาง: https://deeprice.nabc.go.th/report/daily

ดึงทุกชั่วโมงนาทีที่ 17 (อาจล่าช้าตามระบบ GitHub Actions) และเก็บวันที่ราคาของแต่ละตลาด
ใช้เฉพาะ standard Linux runner ใน public repository ไม่ใช้ Cloud Functions หรือ Firebase credentials
ไม่มีข้อมูลสมาชิก ผู้รับซื้อ รหัสผ่าน หรือกุญแจ Firebase ใน repository นี้

- `data/latest.json`: ราคาชุดล่าสุดที่อ่านและตรวจรูปแบบสำเร็จ
- `data/status.json`: ผลตรวจต้นทางครั้งล่าสุด
- เมื่ออ่านไม่สำเร็จ เก็บราคาชุดก่อนหน้า ไม่เปลี่ยนวันที่ราคาเป็นวันนี้
- ข้อมูลนำเข้าอัตโนมัติ ไม่ใช่การรับรองโดยเจ้าหน้าที่ และไม่ใช่ราคากลางทั่วประเทศ
- GitHub อาจหยุด scheduled workflow เมื่อไม่มี repository activity 60 วัน ให้ตรวจแท็บ Actions และเปิดใหม่
- ไม่อ้างว่า NABC เป็นพันธมิตรหรือให้การรับรอง AgriPrice

เรียกเองได้ใน Actions → Update NABC prices hourly → Run workflow
ข้อมูลราคาสาธารณะคงเครดิตต้นทาง การดึงข้อมูลสำเร็จไม่ใช่การรับรองสิทธิ์ใช้งานโลโก้หรือเนื้อหาอื่นของต้นทาง
