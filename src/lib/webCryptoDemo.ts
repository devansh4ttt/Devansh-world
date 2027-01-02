export interface AesGcmResult {
  algorithm: 'AES-256-GCM';
  keyHex: string;
  ivHex: string;
  ciphertextB64: string;
  byteLength: number;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buf = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buf).set(bytes);
  return buf;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBuffer(hex: string): ArrayBuffer {
  const clean = hex.trim().replace(/^0x/i, '');
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) {
    throw new Error('Invalid hex string');
  }
  const buf = new ArrayBuffer(clean.length / 2);
  const view = new Uint8Array(buf);
  for (let i = 0; i < view.length; i++) {
    view[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return buf;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64.trim());
  const buf = new ArrayBuffer(bin.length);
  const view = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i++) {
    view[i] = bin.charCodeAt(i);
  }
  return buf;
}

export function isWebCryptoAvailable(): boolean {
  return typeof window !== 'undefined' && Boolean(window.crypto?.subtle);
}

export async function encryptAesGcm(plaintext: string): Promise<AesGcmResult> {
  if (!isWebCryptoAvailable()) {
    throw new Error('Web Crypto API requires HTTPS or localhost.');
  }

  const key = await window.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );

  const ivBuf = new ArrayBuffer(12);
  const ivView = new Uint8Array(ivBuf);
  window.crypto.getRandomValues(ivView);

  const encodedBuf = toArrayBuffer(new TextEncoder().encode(plaintext));
  const cipherBuf = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: ivBuf },
    key,
    encodedBuf
  );

  const rawKey = new Uint8Array(await window.crypto.subtle.exportKey('raw', key));
  const cipherBytes = new Uint8Array(cipherBuf);

  return {
    algorithm: 'AES-256-GCM',
    keyHex: bytesToHex(rawKey),
    ivHex: bytesToHex(ivView),
    ciphertextB64: bytesToBase64(cipherBytes),
    byteLength: cipherBytes.length,
  };
}

export async function decryptAesGcm(
  keyHex: string,
  ivHex: string,
  ciphertextB64: string
): Promise<string> {
  if (!isWebCryptoAvailable()) {
    throw new Error('Web Crypto API requires HTTPS or localhost.');
  }

  const rawKeyBuf = hexToBuffer(keyHex);
  const ivBuf = hexToBuffer(ivHex);
  const cipherBuf = base64ToBuffer(ciphertextB64);

  const key = await window.crypto.subtle.importKey(
    'raw',
    rawKeyBuf,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const plainBuf = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: ivBuf },
    key,
    cipherBuf
  );

  return new TextDecoder().decode(plainBuf);
}

export async function sha256Hex(message: string): Promise<string> {
  if (!isWebCryptoAvailable()) {
    throw new Error('Web Crypto API requires HTTPS or localhost.');
  }
  const encodedBuf = toArrayBuffer(new TextEncoder().encode(message));
  const digest = await window.crypto.subtle.digest('SHA-256', encodedBuf);
  return bytesToHex(new Uint8Array(digest));
}
