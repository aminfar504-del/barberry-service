const db = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const {
  HttpError,
  requireFields,
  positiveNumber,
  nonNegativeNumber,
  optionalCoord,
  oneOf,
  parseId,
  VEHICLE_TYPES,
  ORDER_STATUSES,
} = require('../utils/validation');

const ORDER_SELECT = `
  SELECT o.*, c.name AS customer_name, d.name AS driver_name, d.phone AS driver_phone
  FROM orders o
  JOIN users c ON c.id = o.customer_id
  LEFT JOIN users d ON d.id = o.driver_id`;

// Who may move an order from one status to the next
const TRANSITIONS = {
  customer: { pending: ['cancelled'], accepted: ['cancelled'] },
  driver: { accepted: ['in_transit', 'cancelled'], in_transit: ['delivered'] },
};

async function loadOrder(id) {
  const { rows } = await db.query(`${ORDER_SELECT} WHERE o.id = $1`, [id]);
  if (!rows[0]) throw new HttpError(404, 'Order not found');
  return rows[0];
}

function canView(user, order) {
  if (user.user_type === 'admin') return true;
  if (order.customer_id === user.id || order.driver_id === user.id) return true;
  // Drivers can look at open orders before accepting them
  return user.user_type === 'driver' && order.status === 'pending';
}

const createOrder = asyncHandler(async (req, res) => {
  const b = req.body || {};
  requireFields(b, ['pickup_location', 'delivery_location', 'cargo_weight', 'vehicle_type', 'price']);
  const values = [
    req.user.id,
    String(b.pickup_location).trim(),
    optionalCoord(b.pickup_latitude, 'pickup_latitude', 90),
    optionalCoord(b.pickup_longitude, 'pickup_longitude', 180),
    String(b.delivery_location).trim(),
    optionalCoord(b.delivery_latitude, 'delivery_latitude', 90),
    optionalCoord(b.delivery_longitude, 'delivery_longitude', 180),
    positiveNumber(b.cargo_weight, 'cargo_weight'),
    b.cargo_description || null,
    oneOf(b.vehicle_type, VEHICLE_TYPES, 'vehicle_type'),
    nonNegativeNumber(b.price, 'price'),
  ];
  const { rows } = await db.query(
    `INSERT INTO orders (customer_id, pickup_location, pickup_latitude, pickup_longitude,
       delivery_location, delivery_latitude, delivery_longitude, cargo_weight,
       cargo_description, vehicle_type, price)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
    values
  );
  res.status(201).json({ message: 'Order created successfully', order: await loadOrder(rows[0].id) });
});

// Customers see their own orders; drivers see open orders plus their own; admins see all
const getOrders = asyncHandler(async (req, res) => {
  const { user } = req;
  const conditions = [];
  const params = [];
  if (user.user_type === 'customer') {
    params.push(user.id);
    conditions.push(`o.customer_id = $${params.length}`);
  } else if (user.user_type === 'driver') {
    params.push(user.id);
    conditions.push(`(o.driver_id = $${params.length} OR o.status = 'pending')`);
  }
  if (req.query.status) {
    params.push(oneOf(req.query.status, ORDER_STATUSES, 'status'));
    conditions.push(`o.status = $${params.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await db.query(`${ORDER_SELECT} ${where} ORDER BY o.created_at DESC, o.id DESC`, params);
  res.json(rows);
});

const getOrderById = asyncHandler(async (req, res) => {
  const order = await loadOrder(parseId(req.params.id));
  if (!canView(req.user, order)) throw new HttpError(404, 'Order not found');
  res.json(order);
});

const acceptOrder = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const order = await loadOrder(id);
  if (order.status !== 'pending' || order.driver_id) throw new HttpError(409, 'Order is no longer available');

  // The driver needs an available vehicle of the requested type that can carry the load
  const { rows: vehicles } = await db.query(
    `SELECT id FROM vehicles
     WHERE driver_id = $1 AND vehicle_type = $2 AND is_available = true AND capacity_kg >= $3
     LIMIT 1`,
    [req.user.id, order.vehicle_type, order.cargo_weight]
  );
  if (!vehicles[0]) {
    throw new HttpError(400, 'You need an available vehicle of this type with enough capacity');
  }

  // Conditional update so two drivers cannot both accept the same order
  const { rows } = await db.query(
    `UPDATE orders SET driver_id = $1, status = 'accepted'
     WHERE id = $2 AND status = 'pending' AND driver_id IS NULL RETURNING id`,
    [req.user.id, id]
  );
  if (!rows[0]) throw new HttpError(409, 'Order is no longer available');
  res.json({ message: 'Order accepted', order: await loadOrder(id) });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const next = oneOf((req.body || {}).status, ORDER_STATUSES, 'status');
  const order = await loadOrder(id);
  const { user } = req;

  if (user.user_type !== 'admin') {
    const isParticipant =
      (user.user_type === 'customer' && order.customer_id === user.id) ||
      (user.user_type === 'driver' && order.driver_id === user.id);
    if (!isParticipant) throw new HttpError(404, 'Order not found');
    const allowed = (TRANSITIONS[user.user_type] || {})[order.status] || [];
    if (!allowed.includes(next)) {
      throw new HttpError(400, `Cannot change status from ${order.status} to ${next}`);
    }
  }

  const { rows } = await db.query(
    `UPDATE orders SET status = $1::varchar,
       pickup_date = CASE WHEN $1::varchar = 'in_transit' THEN CURRENT_TIMESTAMP ELSE pickup_date END,
       delivery_date = CASE WHEN $1::varchar = 'delivered' THEN CURRENT_TIMESTAMP ELSE delivery_date END
     WHERE id = $2 AND status = $3::varchar RETURNING id`,
    [next, id, order.status]
  );
  if (!rows[0]) throw new HttpError(409, 'Order was changed by someone else, try again');
  res.json({ message: 'Order status updated', order: await loadOrder(id) });
});

module.exports = { createOrder, getOrders, getOrderById, acceptOrder, updateOrderStatus, loadOrder, canView };
