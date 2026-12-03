# 🚛 Barberry Service

اپلیکیشن خدمات باربری برای نیسان و ماشین‌های سنگین

## 📋 درباره پروژه

**Barberry Service** یک پلتفرم جامع برای مدیریت حمل و نقل بار است که شامل:

- ✅ درخواست حمل بار از طرف مشتریان
- ✅ پذیرش و مدیریت سفارشات توسط راننده‌ها
- ✅ رهگیری بار در مسیر (در توسعه)
- ✅ محاسبه خودکار کرایه بر اساس مسافت و وزن
- ✅ مدیریت راننده‌ها و خودروهای متعدد
- ✅ سیستم احراز هویت و مجوز
- ✅ بارگذاری گواهی نامه و پلاک خودرو
- ✅ سیستم پرداخت یکپارچه
- ✅ گزارش‌های مالی و تحلیلی

## 🏗️ معماری پروژه

```
barberry-service/
├── backend/              # Node.js + Express + PostgreSQL API
│   ├── src/
│   │   ├── controllers/  # کنترلرهای تجاری
│   │   ├── routes/       # مسیرهای API
│   │   ├── middleware/   # Middleware احراز هویت
│   │   ├── utils/        # توابع کمکی
│   │   ├── db/           # اتصال دیتابیس
│   │   └── index.js      # نقطه ورود سرور
│   ├── database/         # فایل‌های میگریشن SQL
│   ├── uploads/          # پوشه آپلود فایل‌ها
│   └── package.json
│
├── web/                  # React Web App
│   ├── src/
│   │   ├── pages/        # صفحات وب
│   │   ├── services/     # سرویس API
│   │   ├── styles/       # استایل‌های CSS
│   │   ├── App.jsx       # کامپوننت اصلی
│   │   └── index.js      # نقطه ورود React
│   └── package.json
│
├── mobile/               # React Native Mobile App
│   ├── screens/          # صفحات اپلیکیشن
│   ├── services/         # سرویس API
│   ├── context/          # وضعیت ورود
│   ├── App.js            # Navigation
│   ├── index.js
│   ├── app.json          # تنظیمات Expo
│   └── package.json
│
└── docs/                 # مستندات
```

## 🔑 ویژگی‌های اصلی

### برای مشتریان:
- ایجاد سفارش جدید برای حمل بار
- مشاهده سفارشات فعال و تاریخچه
- رهگیری آنلاین بار
- مشاهده راننده و تاریخچه تراکنش
- سیستم امتیازدهی و نظرات

### برای راننده‌ها:
- ثبت خودرو با اطلاعات کامل
- بارگذاری گواهی نامه و پلاک خودرو
- مشاهده سفارشات دستیاب
- پذیرفتن سفارشات
- به‌روزرسانی موقعیت مکانی
- مدیریت درآمد و تراکنش‌ها

## 🚀 شروع سریع

### الزامات:
- Node.js 16+
- PostgreSQL 12+
- npm یا yarn
- Expo CLI (برای تطبیق موبایل)

### نصب و راه‌اندازی

#### 1️⃣ Backend

```bash
cd backend
npm install

# ایجاد فایل .env
cp .env.example .env

# تنظیم متغیرهای محیط
# DB_HOST=localhost
# DB_NAME=barberry_service
# DB_USER=postgres
# JWT_SECRET=your_secret_key

# ایجاد دیتابیس و جداول
createdb -U postgres barberry_service
psql -U postgres -d barberry_service -f database/schema.sql

# اجرای سرور
npm run dev

# تست اسکیما (بدون نیاز به PostgreSQL نصب‌شده)
npm test
```

سرور در `http://localhost:5000` راه‌اندازی می‌شود.

#### 2️⃣ Web Frontend

```bash
cd web
npm install

# ایجاد فایل .env
REACT_APP_API_URL=http://localhost:5000/api

npm start
```

وب‌سایت در `http://localhost:3000` باز می‌شود.

#### 3️⃣ Mobile App

