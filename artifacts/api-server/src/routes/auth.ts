import { Router } from "express";
import bcrypt from "bcrypt";
import { db } from "@workspace/db";
import { adminUsersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

/**
 * POST /api/auth/login
 * Authenticate admin with username + password
 */
router.post("/auth/login", async (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username || !password) {
    res.status(400).json({ error: "Username and password are required" });
    return;
  }

  const [user] = await db
    .select()
    .from(adminUsersTable)
    .where(eq(adminUsersTable.username, username))
    .limit(1);

  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  // Save user in session
  (req as any).session.userId = user.id;
  (req as any).session.username = user.username;

  res.json({ id: user.id, username: user.username });
});

/**
 * POST /api/auth/logout
 * Destroy the current session
 */
router.post("/auth/logout", (req, res) => {
  (req as any).session.destroy(() => {
    res.json({ message: "Logged out" });
  });
});

/**
 * GET /api/auth/me
 * Return the currently authenticated user
 */
router.get("/auth/me", (req, res) => {
  const session = (req as any).session;
  if (!session?.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  res.json({ id: session.userId, username: session.username });
});

export default router;
