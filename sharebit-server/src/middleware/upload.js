import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const isS3Configured = Boolean(
  process.env.AWS_REGION &&
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY &&
    process.env.AWS_S3_BUCKET
);

const isR2Configured = Boolean(
  !isS3Configured &&
    process.env.R2_ACCOUNT_ID &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_BUCKET_NAME
);

const isCloudConfigured = isS3Configured || isR2Configured;

const s3Client = isS3Configured
  ? new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    })
  : isR2Configured
    ? new S3Client({
        region: 'auto',
        endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: process.env.R2_ACCESS_KEY_ID,
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
        },
      })
    : null;

const uploadDir = path.resolve(process.env.UPLOAD_DIR || 'uploads');

if (!isCloudConfigured && !fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const generateFilename = (originalname) => {
  const ext = path.extname(originalname).toLowerCase();
  const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  return `food-${uniqueSuffix}${ext}`;
};

const storage = isCloudConfigured
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, uploadDir);
      },
      filename: (req, file, cb) => {
        cb(null, generateFilename(file.originalname));
      },
    });

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, WEBP, and GIF images are permitted.'), false);
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per file
    files: 5, // Max 5 images
  },
  fileFilter,
});

export const formatUploadedImages = async (req) => {
  if (!req.files || req.files.length === 0) return [];

  if (isS3Configured && s3Client) {
    const bucket = process.env.AWS_S3_BUCKET;
    const region = process.env.AWS_REGION;
    const publicBaseUrl = (
      process.env.AWS_S3_PUBLIC_URL || `https://${bucket}.s3.${region}.amazonaws.com`
    ).replace(/\/$/, '');

    return Promise.all(
      req.files.map(async (file) => {
        const key = `food/${generateFilename(file.originalname)}`;
        await s3Client.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
          })
        );

        return {
          url: `${publicBaseUrl}/${key}`,
          originalName: file.originalname,
          size: file.size,
          mimeType: file.mimetype,
        };
      })
    );
  }

  if (isR2Configured && s3Client) {
    const publicBaseUrl = (
      process.env.R2_PUBLIC_URL ||
      `https://${process.env.R2_BUCKET_NAME}.${process.env.R2_ACCOUNT_ID}.r2.dev`
    ).replace(/\/$/, '');

    return Promise.all(
      req.files.map(async (file) => {
        const key = `food/${generateFilename(file.originalname)}`;
        await s3Client.send(
          new PutObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
          })
        );

        return {
          url: `${publicBaseUrl}/${key}`,
          originalName: file.originalname,
          size: file.size,
          mimeType: file.mimetype,
        };
      })
    );
  }

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  return req.files.map((file) => ({
    url: `${baseUrl}/uploads/${file.filename}`,
    originalName: file.originalname,
    size: file.size,
    mimeType: file.mimetype,
  }));
};
