import mongoose, { Schema, Document } from "mongoose";

export interface IDocument extends Document {
  _id: string;
  userId: string;
  originalName: string;
  filename: string;
  storageName?: string;
  size: number;
  mimeType: string;
  uploadedAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<IDocument>(
  {
    userId: {
      type: String,
      required: [true, "User ID is required"],
      index: true,
    },
    originalName: {
      type: String,
      required: [true, "Original filename is required"],
    },
    filename: {
      type: String,
      required: [true, "Filename is required"],
    },
    storageName: {
      type: String,
      default: "",
    },
    size: {
      type: Number,
      required: [true, "File size is required"],
    },
    mimeType: {
      type: String,
      required: [true, "MIME type is required"],
      default: "application/octet-stream",
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
documentSchema.index({ userId: 1, uploadedAt: -1 });

// Text index for search functionality across document fields
documentSchema.index({ originalName: "text", filename: "text", mimeType: "text" });

export const Document =
  mongoose.models.Document || mongoose.model<IDocument>("Document", documentSchema);
