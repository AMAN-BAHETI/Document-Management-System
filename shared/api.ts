/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

/**
 * Authentication-related types
 */
export interface User {
  id: string;
  email: string;
  name: string;
}

export interface SignUpRequest {
  email: string;
  password: string;
  name: string;
}

export interface SignUpResponse {
  success: boolean;
  message: string;
  user?: User;
}

export interface SignInRequest {
  email: string;
  password: string;
}

export interface SignInResponse {
  success: boolean;
  message: string;
  user?: User;
  token?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user?: User;
}

/**
 * Document-related types
 */
export interface DocumentMetadata {
  id: string;
  originalName: string;
  filename: string;
  size: number;
  uploadedAt: string;
}

export interface DocumentUploadResponse {
  success: boolean;
  message: string;
  documents?: DocumentMetadata[];
}

export interface DocumentListResponse {
  success: boolean;
  message: string;
  documents: DocumentMetadata[];
  total: number;
}
