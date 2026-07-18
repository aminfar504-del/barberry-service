# 📝 Contributing Guide

از مشارکت شما در پروژه Barberry Service متشکریم! این راهنما نحوه مشارکت را توضیح می‌دهد.

## 🚀 شروع کار

### 1. Fork و Clone کنید
```bash
git clone https://github.com/your-username/barberry-service.git
cd barberry-service
```

### 2. Branch جدید ایجاد کنید
```bash
git checkout -b feature/your-feature-name
```

### 3. نام‌گذاری Branch
- **Feature**: `feature/description`
- **Bug Fix**: `bugfix/description`
- **Docs**: `docs/description`
- **Refactor**: `refactor/description`

## 📋 Convention‌های Commit

```
type(scope): subject

body

footer
```

### مثال:
```
feat(auth): add JWT token verification

- Implement token validation
- Add error handling
- Update middleware

Closes #123
```

### نوع‌های commit:
- `feat`: ویژگی جدید
- `fix`: اصلاح bug
- `docs`: تغییرات مستندات
- `style`: تغییرات استایل (فرمتینگ، etc)
- `refactor`: بازسازی کد
- `test`: اضافه کردن تست‌ها
- `chore`: به‌روزرسانی وابستگی‌ها

## 🧪 تست کردن

```bash
# Backend
cd backend
npm test

# Web
cd web
npm test

# Mobile
cd mobile
npm test
```

## 📚 مستندات

مستندات کامل در فایل [DOCS.md](./DOCS.md) موجود است.

## ✅ Checklist قبل از Pull Request

- [ ] کد شما با convention‌های پروژه مطابقت دارد
- [ ] تمام تست‌ها موفق هستند
- [ ] مستندات به‌روزرسانی شده‌اند
- [ ] کد review شده است
- [ ] Commit message‌ها واضح هستند

## 🎯 استاندارد‌های کد

### JavaScript/React
```javascript
// ✅ Good
const getUserProfile = async (userId) => {
  try {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};

// ❌ Bad
function getUserProfile(id) {
  return api.get('/users/' + id);
}
```

### استایل‌دهی
```css
/* ✅ Good */
.button-primary {
  padding: 12px 24px;
  background-color: #667eea;
  border-radius: 8px;
}

/* ❌ Bad */
.btn {
  padding: 10px;
  background: #667eea;
}
```

## 🐛 گزارش Bug

بگین یک Issue با عنوان واضح و توضیح دقیق:
- توضیح مشکل
- مراحل تکرار
- رفتار مورد انتظار
- رفتار واقعی
- Screenshot یا log

## 💡 پیشنهاد ویژگی جدید

برای پیشنهاد ویژگی جدید:
1. Issue جدید باز کنید
2. عنوان واضح و توضیح مفصل دهید
3. مثال‌های استفاده اضافه کنید
4. منتظر نظر تیم باشید

---

**سپاس از مشارکت شما!** ❤️
