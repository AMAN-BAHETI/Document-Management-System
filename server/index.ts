import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import { connectDB } from "./config/database";
import { Document } from "./models/Document";
import { handleDemo } from "./routes/demo";
import {
  handleSignUp,
  handleSignIn,
  handleLogout,
  handleGetMe,
} from "./routes/auth";
import {
  handleDocumentUpload,
  handleGetDocuments,
  handleDeleteDocument,
  handleDownloadDocument,
} from "./routes/documents";

// Configure multer for file uploads
const storage = multer.memoryStorage();

// Get file extension from filename
const getFileExtension = (filename: string): string => {
  const parts = filename.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
};

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (_req, file, cb) => {
    // Allow common document file types (check by extension)
    const allowedExtensions = [
      "pdf",
      "doc",
      "docx",
      "xls",
      "xlsx",
      "ppt",
      "pptx",
      "txt",
      "rtf",
      "odt",
      "ods",
      "odp",
    ];

    const extension = getFileExtension(file.originalname);

    if (allowedExtensions.includes(extension)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          `Invalid file type: ${extension}. Allowed: ${allowedExtensions.join(", ")}`
        )
      );
    }
  },
});

export async function createServer() {
  // Connect to MongoDB
  try {
    await connectDB();
    // Sync indexes to create text index for search
    try {
      await Document.syncIndexes();
      console.log("Document indexes synced successfully");
    } catch (indexErr) {
      console.warn("Warning: Failed to sync Document indexes", indexErr);
    }
  } catch (error) {
    console.error("Failed to start server - MongoDB connection failed:", error);
    // For development, continue even if MongoDB is not available
    if (process.env.NODE_ENV === "production") {
      throw error;
    }
  }

  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Authentication routes
  app.post("/api/auth/signup", handleSignUp);
  app.post("/api/auth/signin", handleSignIn);
  app.post("/api/auth/logout", handleLogout);
  app.get("/api/auth/me", handleGetMe);

  // Document routes
  app.post(
    "/api/documents/upload",
    upload.array("files", 10),
    handleDocumentUpload,
    // Multer error handler
    (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "FILE_TOO_LARGE") {
          return res.status(413).json({
            success: false,
            message: "File is too large. Maximum size is 50MB.",
          });
        }
        return res.status(400).json({
          success: false,
          message: `Upload error: ${err.message}`,
        });
      } else if (err) {
        return res.status(400).json({
          success: false,
          message: err.message || "Invalid file type",
        });
      }
      _next();
    }
  );

  app.get("/api/documents", handleGetDocuments);
  app.get("/api/documents/:documentId/download", handleDownloadDocument);
  app.delete("/api/documents/:documentId", handleDeleteDocument);

  return app;
}
