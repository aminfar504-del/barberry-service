const express = require('express');
const {
  registerVehicle,
  getMyVehicles,
  updateVehicleLocation,
  getAvailableDrivers,
  getDriverOrders,
} = require('../controllers/driverController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();
const driverOnly = [authMiddleware, requireRole('driver')];

// Requires login: the list includes driver phone numbers
router.get('/available', authMiddleware, getAvailableDrivers);
router.post('/vehicle/register', driverOnly, registerVehicle);
router.get('/vehicles', driverOnly, getMyVehicles);
router.put('/vehicle/:id/location', driverOnly, updateVehicleLocation);
router.get('/orders', driverOnly, getDriverOrders);

module.exports = router;
