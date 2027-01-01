import { randomBytes } from "node:crypto";
Object.assign(process.env, {
  NODE_ENV: "test",
  JWT_SECRET: randomBytes(48).toString("hex"),
  JWT_EXPIRES_IN: "8h",
  BCRYPT_ROUNDS: "10",
  COOKIE_SAME_SITE: "lax",
  CLIENT_URL: "http://localhost:3000",
  TRUST_PROXY_HOPS: "0",
  ADMIN_EMAIL: "",
  ADMIN_NAME: "",
  ADMIN_PASSWORD: "",
});
