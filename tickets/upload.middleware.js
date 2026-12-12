/**
 * tickets/upload.middleware.js - Multer configuration for ticket attachments.
 * Talks to: uploads/ directory and tickets/ticket.routes.js.
 */

const path = require('path');
const multer = require('multer');
const ApiError = require('../middleware/ApiError');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `ticket-${req.params.id}-${uniqueSuffix}${ext}`);
  },
});

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.pdf', '.txt']);

/**
 * Filters uploaded files to allow only jpg, png, pdf, and txt.
 */
function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return cb(new ApiError(400, 'Invalid file type. Only jpg, png, pdf, and txt are allowed.'));
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB max
  },
});

module.exports = upload;
