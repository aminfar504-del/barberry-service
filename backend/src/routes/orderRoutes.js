const express = require('express');
const {
  createOrder,
  getOrders,
  getOrderById,
  acceptOrder,
  updateOrderStatus,
} = require('../controllers/orderController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware, getOrders);
router.post('/', authMiddleware, requireRole('customer'), createOrder);
router.get('/:id', authMiddleware, getOrderById);
router.put('/:id/status', authMiddleware, updateOrderStatus);
router.post('/:id/accept', authMiddleware, requireRole('driver'), acceptOrder);

module.exports = router;
