import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();

// Helper to sign JWT
function signToken(payload: { id: string; email: string; username: string }): string {
  const secret = process.env.JWT_SECRET || "default_secret";
  return jwt.sign(payload, secret, { expiresIn: "7d" });
}

/**
 * @route POST /api/auth/signup
 * @desc Create a new user account
 */
router.post("/signup", async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name, username } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const emailLower = email.toLowerCase();
    const existingUser = await User.findOne({
      $or: [{ email: emailLower }, { username: username || "" }],
    });

    if (existingUser) {
      res.status(409).json({ error: "Email or username already exists" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      email: emailLower,
      passwordHash: passwordHash,
      name,
      username: username || `user_${Date.now()}`,
    });

    const token = signToken({ id: user._id.toString(), email: user.email, username: user.username });
    res.status(201).json({
      token,
      user: { id: user._id, email: user.email, username: user.username, name: user.name },
    });
  } catch (err: unknown) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Signup failed" });
  }
});

/**
 * @route POST /api/auth/login
 * @desc Authenticate user and return token
 */
router.post("/login", async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user || !user.passwordHash) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = signToken({ id: user._id.toString(), email: user.email, username: user.username });
    res.json({
      token,
      user: { id: user._id, email: user.email, username: user.username, name: user.name },
    });
  } catch (err: unknown) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Login failed" });
  }
});

/**
 * @route GET /api/auth/me
 * @desc Get current user profile
 */
router.get("/me", authMiddleware, async (req: any, res: Response): Promise<void> => {
  res.json({ user: req.user });
});

export default router;

