const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const db = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const {
  HttpError,
  requireFields,
  positiveNumber,
  optionalDate,
  oneOf,
  parseId,
  isBlank,
  DOCUMENT_TYPES,
  VEHICLE_TYPES,
} = require('../utils/validation');

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './uploads');
const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024;
const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

// Random file names: never trust the client's file name (path traversal, collisions)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdir(UPLOAD_DIR, { recursive: true }, (err) => cb(err, UPLOAD_DIR));
  },
  filename: (req, file, cb) => {
    cb(null, `${req.user.id}-${crypto.randomBytes(16).toString('hex')}${ALLOWED_TYPES[file.mimetype]}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
    return cb(new HttpError(400, 'Only JPEG, PNG, WebP or PDF files are allowed'));
  },
});

const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'A document file is required (field name "document")');
  const b = req.body || {};
  try {
    requireFields(b, ['document_type']);
    const { rows } = await db.query(
      `INSERT INTO driver_documents (driver_id, document_type, document_number, issue_date, expiry_date, document_image)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [
        req.user.id,
        oneOf(b.document_type, DOCUMENT_TYPES, 'document_type'),
        b.document_number || null,
        optionalDate(b.issue_date, 'issue_date'),
        optionalDate(b.expiry_date, 'expiry_date'),
        req.file.filename,
      ]
    );
    res.status(201).json({ message: 'سند بارگذاری شد', document: rows[0] });
  } catch (err) {
    fs.unlink(req.file.path, () => {}); // don't keep files for rejected uploads
    throw err;
  }
});

const getMyDocuments = asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    'SELECT * FROM driver_documents WHERE driver_id = $1 ORDER BY created_at DESC, id DESC',
    [req.user.id]
  );
  res.json(rows);
});

const getMyDocumentsByType = asyncHandler(async (req, res) => {
  const type = oneOf(req.params.type, DOCUMENT_TYPES, 'type');
  const { rows } = await db.query(
    'SELECT * FROM driver_documents WHERE driver_id = $1 AND document_type = $2 ORDER BY created_at DESC, id DESC',
    [req.user.id, type]
  );
  res.json(rows);
});

// Updating vehicle details resets verification, since an admin has to check them again
const updateVehicleInfo = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const b = req.body || {};
  const sets = [];
  const params = [];
  const add = (column, value) => {
    params.push(value);
    sets.push(`${column} = $${params.length}`);
  };
  if (!isBlank(b.vehicle_type)) add('vehicle_type', oneOf(b.vehicle_type, VEHICLE_TYPES, 'vehicle_type'));
  if (!isBlank(b.plate_number)) add('plate_number', String(b.plate_number).trim());
  if (b.license_plate !== undefined) add('license_plate', b.license_plate || null);
  if (b.license_number !== undefined) add('license_number', b.license_number || null);
  if (!isBlank(b.capacity_kg)) add('capacity_kg', positiveNumber(b.capacity_kg, 'capacity_kg'));
  if (b.license_expiry !== undefined) add('license_expiry', optionalDate(b.license_expiry, 'license_expiry'));
  if (b.certificate_expiry !== undefined) {
    add('certificate_expiry', optionalDate(b.certificate_expiry, 'certificate_expiry'));
  }
  if (typeof b.is_available === 'boolean') add('is_available', b.is_available);
  if (!sets.length) throw new HttpError(400, 'Nothing to update');

  const changesDetails = sets.some((s) => !s.startsWith('is_available'));
  if (changesDetails) sets.push('is_verified = false');

  params.push(id, req.user.id);
  try {
    const { rows } = await db.query(
      `UPDATE vehicles SET ${sets.join(', ')} WHERE id = $${params.length - 1} AND driver_id = $${params.length} RETURNING *`,
      params
    );
    if (!rows[0]) throw new HttpError(404, 'Vehicle not found');
    res.json({ message: 'Vehicle updated', vehicle: rows[0] });
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'A vehicle with this plate number is already registered');
    throw err;
  }
});

module.exports = { upload, uploadDocument, getMyDocuments, getMyDocumentsByType, updateVehicleInfo };