```bash
cd mobile
npm install

# آدرس API برای گوشی/شبیه‌ساز (اختیاری)
cp .env.example .env
# EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api   (شبیه‌ساز اندروید)

# اجرای روی Android
npm run android

# اجرای روی iOS (macOS)
npm run ios

# اجرای در Expo Go
npm start
```

## 📚 API Endpoints

### احراز هویت
```
POST   /api/users/register        - ثبت نام کاربر جدید
POST   /api/users/login           - ورود کاربر
GET    /api/users/profile         - دریافت پروفایل (نیاز احراز)
```

### سفارشات
```
GET    /api/orders                - دریافت تمام سفارشات
POST   /api/orders                - ایجاد سفارش جدید (نیاز احراز)
GET    /api/orders/:id            - دریافت جزئیات سفارش
PUT    /api/orders/:id/status     - به‌روزرسانی وضعیت (نیاز احراز)
POST   /api/orders/:id/accept     - پذیرفتن سفارش (نیاز احراز)
```

### راننده‌ها
```
GET    /api/drivers/available     - دریافت راننده‌های دستیاب
POST   /api/drivers/vehicle/register  - ثبت خودرو (نیاز احراز)
GET    /api/drivers/vehicles      - دریافت خودروهای راننده (نیاز احراز)
PUT    /api/drivers/vehicle/:id/location  - به‌روزرسانی موقعیت (نیاز احراز)
GET    /api/drivers/orders        - دریافت سفارشات راننده (نیاز احراز)
```

### اسناد و گواهی‌ها
```
POST   /api/documents/upload      - بارگذاری گواهی نامه (نیاز احراز)
GET    /api/documents             - دریافت اسناد (نیاز احراز)
GET    /api/documents/:type       - دریافت سند خاص (نیاز احراز)
PUT    /api/documents/vehicle/:id - به‌روزرسانی اطلاعات خودرو (نیاز احراز)
```

### پرداخت‌ها
```
POST   /api/payments              - ایجاد پرداخت (نیاز احراز)
GET    /api/payments/order/:id    - دریافت پرداخت‌های سفارش
PUT    /api/payments/:id/complete - تکمیل پرداخت (نیاز احراز)
```

## 🗄️ ساختار دیتابیس

### جداول اصلی:
- **users** - کاربران (مشتری، راننده، ادمین)
- **vehicles** - خودروهای راننده‌ها
- **orders** - سفارشات حمل
- **payments** - تراکنش‌های پرداخت
- **reviews** - نظرات و امتیازات
- **driver_documents** - گواهی‌ها و اسناد

## 🔐 امنیت

- احراز هویت بر اساس JWT Token
- رمزگذاری رمز عبور با bcryptjs
- محدودیت اندازه فایل آپلود (5MB)
- اعتبارسنجی ورودی‌ها
- CORS فعال برای درخواست‌های متقاطع

## 📱 پلتفرم‌های پشتیبانی

- ✅ وب (React)
- ✅ اندروید (React Native - Expo)
- ✅ iOS (React Native - Expo)

## 🤝 مشارکت

برای مشارکت در پروژه:
1. Fork کنید
2. Branch جدید ایجاد کنید (`git checkout -b feature/amazing-feature`)
3. تغییرات را Commit کنید (`git commit -m 'Add amazing feature'`)
4. Push کنید (`git push origin feature/amazing-feature`)
5. Pull Request باز کنید

برای اطلاعات بیشتر به [CONTRIBUTING.md](./CONTRIBUTING.md) مراجعه کنید.

## 📄 لایسنس

این پروژه تحت لایسنس ISC است.

## 📧 تماس

برای سوالات یا پیشنهادات:
- ایمیل: info@barberry-service.com
- تلفن: +98 (0) XXX-XXXXXXX

---

**توسعه‌یافته توسط**: aminfar504
**آخرین به‌روزرسانی**: 2026-07-18
**نسخه**: 1.0.0

[مستندات فنی](./DOCS.md) | [راهنمای مشارکت](./CONTRIBUTING.md)
