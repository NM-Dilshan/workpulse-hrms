import type request from "supertest";
import { env } from "../../src/config/env";
export const headers = { Origin: env.CLIENT_URL, "X-WorkPulse-Request": "1" };
export const cookie = (response: request.Response): string =>
  response.headers["set-cookie"][0].split(";")[0];
