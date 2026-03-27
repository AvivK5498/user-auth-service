import request from "supertest";
import express from "express";
import { createAuthRouter } from "./auth.js";

const mockRedis = {
  set: jest.fn(),
  get: jest.fn(),
  del: jest.fn(),
  expire: jest.fn(),
};

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use("/", createAuthRouter(mockRedis as any));
  return app;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("POST /login", () => {
  it("returns 400 when email/password missing", async () => {
    const app = buildApp();
    const res = await request(app).post("/login").send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Email and password are required");
  });

  it("returns 401 for invalid credentials", async () => {
    const app = buildApp();
    const res = await request(app)
      .post("/login")
      .send({ email: "wrong@example.com", password: "wrong" });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Invalid credentials");
  });

  it("returns 503 when Redis throws", async () => {
    const app = buildApp();
    mockRedis.set.mockRejectedValue(new Error("Connection refused"));

    const res = await request(app)
      .post("/login")
      .send({ email: "admin@example.com", password: "admin123" });
    expect(res.status).toBe(503);
    expect(res.body.error).toBe("Session store unavailable");
  });

  it("returns 200 with token and user on success", async () => {
    const app = buildApp();
    mockRedis.set.mockResolvedValue("OK");

    const res = await request(app)
      .post("/login")
      .send({ email: "admin@example.com", password: "admin123" });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("token");
    expect(res.body).toHaveProperty("user");
    expect(res.body.user.email).toBe("admin@example.com");
    expect(res.body.user).not.toHaveProperty("password");
  });
});

describe("GET /me", () => {
  it("returns 503 when Redis throws", async () => {
    const app = buildApp();
    mockRedis.get.mockRejectedValue(new Error("Connection refused"));

    // We need a valid JWT to pass the authGuard middleware
    const jwt = await import("jsonwebtoken");
    const { config } = await import("../config.js");
    const token = jwt.default.sign(
      { sub: "usr_001", email: "admin@example.com", role: "admin" },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn },
    );

    const res = await request(app)
      .get("/me")
      .set("Authorization", `Bearer ${token}`)
      .set("x-session-id", "session:usr_001:123");
    expect(res.status).toBe(503);
    expect(res.body.error).toBe("Session store unavailable");
  });
});
