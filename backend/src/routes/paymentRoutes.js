const express = require('express');
const { 
  createPayment, 
  getOrderPayments, 
  completePayment 
} = require('../controllers/paymentController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Protected routes
router.post('/', authMiddleware, createPayment);
router.get('/order/:orderId', authMiddleware, getOrderPayments);
router.put('/:paymentId/complete', authMiddleware, completePayment);

module.exports = router;
