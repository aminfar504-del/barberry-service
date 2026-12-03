// End-to-end API tests against a real PostgreSQL engine (PGlite, in-process, no server needed)
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

// Throwaway values generated per run (no hardcoded credentials in the repo)
const randomString = () => crypto.randomBytes(24).toString('hex');
const PW = randomString();
process.env.JWT_SECRET = randomString();
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'barberry-uploads-'));
process.env.MAX_FILE_SIZE = String(1024 * 1024);

const request = require('supertest');
const { PGlite } = require('@electric-sql/pglite');
const db = require('../src/db');
const createApp = require('../src/app');

let pg;
let app;

async function register(user) {
  const res = await request(app).post('/api/users/register').send(user);
  expect(res.status).toBe(201);
  return { token: res.body.token, user: res.body.user };
}
const auth = (t) => ({ Authorization: `Bearer ${t}` });

const ORDER = {
  pickup_location: 'Tehran, Valiasr St',
  delivery_location: 'Karaj, Azadi Sq',
  pickup_latitude: 35.7895,
  pickup_longitude: 51.4005,
  cargo_weight: 500,
  vehicle_type: 'nissan',
  price: 150000,
};

let customer, otherCustomer, driver;

beforeAll(async () => {
  pg = new PGlite();
  await pg.exec(fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8'));
  db.setClient(pg);
  app = createApp();

  customer = await register({ name: 'Ali', email: 'ali@example.com', phone: '+989120000001', password: PW });
  otherCustomer = await register({ name: 'Sara', email: 'sara@example.com', phone: '+989120000002', password: PW });
  driver = await register({
    name: 'Mohammad', email: 'mo@example.com', phone: '+989120000003', password: PW, user_type: 'driver',
  });
});

afterAll(async () => {
  await pg.close();
  fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
});

describe('schema', () => {
  test('loads in PostgreSQL and can be applied twice', async () => {
    await pg.exec(fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8'));
    const { rows } = await pg.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1");
    expect(rows.map((r) => r.table_name)).toEqual(
      ['driver_documents', 'orders', 'payments', 'reviews', 'users', 'vehicles']
    );
  });

  test('updated_at changes on update', async () => {
    await pg.query("UPDATE users SET updated_at = '2000-01-01' WHERE id = $1", [customer.user.id]);
    await pg.query('UPDATE users SET name = name WHERE id = $1', [customer.user.id]);
    const { rows } = await pg.query('SELECT updated_at FROM users WHERE id = $1', [customer.user.id]);
    expect(new Date(rows[0].updated_at).getFullYear()).toBeGreaterThan(2000);
  });
});

describe('users', () => {
  test('cannot self-register as admin', async () => {
    const res = await request(app).post('/api/users/register')
      .send({ name: 'X', email: 'x@example.com', phone: '1', password: PW, user_type: 'admin' });
    expect(res.status).toBe(400);
  });

  test('duplicate email returns 409', async () => {
    const res = await request(app).post('/api/users/register')
      .send({ name: 'Ali2', email: 'ALI@example.com', phone: '+989129999999', password: PW });
    expect(res.status).toBe(409);
  });

  test('login works, wrong password is rejected, hash never returned', async () => {
    const ok = await request(app).post('/api/users/login').send({ email: 'ali@example.com', password: PW });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();
    expect(ok.body.user.password_hash).toBeUndefined();
    const bad = await request(app).post('/api/users/login').send({ email: 'ali@example.com', password: randomString() });
    expect(bad.status).toBe(401);
  });

  test('profile requires a valid token', async () => {
    expect((await request(app).get('/api/users/profile')).status).toBe(401);
    expect((await request(app).get('/api/users/profile').set(auth('garbage'))).status).toBe(401);
    const res = await request(app).get('/api/users/profile').set(auth(customer.token));
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('ali@example.com');
  });
});

describe('orders, vehicles, payments', () => {
  let orderId;
  let paymentId;

  test('only customers create orders', async () => {
    expect((await request(app).post('/api/orders').set(auth(driver.token)).send(ORDER)).status).toBe(403);
    const res = await request(app).post('/api/orders').set(auth(customer.token)).send(ORDER);
    expect(res.status).toBe(201);
    expect(res.body.order.customer_name).toBe('Ali');
    orderId = res.body.order.id;
  });

  test('order list is not public and is scoped per user', async () => {
    expect((await request(app).get('/api/orders')).status).toBe(401);
    const mine = await request(app).get('/api/orders').set(auth(customer.token));
    expect(mine.body.map((o) => o.id)).toEqual([orderId]);
    const others = await request(app).get('/api/orders').set(auth(otherCustomer.token));
    expect(others.body).toEqual([]);
    expect((await request(app).get(`/api/orders/${orderId}`).set(auth(otherCustomer.token))).status).toBe(404);
  });

  test('driver needs a matching vehicle to accept', async () => {
    const res = await request(app).post(`/api/orders/${orderId}/accept`).set(auth(driver.token));
    expect(res.status).toBe(400);
  });

  test('driver registers a vehicle with the license fields the web form sends', async () => {
    const res = await request(app).post('/api/drivers/vehicle/register').set(auth(driver.token)).send({
      vehicle_type: 'nissan', plate_number: '12-K123-45', license_plate: 'Iran 12K123',
      license_number: 'LIC123', capacity_kg: 2000, license_expiry: '2027-07-18', certificate_expiry: '2026-12-31',
    });
    expect(res.status).toBe(201);
    expect(res.body.vehicle.license_number).toBe('LIC123');
    expect(res.body.vehicle.is_verified).toBe(false);
    const list = await request(app).get('/api/drivers/vehicles').set(auth(driver.token));
    expect(list.body).toHaveLength(1);
  });

  test('customers cannot register vehicles', async () => {
    const res = await request(app).post('/api/drivers/vehicle/register').set(auth(customer.token))
      .send({ vehicle_type: 'nissan', plate_number: 'X', capacity_kg: 10 });
    expect(res.status).toBe(403);
  });

  test('available drivers require login', async () => {
    expect((await request(app).get('/api/drivers/available')).status).toBe(401);
    const res = await request(app).get('/api/drivers/available').set(auth(customer.token));
    expect(res.body).toHaveLength(1);
  });

  test('driver accepts, then a second accept fails', async () => {
    const res = await request(app).post(`/api/orders/${orderId}/accept`).set(auth(driver.token));
    expect(res.status).toBe(200);
    expect(res.body.order.status).toBe('accepted');
    expect(res.body.order.driver_name).toBe('Mohammad');
    expect((await request(app).post(`/api/orders/${orderId}/accept`).set(auth(driver.token))).status).toBe(409);
  });

  test('status rules: customer cannot mark delivered, driver moves it forward', async () => {
    const bad = await request(app).put(`/api/orders/${orderId}/status`).set(auth(customer.token)).send({ status: 'delivered' });
    expect(bad.status).toBe(400);
    const skip = await request(app).put(`/api/orders/${orderId}/status`).set(auth(driver.token)).send({ status: 'delivered' });
    expect(skip.status).toBe(400);
    const t = await request(app).put(`/api/orders/${orderId}/status`).set(auth(driver.token)).send({ status: 'in_transit' });
    expect(t.status).toBe(200);
    expect(t.body.order.pickup_date).toBeTruthy();
  });

  test('payments: anonymous and unrelated users cannot read them (was public)', async () => {
    const created = await request(app).post('/api/payments').set(auth(customer.token))
      .send({ order_id: orderId, amount: 150000, payment_method: 'cash' });
    expect(created.status).toBe(201);
    paymentId = created.body.payment.id;

    expect((await request(app).get(`/api/payments/order/${orderId}`)).status).toBe(401);
    expect((await request(app).get(`/api/payments/order/${orderId}`).set(auth(otherCustomer.token))).status).toBe(404);
    const ok = await request(app).get(`/api/payments/order/${orderId}`).set(auth(driver.token));
    expect(ok.body).toHaveLength(1);
  });

  test('other customers cannot create payments on my order', async () => {
    const res = await request(app).post('/api/payments').set(auth(otherCustomer.token))
      .send({ order_id: orderId, amount: 1 });
    expect(res.status).toBe(404);
  });

  test('customer cannot complete their own payment; the driver can confirm cash', async () => {
    const self = await request(app).put(`/api/payments/${paymentId}/complete`).set(auth(customer.token));
    expect(self.status).toBe(403);
    const ok = await request(app).put(`/api/payments/${paymentId}/complete`).set(auth(driver.token));
    expect(ok.status).toBe(200);
    expect(ok.body.payment.status).toBe('completed');
    const again = await request(app).put(`/api/payments/${paymentId}/complete`).set(auth(driver.token));
    expect(again.status).toBe(409);
  });
});

describe('documents', () => {
  test('upload stores the file under a random name', async () => {
    const res = await request(app).post('/api/documents/upload').set(auth(driver.token))
      .field('document_type', 'license')
      .field('document_number', '123456789')
      .attach('document', Buffer.from('%PDF-1.4 test'), { filename: '../../evil.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(201);
    expect(res.body.document.document_image).not.toContain('evil');
    expect(fs.existsSync(path.join(process.env.UPLOAD_DIR, res.body.document.document_image))).toBe(true);
    const list = await request(app).get('/api/documents/license').set(auth(driver.token));
    expect(list.body).toHaveLength(1);
  });

  test('rejects disallowed file types and oversized files', async () => {
    const html = await request(app).post('/api/documents/upload').set(auth(driver.token))
      .field('document_type', 'license')
      .attach('document', Buffer.from('<script>'), { filename: 'x.html', contentType: 'text/html' });
    expect(html.status).toBe(400);
    const big = await request(app).post('/api/documents/upload').set(auth(driver.token))
      .field('document_type', 'license')
      .attach('document', Buffer.alloc(2 * 1024 * 1024), { filename: 'big.png', contentType: 'image/png' });
    expect(big.status).toBe(400);
  });

  test('bad document_type removes the uploaded file', async () => {
    const before = fs.readdirSync(process.env.UPLOAD_DIR).length;
    const res = await request(app).post('/api/documents/upload').set(auth(driver.token))
      .field('document_type', 'passport')
      .attach('document', Buffer.from('img'), { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(fs.readdirSync(process.env.UPLOAD_DIR).length).toBe(before);
  });

  test('customers cannot upload driver documents', async () => {
    const res = await request(app).post('/api/documents/upload').set(auth(customer.token))
      .field('document_type', 'license')
      .attach('document', Buffer.from('img'), { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(403);
  });
});
