import { EncryptJWT, jwtDecrypt, type JWTPayload } from "jose";

// Encrypted, httpOnly cookies only — tokens never reach client JS or localStorage.
const ENC = { alg: "dir", enc: "A256GCM" } as const;

function key(secretHex: string) {
  const k = Buffer.from(secretHex, "hex");
  if (k.length !== 32) throw new Error("SESSION_SECRET must be 64 hex chars (32 bytes)");
  return k;
}

export async function seal(payload: JWTPayload, secretHex: string, maxAgeSeconds: number) {
  return new EncryptJWT(payload)
    .setProtectedHeader(ENC)
    .setIssuedAt()
    .setExpirationTime(`${maxAgeSeconds}s`)
    .encrypt(key(secretHex));
}

export async function unseal<T extends JWTPayload>(token: string | undefined, secretHex: string): Promise<T | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtDecrypt(token, key(secretHex), { keyManagementAlgorithms: [ENC.alg], contentEncryptionAlgorithms: [ENC.enc] });
    return payload as T;
  } catch {
    return null;
  }
}
