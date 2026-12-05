const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit IV recommended by NIST for AES-GCM

/**
 * Loads and validates the 32-byte (256-bit) encryption key from ENCRYPTION_KEY.
 * ENCRYPTION_KEY must be a 64-character hexadecimal string.
 */
function getEncryptionKey() {
  const hexKey = process.env.ENCRYPTION_KEY;

  if (!hexKey || !/^[0-9a-fA-F]{64}$/.test(hexKey)) {
    throw new Error(
      'ENCRYPTION_KEY must be set in environment variables as a 64-character hex string (32 bytes).'
    );
  }

  return Buffer.from(hexKey, 'hex');
}

/**
 * Encrypts a UTF-8 string using AES-256-GCM.
 * Returns a colon-delimited string: "iv:authTag:ciphertext" (all hex-encoded).
 */
function encrypt(plainText) {
  if (plainText === null || plainText === undefined || plainText === '') {
    return '';
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH); // Unique random IV for every encryption
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let ciphertext = cipher.update(String(plainText), 'utf8', 'hex');
  ciphertext += cipher.final('hex');

  const authTag = cipher.getAuthTag(); // 16-byte GCM authentication tag for integrity verification

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${ciphertext}`;
}

/**
 * Decrypts an "iv:authTag:ciphertext" string produced by encrypt().
 * Automatically verifies the authentication tag to detect tampering.
 */
function decrypt(encryptedValue) {
  if (!encryptedValue || typeof encryptedValue !== 'string') {
    return '';
  }

  const parts = encryptedValue.split(':');
  if (parts.length !== 3) {
    return '[Invalid encrypted format]';
  }

  const [ivHex, authTagHex, ciphertext] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let plainText = decipher.update(ciphertext, 'hex', 'utf8');
  plainText += decipher.final('utf8');

  return plainText;
}

module.exports = {
  encrypt,
  decrypt
};
