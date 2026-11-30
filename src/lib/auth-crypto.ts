import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";

// Derive a secure password hash using scrypt.
function deriveKey(
  password: string,
  salt: string,
  keyLength: number
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(derivedKey);
    });
  });
}

// Hash a password before storing it in the database.
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const keyLength = 64;

  const derivedKey = await deriveKey(password, salt, keyLength);

  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

// Verify a password against its stored hash.

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split(":");

  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }

  const salt = parts[1];
  const storedKeyHex = parts[2];

  // A 16-byte salt must contain exactly 32 hexadecimal characters.
  if (!salt || !/^[a-f0-9]{32}$/i.test(salt)) {
    return false;
  }

  // A 64-byte derived key must contain exactly 128 hexadecimal characters.
  if (!/^[a-f0-9]{128}$/i.test(storedKeyHex)) {
    return false;
  }

  const storedKey = Buffer.from(storedKeyHex, "hex");
  const derivedKey = await deriveKey(password, salt, 64);

  return timingSafeEqual(storedKey, derivedKey);
}

// Generate a cryptographically secure session token.
export function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

// Hash a session token before storing it in the database.
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
