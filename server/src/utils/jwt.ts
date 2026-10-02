import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "toktickit_super_secret_lab03_jwt_key_2026";
const JWT_EXPIRES_IN = "24h";

export interface AuthTokenPayload {
  id: number;
  email: string;
  role: string;
  fullName: string;
  mustChangePassword: boolean;
}

export function generateToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded as AuthTokenPayload;
  } catch {
    return null;
  }
}
