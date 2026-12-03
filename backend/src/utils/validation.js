const VEHICLE_TYPES = ['nissan', 'truck', 'semi_truck'];
const ORDER_STATUSES = ['pending', 'accepted', 'in_transit', 'delivered', 'cancelled'];
const PAYMENT_METHODS = ['cash', 'card', 'online'];
const DOCUMENT_TYPES = ['license', 'certificate', 'insurance', 'inspection'];

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const isBlank = (v) => v === undefined || v === null || String(v).trim() === '';

function requireFields(body, fields) {
  const missing = fields.filter((f) => isBlank(body[f]));
  if (missing.length) throw new HttpError(400, `Missing required fields: ${missing.join(', ')}`);
}

function positiveNumber(value, field) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw new HttpError(400, `${field} must be a positive number`);
  return n;
}

function nonNegativeNumber(value, field) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new HttpError(400, `${field} must be zero or more`);
  return n;
}

function optionalCoord(value, field, limit) {
  if (isBlank(value)) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || Math.abs(n) > limit) {
    throw new HttpError(400, `${field} must be a number between -${limit} and ${limit}`);
  }
  return n;
}

function optionalDate(value, field) {
  if (isBlank(value)) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw new HttpError(400, `${field} must be a date in YYYY-MM-DD format`);
  }
  return value;
}

function oneOf(value, allowed, field) {
  if (!allowed.includes(value)) {
    throw new HttpError(400, `${field} must be one of: ${allowed.join(', ')}`);
  }
  return value;
}

function parseId(value, field = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, `Invalid ${field}`);
  return n;
}

module.exports = {
  VEHICLE_TYPES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  DOCUMENT_TYPES,
  HttpError,
  isBlank,
  requireFields,
  positiveNumber,
  nonNegativeNumber,
  optionalCoord,
  optionalDate,
  oneOf,
  parseId,
};
