import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User";

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
  };
}

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      res.status(401).json({ error: "Unauthorized: No token provided" });
      return;
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "default_secret"
    ) as { id: string; email: string; username: string };

    const user = await User.findById(decoded.id).select('email username');

    if (!user) {
      res.status(401).json({ error: "Unauthorized: User not found" });
      return;
    }

    // Cast and attach to request
    (req as AuthRequest).user = {
      id: user._id.toString(),
      email: user.email,
      username: user.username
    };
    
    next();
  } catch (err) {
    res.status(401).json({ error: "Unauthorized: Invalid token" });
  }
};

