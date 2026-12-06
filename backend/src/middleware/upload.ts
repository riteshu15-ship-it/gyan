import multer, { type FileFilterCallback } from 'multer';
import type { Request } from 'express';
import { AppError } from '../utils/AppError.js';

// Use memory storage so files are held in RAM buffer and streamed to Cloudinary
const storage = multer.memoryStorage();

const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

function fileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
): void {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      AppError.badRequest(
        'Invalid file format. Only JPEG, PNG, and WebP images are allowed.'
      )
    );
  }
}

export const uploadImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
});

/** Question import files: small CSV text files only (1 MB covers well over 500 questions). */
const csvMimeTypes = ['text/csv', 'application/csv', 'application/vnd.ms-excel', 'text/plain', 'application/octet-stream'];

export const uploadCsv = multer({
  storage,
  fileFilter: (_req: Request, file: Express.Multer.File, cb: FileFilterCallback): void => {
    const looksLikeCsv = file.originalname.toLowerCase().endsWith('.csv') && csvMimeTypes.includes(file.mimetype);
    if (looksLikeCsv) cb(null, true);
    else cb(AppError.badRequest('Upload a .csv file. In Excel choose File > Save As > "CSV UTF-8".'));
  },
  limits: { fileSize: 1024 * 1024, files: 1 },
});
