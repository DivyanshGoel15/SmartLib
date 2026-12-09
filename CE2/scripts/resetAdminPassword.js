/**
 * Safe Admin Password Reset Script for SmartLib
 * Usage:
 *   ADMIN_RESET_EMAIL=admin@smartlib.edu ADMIN_RESET_PASSWORD=<new-strong-password> node scripts/resetAdminPassword.js --confirm-smartlib-write
 *
 * Updates an existing administrator account's bcrypt-hashed password without creating duplicate accounts
 * and without printing credentials or password hashes.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');

const resolveResetConfig = (env = process.env, args = process.argv.slice(2)) => {
  const targetEmail = (env.ADMIN_RESET_EMAIL || env.INITIAL_ADMIN_EMAIL || '').trim().toLowerCase();
  const nextPassword = env.ADMIN_RESET_PASSWORD || '';

  if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
    throw new Error('ADMIN_RESET_EMAIL must be configured with a valid administrator email address.');
  }
  if (nextPassword.length < 12) {
    throw new Error('ADMIN_RESET_PASSWORD must be at least 12 characters long.');
  }
  if (!args.includes('--confirm-smartlib-write')) {
    throw new Error('Refusing to reset administrator password without --confirm-smartlib-write.');
  }

  return { targetEmail, nextPassword };
};

const resetAdminPassword = async () => {
  let connected = false;
  try {
    const { targetEmail, nextPassword } = resolveResetConfig();
    await connectDB({ logErrors: false });
    connected = true;

    const admin = await User.findOne({
      email: targetEmail,
      role: { $in: ['library_admin', 'admin'] }
    });

    if (!admin) {
      console.error('[Admin Reset] No matching administrator account found for the specified email.');
      process.exitCode = 1;
      return;
    }

    // Assigning plain password triggers UserSchema pre-save bcrypt hashing
    admin.password = nextPassword;
    await admin.save();

    console.log('[Admin Reset] Administrator password updated successfully.');
  } catch (error) {
    console.error('[Admin Reset] Failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (connected) await mongoose.disconnect();
  }
};

if (require.main === module) {
  resetAdminPassword();
}

module.exports = resetAdminPassword;
module.exports.resolveResetConfig = resolveResetConfig;
