# 📖 مستندات فنی Barberry Service

## فهرست مطالب
1. [Setup پروژه](#setup-پروژه)
2. [ساختار دیتابیس](#ساختار-دیتابیس)
3. [API Documentation](#api-documentation)
4. [Deployment](#deployment)

## Setup پروژه

### تنظیمات Backend

#### متغیرهای محیط (.env)
```
# Server
PORT=5000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=barberry_service
DB_USER=postgres
DB_PASSWORD=your_password

# JWT (at least 32 characters, the server refuses to start otherwise)
JWT_SECRET=your_very_secure_secret_key_here_minimum_32_chars
JWT_EXPIRE=7d

# Google Maps API
GOOGLE_MAPS_API_KEY=your_api_key

# File Upload
MAX_FILE_SIZE=5242880
UPLOAD_DIR=./uploads
```

#### اجرا
```bash
cd backend
npm install
cp .env.example .env
createdb -U postgres barberry_service
psql -U postgres -d barberry_service -f database/schema.sql
npm run dev
```

### تنظیمات Web Frontend

```bash
cd web
npm install
npm start
```

سایت در `http://localhost:3000` اجرا می‌شود.

### تنظیمات Mobile

```bash
cd mobile
npm install
npm start
# سپس q را برای QR code فشار دهید
```

## ساختار دیتابیس

### جدول: users
```sql
- id (PK)
- name
- email (UNIQUE)
- phone (UNIQUE)
- password_hash
- user_type (ENUM: customer, driver, admin)
- profile_image
- rating
- is_active
- created_at, updated_at
```

### جدول: vehicles
```sql
- id (PK)
- driver_id (FK)
- vehicle_type (ENUM: nissan, truck, semi_truck)
- plate_number (UNIQUE)
- license_plate
- license_number
- capacity_kg
- is_available
- location_latitude, location_longitude
- is_verified
- certificate_expiry, license_expiry
- created_at, updated_at
```

### جدول: orders
```sql
- id (PK)
- customer_id (FK)
- driver_id (FK, nullable)
- pickup_location
- delivery_location
- cargo_weight
- cargo_description
- vehicle_type
- price
- status (ENUM: pending, accepted, in_transit, delivered, cancelled)
- order_date, pickup_date, delivery_date
- created_at, updated_at
```

### جدول: payments
```sql
- id (PK)
- order_id (FK)
- amount
- payment_method (ENUM: cash, card, online)
- status (ENUM: pending, completed, failed)
- transaction_id
- created_at, updated_at
```

### جدول: driver_documents
```sql
- id (PK)
- driver_id (FK)
- document_type (ENUM: license, certificate, insurance, inspection)
- document_number
- issue_date, expiry_date
- document_image
- is_verified
- created_at, updated_at
```

### جدول: reviews
```sql
- id (PK)
- order_id (FK)
- reviewer_id (FK)
- rating
- comment
- created_at
```

## API Documentation

### Authentication Endpoints

#### ثبت نام
```
POST /api/users/register
Content-Type: application/json

{
  "name": "علی رضایی",
  "email": "ali@example.com",
  "phone": "+989123456789",
  "password": "securepass123",
  "user_type": "customer" | "driver"
}

Response: 201
{
  "message": "User registered successfully",
  "user": {
    "id": 1,
    "name": "علی رضایی",
    "email": "ali@example.com",
    "user_type": "customer"
  },
  "token": "eyJhbGc..."
}
```

#### ورود
```
POST /api/users/login
Content-Type: application/json

{
  "email": "ali@example.com",
  "password": "securepass123"
}

Response: 200
{
  "message": "Login successful",
  "user": { ... },
  "token": "eyJhbGc..."
}
```

#### دریافت پروفایل
```
GET /api/users/profile
Authorization: Bearer <token>

Response: 200
{
  "id": 1,
  "name": "علی رضایی",
  "email": "ali@example.com",
  "phone": "+989123456789",
  "user_type": "customer",
  "rating": 4.5,
  "created_at": "2026-07-18T..."
}
```

### Order Endpoints

#### ایجاد سفارش
```
POST /api/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "pickup_location": "تهران، خیابان ولیعصر",
  "pickup_latitude": 35.7895,
  "pickup_longitude": 51.4005,
  "delivery_location": "کرج، میدان آزادی",
  "delivery_latitude": 35.8261,
  "delivery_longitude": 50.9675,
  "cargo_weight": 500,
  "cargo_description": "تجهیزات الکتریکی",
  "vehicle_type": "nissan",
  "price": 150000
}

Response: 201
{
  "message": "Order created successfully",
  "order": { ... }
}
```

#### دریافت تمام سفارشات
```
GET /api/orders

Response: 200
[
  {
    "id": 1,
    "customer_name": "علی رضایی",
    "driver_name": null,
    "status": "pending",
    "price": 150000,
    ...
  }
]
```

### Driver Endpoints

#### ثبت خودرو
```
POST /api/drivers/vehicle/register
Authorization: Bearer <token>
Content-Type: application/json

{
  "vehicle_type": "truck",
  "plate_number": "12-K123-45",
  "license_plate": "ایران 12K123",
  "license_number": "LIC123456",
  "capacity_kg": 5000,
  "license_expiry": "2027-07-18",
  "certificate_expiry": "2026-12-31"
}

Response: 201
{
  "message": "Vehicle registered successfully",
  "vehicle": { ... }
}
```

#### دریافت راننده‌های دستیاب
```
GET /api/drivers/available

Response: 200
[
  {
    "id": 1,
    "name": "محمد احمدی",
    "phone": "+989876543210",
    "rating": 4.8,
    "vehicle_type": "truck",
    "capacity_kg": 5000,
    "location_latitude": 35.7895,
    "location_longitude": 51.4005
  }
]
```

### Document Endpoints

#### بارگذاری سند
```
POST /api/documents/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

{
  "document_type": "license",
  "document_number": "123456789",
  "issue_date": "2023-01-15",
  "expiry_date": "2026-01-15",
  "document": <file>
}

Response: 201
{
  "message": "سند بارگذاری شد",
  "document": { ... }
}
```

## Deployment

### Deployment روی Heroku

#### Backend
```bash
cd backend
heroku create barberry-backend
heroku config:set NODE_ENV=production JWT_SECRET=...
heroku addons:create heroku-postgresql:standard-0
git push heroku main
```

#### Web
```bash
cd web
npm run build
# Deploy to Netlify/Vercel
```

### Deployment روی Docker

#### Dockerfile (Backend)
```dockerfile
FROM node:18
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

#### docker-compose.yml
```yaml
version: '3.8'
services:
  db:
    image: postgres:14
    environment:
      POSTGRES_DB: barberry_service
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backend/database/schema.sql:/docker-entrypoint-initdb.d/schema.sql:ro
  
  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      DATABASE_URL: postgresql://user:password@db:5432/barberry_service
      # placeholder note: the user in DATABASE_URL must match the db service's
      # POSTGRES_USER (default "postgres"), and the backend also needs JWT_SECRET
      # (32+ chars) set here or in an env_file
    depends_on:
      - db

volumes:
  postgres_data:
```

---

**نسخه**: 1.0.0
**آخرین به‌روزرسانی**: 2026-07-18
