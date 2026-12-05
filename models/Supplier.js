const mongoose = require('mongoose');
const { decrypt } = require('../utils/crypto');

const supplierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Supplier name is required.'],
      trim: true,
      minlength: [2, 'Supplier name must be at least 2 characters.'],
      maxlength: [120, 'Supplier name cannot exceed 120 characters.']
    },
    companyCode: {
      type: String,
      required: [true, 'Company code is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Company code must be at least 2 characters.'],
      maxlength: [20, 'Company code cannot exceed 20 characters.']
    },
    contactPerson: {
      type: String,
      required: [true, 'Contact person is required.'],
      trim: true,
      maxlength: [100, 'Contact person cannot exceed 100 characters.']
    },
    contactEmail: {
      type: String,
      required: [true, 'Contact email is required.'],
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid contact email.']
    },
    // Stored encrypted in MongoDB using AES-256-GCM (format: iv:authTag:ciphertext)
    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required.']
    },
    // Confidential supplier contract / account reference, also encrypted with AES-256-GCM
    accountReference: {
      type: String,
      default: ''
    },
    address: {
      type: String,
      trim: true,
      maxlength: [250, 'Address cannot exceed 250 characters.'],
      default: ''
    }
  },
  {
    timestamps: true
  }
);

/**
 * Returns a plain object copy of the supplier with AES-256-GCM fields decrypted
 * for safe display to authorized users.
 */
supplierSchema.methods.toDecryptedObject = function () {
  const obj = this.toObject();
  try {
    obj.decryptedPhone = obj.contactPhone ? decrypt(obj.contactPhone) : '';
  } catch (err) {
    obj.decryptedPhone = '[Decryption error]';
  }
  try {
    obj.decryptedAccountReference = obj.accountReference ? decrypt(obj.accountReference) : '';
  } catch (err) {
    obj.decryptedAccountReference = '[Decryption error]';
  }
  return obj;
};

module.exports = mongoose.model('Supplier', supplierSchema);
