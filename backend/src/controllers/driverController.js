const db = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const {
  HttpError,
  requireFields,
  positiveNumber,
  optionalCoord,
  optionalDate,
  oneOf,
  parseId,
  VEHICLE_TYPES,
} = require('../utils/validation');

const registerVehicle = asyncHandler(async (req, res) => {
  const b = req.body || {};
  requireFields(b, ['vehicle_type', 'plate_number', 'capacity_kg']);
  try {
    const { rows } = await db.query(
      `INSERT INTO vehicles (driver_id, vehicle_type, plate_number, license_plate, license_number,
         capacity_kg, license_expiry, certificate_expiry)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        req.user.id,
        oneOf(b.vehicle_type, VEHICLE_TYPES, 'vehicle_type'),
        String(b.plate_number).trim(),
        b.license_plate || null,
        b.license_number || null,
        positiveNumber(b.capacity_kg, 'capacity_kg'),
        optionalDate(b.license_expiry, 'license_expiry'),
        optionalDate(b.certificate_expiry, 'certificate_expiry'),
      ]
    );
    res.status(201).json({ message: 'Vehicle registered successfully', vehicle: rows[0] });
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'A vehicle with this plate number is already registered');
    throw err;
  }
});

const getMyVehicles = asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    'SELECT * FROM vehicles WHERE driver_id = $1 ORDER BY created_at DESC, id DESC',
    [req.user.id]
  );
  res.json(rows);
});

const updateVehicleLocation = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const b = req.body || {};
  requireFields(b, ['latitude', 'longitude']);
  const { rows } = await db.query(
    `UPDATE vehicles SET location_latitude = $1, location_longitude = $2
     WHERE id = $3 AND driver_id = $4 RETURNING *`,
    [optionalCoord(b.latitude, 'latitude', 90), optionalCoord(b.longitude, 'longitude', 180), id, req.user.id]
  );
  if (!rows[0]) throw new HttpError(404, 'Vehicle not found');
  res.json({ message: 'Location updated', vehicle: rows[0] });
});

// One row per available vehicle of an active driver
const getAvailableDrivers = asyncHandler(async (req, res) => {
  const params = [];
  let typeFilter = '';
  if (req.query.vehicle_type) {
    params.push(oneOf(req.query.vehicle_type, VEHICLE_TYPES, 'vehicle_type'));
    typeFilter = `AND v.vehicle_type = $${params.length}`;
  }
  const { rows } = await db.query(
    `SELECT u.id, u.name, u.phone, u.rating, v.id AS vehicle_id, v.vehicle_type, v.capacity_kg,
            v.location_latitude, v.location_longitude
     FROM vehicles v JOIN users u ON u.id = v.driver_id
     WHERE u.user_type = 'driver' AND u.is_active = true AND v.is_available = true ${typeFilter}
     ORDER BY u.rating DESC, u.id`,
    params
  );
  res.json(rows);
});

const getDriverOrders = asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone
     FROM orders o JOIN users c ON c.id = o.customer_id
     WHERE o.driver_id = $1 ORDER BY o.created_at DESC, o.id DESC`,
    [req.user.id]
  );
  res.json(rows);
});

module.exports = { registerVehicle, getMyVehicles, updateVehicleLocation, getAvailableDrivers, getDriverOrders };
