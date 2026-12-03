// Loads database/schema.sql into a real PostgreSQL engine (PGlite, in-process, no install needed)
const fs = require('fs');
const path = require('path');
const { PGlite } = require('@electric-sql/pglite');

const SCHEMA = fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8');
let pg;

beforeAll(async () => {
  pg = new PGlite();
  await pg.exec(SCHEMA);
});

afterAll(() => pg.close());

const insertUser = (email, phone, type = 'customer') =>
  pg.query(
    "INSERT INTO users (name, email, phone, password_hash, user_type) VALUES ('Test', $1, $2, 'x', $3) RETURNING id",
    [email, phone, type]
  );

test('creates every table', async () => {
  const { rows } = await pg.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1"
  );
  expect(rows.map((r) => r.table_name)).toEqual([
    'driver_documents', 'orders', 'payments', 'reviews', 'users', 'vehicles',
  ]);
});

test('can be applied again without errors', async () => {
  await expect(pg.exec(SCHEMA)).resolves.toBeDefined();
});

test('rejects values outside the allowed lists', async () => {
  await expect(insertUser('a@example.com', '1', 'superuser')).rejects.toThrow(/check constraint/);
  const { rows } = await insertUser('b@example.com', '2', 'driver');
  await expect(
    pg.query("INSERT INTO vehicles (driver_id, vehicle_type, plate_number, capacity_kg) VALUES ($1, 'bus', 'P1', 100)", [rows[0].id])
  ).rejects.toThrow(/check constraint/);
});

test('keeps updated_at current on update', async () => {
  const { rows } = await insertUser('c@example.com', '3');
  await pg.query("UPDATE users SET updated_at = '2000-01-01' WHERE id = $1", [rows[0].id]);
  await pg.query("UPDATE users SET name = 'Renamed' WHERE id = $1", [rows[0].id]);
  const after = await pg.query('SELECT updated_at FROM users WHERE id = $1', [rows[0].id]);
  expect(new Date(after.rows[0].updated_at).getFullYear()).toBeGreaterThan(2000);
});

test('one review per user per order, rating between 1 and 5', async () => {
  const customer = (await insertUser('d@example.com', '4')).rows[0].id;
  const order = (await pg.query(
    `INSERT INTO orders (customer_id, pickup_location, delivery_location, cargo_weight, vehicle_type, price)
     VALUES ($1, 'A', 'B', 10, 'nissan', 100) RETURNING id`, [customer]
  )).rows[0].id;
  await pg.query('INSERT INTO reviews (order_id, reviewer_id, rating) VALUES ($1, $2, 5)', [order, customer]);
  await expect(
    pg.query('INSERT INTO reviews (order_id, reviewer_id, rating) VALUES ($1, $2, 4)', [order, customer])
  ).rejects.toThrow(/duplicate key/);
  await expect(
    pg.query('INSERT INTO reviews (order_id, reviewer_id, rating) VALUES ($1, $1, 9)', [order])
  ).rejects.toThrow(/check constraint/);
});
