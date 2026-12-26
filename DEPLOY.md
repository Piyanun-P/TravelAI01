# คู่มือ Deploy: GitHub + Railway (Backend) + Vercel (Frontend)

## 1. Push โค้ดขึ้น GitHub
```bash
cd "feeling-travel"
git add .
git commit -m "Initial commit: TiewTamFeel Travel Planner"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
> **ตรวจความปลอดภัย:** ไฟล์ `.env` ถูกกันไว้ใน `.gitignore` แล้ว จะไม่ถูก push ขึ้น GitHub

## 2. Deploy Backend บน Railway
1. เข้า [Railway](https://railway.app) → **New Project** → **Deploy from GitHub repo**
2. เลือก repo ของคุณ (Railway จะอ่านค่า build/start/healthcheck จาก `railway.json` อัตโนมัติ)
3. ไปที่แท็บ **Variables** แล้วเพิ่ม:
   - `GEMINI_API_KEY` = คีย์จริงของคุณ
   - `ALLOWED_ORIGINS` = `https://<ชื่อโปรเจค>.vercel.app` (เพิ่มหลังได้ URL จาก Vercel)
4. Generate Domain ในแท็บ **Settings > Networking** เช่น `https://tiewtamfeel-api.up.railway.app`
5. ทดสอบเปิด `https://<railway-domain>/api/health` ต้องได้ `"geminiConfigured": true`

## 3. เชื่อม URL Railway ใน `vercel.json`
เปิดไฟล์ `vercel.json` แล้วเปลี่ยน:
```json
"destination": "https://YOUR-RAILWAY-APP.up.railway.app/api/:path*"
```
เป็น URL จริงของ Railway จากขั้นตอนที่ 2 แล้ว `git commit` + `git push`

## 4. Deploy Frontend บน Vercel
1. เข้า [Vercel](https://vercel.com) → **Add New Project** → Import GitHub repo เดียวกัน
2. Vercel จะตรวจจับ Vite และอ่านค่าจาก `vercel.json` อัตโนมัติ (`npm run build` → `dist`)
3. กด **Deploy**
4. นำ URL Vercel ที่ได้ (เช่น `https://tiewtamfeel.vercel.app`) กลับไปใส่ใน `ALLOWED_ORIGINS` บน Railway
