
import multer from "multer";
import path from "path";

// Store uploaded PDF in memory
const storage = multer.memoryStorage();

// Allow only PDF files
const fileFilter = (req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();

  if (
    extension !== ".pdf" ||
    file.mimetype !== "application/pdf"
  ) {
    return callback(new Error("Only PDF files are allowed"));
  }

  callback(null, true);
};

// Configure PDF upload
const pdfUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // Maximum 10 MB
  },
});

export default pdfUpload;
