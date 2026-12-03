const db = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { HttpError, requireFields, positiveNumber, oneOf, parseId, PAYMENT_METHODS } = require('../utils/validation');
const { loadOrder } = require('./orderController');

function isOrderParty(user, order) {
  return user.user_type === 'admin' || order.customer_id === user.id || order.driver_id === user.id;
}

// The customer who owns the order (or an admin) records a payment for it
const createPayment = asyncHandler(async (req, res) => {
  const b = req.body || {};
  requireFields(b, ['order_id', 'amount']);
  const order = await loadOrder(parseId(b.order_id, 'order_id'));
  if (req.user.user_type !== 'admin' && order.customer_id !== req.user.id) {
    throw new HttpError(404, 'Order not found');
  }
  if (order.status === 'cancelled') throw new HttpError(400, 'Cannot pay for a cancelled order');

  const { rows } = await db.query(
    `INSERT INTO payments (order_id, amount, payment_method) VALUES ($1, $2, $3) RETURNING *`,
    [order.id, positiveNumber(b.amount, 'amount'), oneOf(b.payment_method || 'cash', PAYMENT_METHODS, 'payment_method')]
  );
  res.status(201).json({ message: 'Payment created', payment: rows[0] });
});

// Only the order's customer, its driver, or an admin may see its payments
const getOrderPayments = asyncHandler(async (req, res) => {
  const order = await loadOrder(parseId(req.params.orderId, 'orderId'));
  if (!isOrderParty(req.user, order)) throw new HttpError(404, 'Order not found');
  const { rows } = await db.query(
    'SELECT * FROM payments WHERE order_id = $1 ORDER BY created_at DESC, id DESC',
    [order.id]
  );
  res.json(rows);
});

// A customer must not be able to mark their own payment as paid.
// Admins can complete any payment; the order's driver can confirm a cash payment they received.
const completePayment = asyncHandler(async (req, res) => {
  const paymentId = parseId(req.params.paymentId, 'paymentId');
  const { rows: found } = await db.query('SELECT * FROM payments WHERE id = $1', [paymentId]);
  const payment = found[0];
  if (!payment) throw new HttpError(404, 'Payment not found');
  const order = await loadOrder(payment.order_id);

  const isAdmin = req.user.user_type === 'admin';
  const isCashDriver = payment.payment_method === 'cash' && order.driver_id === req.user.id;
  if (!isAdmin && !isCashDriver) {
    if (isOrderParty(req.user, order)) throw new HttpError(403, 'Not allowed to complete this payment');
    throw new HttpError(404, 'Payment not found');
  }

  const { rows } = await db.query(
    `UPDATE payments SET status = 'completed', transaction_id = COALESCE($1, transaction_id)
     WHERE id = $2 AND status = 'pending' RETURNING *`,
    [(req.body || {}).transaction_id || null, paymentId]
  );
  if (!rows[0]) throw new HttpError(409, `Payment is already ${payment.status}`);
  res.json({ message: 'Payment completed', payment: rows[0] });
});

module.exports = { createPayment, getOrderPayments, completePayment };
