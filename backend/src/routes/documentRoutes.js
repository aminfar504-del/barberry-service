const express = require('express');
const {
  upload,
  uploadDocument,
  getMyDocuments,
  getMyDocumentsByType,
  updateVehicleInfo,
} = require('../controllers/documentController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();
const driverOnly = [authMiddleware, requireRole('driver')];

router.post('/upload', driverOnly, upload.single('document'), uploadDocument);
router.get('/', driverOnly, getMyDocuments);
router.put('/vehicle/:id', driverOnly, updateVehicleInfo);
router.get('/:type', driverOnly, getMyDocumentsByType);

module.exports = router;
