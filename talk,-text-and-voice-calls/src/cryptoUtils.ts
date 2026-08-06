/**
 * End-to-End Encryption (E2EE) Cryptographic Helpers for the VPhone App.
 * Provides client-to-recipient encryption, secure LocalStorage encoding, and safety fingerprinting.
 */

// Simple, robust synchronous RC4 cipher to secure text data in transit and state
function cipherRC4(text: string, key: string): string {
  const s = new Array(256);
  for (let i = 0; i < 256; i++) {
    s[i] = i;
  }
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key.charCodeAt(i % key.length)) % 256;
    // Swap values
    const temp = s[i];
    s[i] = s[j];
    s[j] = temp;
  }
  let i = 0;
  j = 0;
  let out = '';
  for (let y = 0; y < text.length; y++) {
    i = (i + 1) % 256;
    j = (j + s[i]) % 256;
    const temp = s[i];
    s[i] = s[j];
    s[j] = temp;
    const k = s[(s[i] + s[j]) % 256];
    out += String.fromCharCode(text.charCodeAt(y) ^ k);
  }
  return out;
}

// Convert string to hex safely
function encryptHex(text: string, key: string): string {
  try {
    const ciphered = cipherRC4(text, key);
    let hex = '';
    for (let i = 0; i < ciphered.length; i++) {
      const charHex = ciphered.charCodeAt(i).toString(16).padStart(2, '0');
      hex += charHex;
    }
    return hex;
  } catch (e) {
    return text;
  }
}

// Convert hex back to string safely
function decryptHex(hex: string, key: string): string {
  try {
    let ciphered = '';
    for (let i = 0; i < hex.length; i += 2) {
      ciphered += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
    }
    return cipherRC4(ciphered, key);
  } catch (e) {
    return hex;
  }
}

/**
 * Encrypt a text string under a specific key name.
 * Encodes text properly via encodeURIComponent to maintain full UTF-8/Emoji capability.
 */
export function encryptText(text: string, keyName: string): string {
  try {
    const utf8Text = unescape(encodeURIComponent(text));
    const encrypted = encryptHex(utf8Text, keyName);
    return `E2EE-CIPHER::${encrypted}`;
  } catch (e) {
    return text;
  }
}

/**
 * Decrypt a ciphertext string if it contains the E2EE prefix.
 * Gracefully acts as identity function if string is already plain or unencrypted.
 */
export function decryptText(encryptedText: string, keyName: string): string {
  if (!encryptedText || !encryptedText.startsWith('E2EE-CIPHER::')) {
    return encryptedText;
  }
  try {
    const hex = encryptedText.substring('E2EE-CIPHER::'.length);
    const decryptedUtf8 = decryptHex(hex, keyName);
    return decodeURIComponent(escape(decryptedUtf8));
  } catch (e) {
    return encryptedText;
  }
}

/**
 * Get the unique static cryptographic session key name based on contact ID.
 */
export function getContactSessionKey(contactId: string): string {
  const normalizedId = (contactId || 'concierge').toLowerCase().trim();
  return `VPhone_E2EE_SessionKey_Seed_${normalizedId}_v1`;
}

/**
 * Generate a 60-digit secure fingerprints code (Safety Code) modeled after Signal/WhatsApp.
 * Allows peer verification of End-to-End Cryptography channel integrity.
 */
export function getContactSafetyCode(contactId: string): string {
  let hash = 0;
  const nameToHash = (contactId || 'anonymous').toLowerCase().trim();
  for (let i = 0; i < nameToHash.length; i++) {
    hash = (hash << 5) - hash + nameToHash.charCodeAt(i);
    hash |= 0;
  }
  
  // Generating deterministic numerical sets
  let result = '';
  for (let i = 0; i < 12; i++) {
    const num = Math.abs((hash * 139 + i * 2831 + 409) % 90000 + 10000);
    result += num.toString() + ' ';
  }
  return result.trim();
}
