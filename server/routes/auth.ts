import { RequestHandler } from "express";
import bcryptjs from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import {
  SignUpRequest,
  SignUpResponse,
  SignInRequest,
  SignInResponse,
  AuthResponse,
} from "@shared/api";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";

export const handleSignUp: RequestHandler = async (req, res) => {
  try {
    const { email, password, name } = req.body as SignUpRequest;

    // Validation
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        message: "Email, password, and name are required",
      } as SignUpResponse);
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      } as SignUpResponse);
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User with this email already exists",
      } as SignUpResponse);
    }

    // Create new user
    const user = new User({
      email: email.toLowerCase(),
      name,
      password, // Password will be hashed by the pre-save middleware
    });

    await user.save();

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id.toString(), email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
      },
      token,
    } as SignUpResponse);
  } catch (error) {
    console.error("Sign up error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "An error occurred during sign up";
    return res.status(500).json({
      success: false,
      message: errorMessage,
    } as SignUpResponse);
  }
};

export const handleSignIn: RequestHandler = async (req, res) => {
  try {
    const { email, password } = req.body as SignInRequest;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      } as SignInResponse);
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password"
    );
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      } as SignInResponse);
    }

    // Compare password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      } as SignInResponse);
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id.toString(), email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Sign in successful",
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
      },
      token,
    } as SignInResponse);
  } catch (error) {
    console.error("Sign in error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "An error occurred during sign in";
    return res.status(500).json({
      success: false,
      message: errorMessage,
    } as SignInResponse);
  }
};

export const handleLogout: RequestHandler = (req, res) => {
  try {
    // In a real application, you might want to invalidate tokens
    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    } as AuthResponse);
  } catch (error) {
    console.error("Logout error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred during logout",
    } as AuthResponse);
  }
};

export const handleGetMe: RequestHandler = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token provided",
      } as AuthResponse);
    }

    const decoded = jwt.verify(token, JWT_SECRET) as {
      id: string;
      email: string;
    };
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      } as AuthResponse);
    }

    return res.status(200).json({
      success: true,
      message: "User retrieved successfully",
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
      },
    } as AuthResponse);
  } catch (error) {
    console.error("Get me error:", error);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    } as AuthResponse);
  }
};
