import { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import path from "path";
import { mkdir, writeFile, access, rm } from "fs/promises";
import { Document } from "../models/Document";
import mongoose from "mongoose";


const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key";
const UPLOAD_DIR = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.resolve(__dirname, "..", "uploads");


const getGridFSBucket = async () => {
  const db = mongoose.connection?.db;
  if (!db) return null;
  try {
    const mod: any = await import('mongodb');
    const GridFSBucket = mod.GridFSBucket;
    return { bucket: new GridFSBucket(db, { bucketName: process.env.GRIDFS_BUCKET || 'uploads' }), ObjectId: mod.ObjectId };
  } catch {
    return null;
  }
};

const streamGridFS = async (res: any, id: any, filename: string, mimeType: string) => {
  const gs = await getGridFSBucket();
  if (!gs) return false;
  const bucket = gs.bucket;
  const ObjectId = gs.ObjectId;
  if (!bucket) return false;
  try {
    const _id = typeof id === 'string' ? new ObjectId(id) : id;
    const stream = bucket.openDownloadStream(_id);
    res.setHeader('Content-Type', mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    stream.on('error', () => {
      try { res.status(404).json({ success: false, message: 'File missing in GridFS' }); } catch {}
    });
    stream.pipe(res);
    return true;
  } catch {
    return false;
  }
};

const ensureUploadDir = async () => {
  await mkdir(UPLOAD_DIR, { recursive: true });
};

const saveUploadedFile = async (file: any) => {
  await ensureUploadDir();
  const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`;
  const filePath = path.join(UPLOAD_DIR, safeName);
  await writeFile(filePath, file.buffer);
  return { storageName: safeName, filePath };
};

export const handleDocumentUpload: RequestHandler = async (req, res) => {
  try {
    // Get user from token
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token provided",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string };
    const userId = decoded.id;

    // Check if files were uploaded
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No files provided",
      });
    }

    // Handle multiple files
    const uploadedFiles: any[] = [];

    for (const file of req.files as any[]) {
      const { storageName } = await saveUploadedFile(file);

      const document = new Document({
        userId,
        originalName: file.originalname,
        filename: file.originalname,
        storageName,
        size: file.size,
        mimeType: file.mimetype || "application/octet-stream",
      });

      await document.save();

      uploadedFiles.push({
        id: document._id.toString(),
        userId: document.userId,
        originalName: document.originalName,
        filename: document.filename,
        storageName: document.storageName,
        size: document.size,
        uploadedAt: document.uploadedAt,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Successfully uploaded ${uploadedFiles.length} document(s)`,
      documents: uploadedFiles,
    });
  } catch (error) {
    console.error("Document upload error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred during upload",
    });
  }
};

export const handleGetDocuments: RequestHandler = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token provided",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string };
    const userId = decoded.id;

    // Get search query, file types, page, and limit from request
    const q = (req.query.q as string || "").trim();
    const fileTypesParam = (req.query.fileTypes as string || "").trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 25);

    // Parse file types filter
    const fileTypes = fileTypesParam
      ? fileTypesParam.split(",").map((t) => t.trim().toLowerCase()).filter((t) => t.length > 0)
      : [];

    // Build filter based on search query and file types
    let filter: any = { userId };
    let projection: any = {};
    let sort: any = { uploadedAt: -1 };

    // If search query exists, use text search
    if (q && q.length > 0) {
      filter.$text = { $search: q };
      projection = { score: { $meta: "textScore" } };
      sort = { score: { $meta: "textScore" } };
    }

    // Add file type filter if specified
    if (fileTypes.length > 0) {
      // Create a regex pattern to match file extensions
      const fileTypePatterns = fileTypes.map((type) => `\.${type}$`).join("|");
      filter.filename = { $regex: fileTypePatterns, $options: "i" };
    }

    console.log(`[Search] userId=${userId}, query="${q}", fileTypes=[${fileTypes.join(", ")}], page=${page}, limit=${limit}`);

    // Fetch total count and paginated results in parallel
    const [total, userDocuments] = await Promise.all([
      Document.countDocuments(filter),
      Document.find(filter, projection)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    const documents = userDocuments.map((doc: any) => ({
      id: doc._id.toString(),
      userId: doc.userId,
      originalName: doc.originalName,
      filename: doc.filename,
      storageName: doc.storageName,
      size: doc.size,
      uploadedAt: doc.uploadedAt,
    }));

    console.log(`[Search] Found ${documents.length} documents (total: ${total})`);

    return res.status(200).json({
      success: true,
      message: "Documents retrieved successfully",
      documents,
      results: documents, // for compatibility with new search endpoint
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error("Get documents error:", error);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

export const handleDownloadDocument: RequestHandler = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token provided",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string };
    const userId = decoded.id;
    const { documentId } = req.params;

    const document = await Document.findById(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (document.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to download this document",
      });
    }

    // Try GridFS id, embedded data, then disk
    const anyDoc: any = document as any;
    const gridId = anyDoc.gridFsId || anyDoc.gridfsId || anyDoc.fileId;
    if (gridId) {
      const ok = await streamGridFS(res, gridId, document.originalName, document.mimeType);
      if (ok) { return; }
    }
    const raw = anyDoc.data || anyDoc.fileData || anyDoc.buffer || anyDoc.content;
    if (raw) {
      const buf = typeof raw === 'string' ? Buffer.from(raw, 'base64') : Buffer.from(raw);
      res.setHeader('Content-Type', document.mimeType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${document.originalName}"`);
      res.status(200).send(buf);
      return;
    }
const storageName = document.storageName || document.filename;
    const filePath = path.join(UPLOAD_DIR, storageName);

    try {
      await access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: "File is missing on server",
      });
    }

    return res.download(filePath, document.originalName);
  } catch (error) {
    console.error("Download document error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred during download",
    });
  }
};

export const handleDeleteDocument: RequestHandler = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token provided",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string };
    const userId = decoded.id;
    const { documentId } = req.params;

    // Find and delete document from MongoDB
    const document = await Document.findById(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (document.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to delete this document",
      });
    }

    // Try GridFS id, embedded data, then disk
    const anyDoc: any = document as any;
    const gridId = anyDoc.gridFsId || anyDoc.gridfsId || anyDoc.fileId;
    if (gridId) {
      const ok = await streamGridFS(res, gridId, document.originalName, document.mimeType);
      if (ok) { return; }
    }
    const raw = anyDoc.data || anyDoc.fileData || anyDoc.buffer || anyDoc.content;
    if (raw) {
      const buf = typeof raw === 'string' ? Buffer.from(raw, 'base64') : Buffer.from(raw);
      res.setHeader('Content-Type', document.mimeType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${document.originalName}"`);
      res.status(200).send(buf);
      return;
    }
const storageName = document.storageName || document.filename;
    const filePath = path.join(UPLOAD_DIR, storageName);
    await rm(filePath, { force: true });

    await Document.deleteOne({ _id: documentId });

    return res.status(200).json({
      success: true,
      message: "Document deleted successfully",
    });
  } catch (error) {
    console.error("Delete document error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred during deletion",
    });
  }
};
