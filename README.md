# HTML Fetcher

เว็บเครื่องมือดึง HTML, CSS และ JavaScript ที่หน้าเว็บอ้างอิง พร้อม preview, copy และดาวน์โหลด ZIP

## วิธีติดตั้ง
ต้องมี Node.js 18 ขึ้นไป

```bash
npm install
npm start
```

จากนั้นเปิด http://localhost:3000

## หมายเหตุ
- ต้องใช้ backend เพราะ browser fetch ตรง ๆ มักติด CORS
- ดึง HTML ที่เซิร์ฟเวอร์ส่งกลับมา ไม่สามารถรับประกันว่าจะเหมือน DOM หลัง JavaScript ทำงานครบ
- ดึงไฟล์ CSS/JS ภายนอกที่พบใน HTML สูงสุด 30 ไฟล์ต่อประเภท
- ไม่ใช่ตัวโคลนเว็บเต็มระบบ: ไม่ได้ดึงรูปภาพ ฟอนต์ API, login, session, backend หรือไฟล์ที่โหลดภายหลังทั้งหมด
- เคารพสิทธิ์เจ้าของเว็บไซต์ เงื่อนไขการใช้งาน และ robots/ข้อจำกัดของเว็บไซต์
- มีการป้องกัน URL ภายในเครือข่ายระดับพื้นฐาน แต่ควรเพิ่ม firewall/allowlist หากนำขึ้น production

## Deploy to Render
1. Push this project folder to a GitHub repository.
2. In Render, choose **New +** → **Blueprint** (or **New +** → **Web Service**).
3. Connect the GitHub repository containing `render.yaml`.
4. If using Blueprint, Render reads `render.yaml`; confirm and deploy.
5. When deployment finishes, open the `onrender.com` URL shown by Render.

The server binds to `0.0.0.0` and uses Render's `PORT` environment variable.
