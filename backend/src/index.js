require('dotenv').config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be set (at least 32 characters). See backend/.env.example');
  process.exit(1);
}

const createApp = require('./app');

const PORT = Number(process.env.PORT) || 5000;
createApp().listen(PORT, () => {
  console.log(`Barberry Service API listening on port ${PORT}`);
});
