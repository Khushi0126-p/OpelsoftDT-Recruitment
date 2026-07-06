const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const {
  createRequirement,
  getPublicRequirements,
  getRequirementById,
  applyToRequirement,
  parseJD,
} = require('../controllers/requirementController');

const router = express.Router();

// Temp directory for JD uploads before they're parsed and deleted
const uploadDir = path.join(__dirname, '..', '..', 'tmp', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.pdf', '.docx', '.doc', '.txt'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, DOCX, DOC, and TXT files are allowed.'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB cap
});

// POST /api/requirements  -> create a new requirement
router.post('/', createRequirement);

// GET /api/requirements/public  -> public job feed
router.get('/public', getPublicRequirements);

// POST /api/requirements/parse-jd  -> upload + parse a JD file, field name "jdFile"
router.post('/parse-jd', upload.single('jdFile'), parseJD);

// GET /api/requirements/:id  -> single job details
router.get('/:id', getRequirementById);

// POST /api/requirements/:id/apply  -> submit candidate application
router.post('/:id/apply', upload.single('resume'), applyToRequirement);

// Surface Multer errors (e.g. bad file type, size limit) as clean JSON
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err) {
    return res.status(400).json({ success: false, message: err.message });
  }
  next();
});

module.exports = router;
