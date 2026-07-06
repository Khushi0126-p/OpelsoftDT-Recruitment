const fs = require('fs');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const supabase = require('../config/supabase');

const ALLOWED_WORK_TYPES = ['onsite', 'remote', 'hybrid'];
const ALLOWED_STATUSES = ['new', 'active', 'submitted', 'on hold', 'closed'];
const RESUME_BUCKET = 'resumes';

function normalizeRequirement(row = {}) {
  return {
    id: row.id,
    jobTitle: row.job_title ?? row.jobTitle ?? '',
    client: row.client ?? '',
    location: row.location ?? '',
    contractDuration: row.contract_duration ?? row.contractDuration ?? '',
    rate: row.rate ?? '',
    owner: row.owner ?? '',
    sourceContact: row.source_contact ?? row.sourceContact ?? '',
    notes: row.notes ?? '',
    workType: row.work_type ?? row.workType ?? 'onsite',
    status: row.status ?? 'new',
    compiledJD: row.compiled_jd ?? row.compiledJD ?? '',
    createdAt: row.created_at ?? row.createdAt ?? null,
  };
}

function normalizeRequirements(rows = []) {
  return rows.map(normalizeRequirement);
}

async function ensureResumeBucket() {
  try {
    const { error } = await supabase.storage.getBucket(RESUME_BUCKET);
    if (!error) {
      return;
    }

    if (error.status === 404) {
      const { error: createError } = await supabase.storage.createBucket(RESUME_BUCKET, {
        public: true,
        fileSizeLimit: '10485760',
        allowedMimeTypes: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'],
      });

      if (createError && !createError.message?.includes('already exists')) {
        throw createError;
      }
    } else {
      throw error;
    }
  } catch (error) {
    if (!error?.message?.includes('already exists')) {
      throw error;
    }
  }
}

/**
 * @desc    Create a new job requirement
 * @route   POST /api/requirements
 * @access  Private (Recruiter)
 */
exports.createRequirement = async (req, res) => {
  try {
    const {
      jobTitle,
      client,
      location,
      contractDuration,
      rate,
      owner,
      sourceContact,
      notes,
      workType,
      status,
      compiledJD,
    } = req.body;

    if (!jobTitle || !jobTitle.trim()) {
      return res.status(400).json({ success: false, message: 'Job title is required.' });
    }

    if (workType && !ALLOWED_WORK_TYPES.includes(workType)) {
      return res.status(400).json({ success: false, message: `workType must be one of: ${ALLOWED_WORK_TYPES.join(', ')}` });
    }
    if (status && !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: `status must be one of: ${ALLOWED_STATUSES.join(', ')}` });
    }

    const { data: requirement, error } = await supabase
      .from('requirements')
      .insert([
        {
          job_title: jobTitle.trim(),
          client: client ? client.trim() : null,
          location,
          contract_duration: contractDuration,
          rate,
          owner,
          source_contact: sourceContact,
          notes,
          work_type: workType,
          status,
          compiled_jd: compiledJD,
        },
      ])
      .select()
      .single();

    if (error) {
      throw error;
    }

    return res.status(201).json({ success: true, data: normalizeRequirement(requirement) });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    console.error('Error creating requirement:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while creating the requirement.',
    });
  }
};

/**
 * @desc    Get all open/active requirements for the public-facing feed
 * @route   GET /api/requirements/public
 * @access  Public
 */
exports.getPublicRequirements = async (req, res) => {
  try {
    const { data: requirements, error } = await supabase
      .from('requirements')
      .select(`
        id,
        job_title,
        client,
        location,
        contract_duration,
        rate,
        work_type,
        status,
        compiled_jd,
        created_at
      `)
      .in('status', ['new', 'active', 'submitted'])
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      count: requirements.length,
      data: normalizeRequirements(requirements),
    });
  } catch (error) {
    console.error('Error fetching public requirements:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching job requirements.',
    });
  }
};

/**
 * @desc    Get one requirement by id
 * @route   GET /api/requirements/:id
 * @access  Public
 */
exports.getRequirementById = async (req, res) => {
  try {
    const { data: requirement, error } = await supabase
      .from('requirements')
      .select(`
        id,
        job_title,
        client,
        location,
        contract_duration,
        rate,
        owner,
        source_contact,
        notes,
        work_type,
        status,
        compiled_jd,
        created_at
      `)
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!requirement) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    return res.status(200).json({ success: true, data: normalizeRequirement(requirement) });
  } catch (error) {
    console.error('Error fetching requirement:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching the job details.',
    });
  }
};

/**
 * @desc    Submit a candidate application for a requirement
 * @route   POST /api/requirements/:id/apply
 * @access  Public
 */
exports.applyToRequirement = async (req, res) => {
  let uploadedFilePath = null;

  try {
    const requirementId = req.params.id;

    const { data: requirementCheck, error: requirementError } = await supabase
      .from('requirements')
      .select('id')
      .eq('id', requirementId)
      .maybeSingle();

    if (requirementError) {
      throw requirementError;
    }

    if (!requirementCheck) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }

    const {
      candidateName,
      email,
      phone,
      currentLocation,
      experience,
      currentCompany,
      currentCtc,
      expectedCtc,
      noticePeriod,
      linkedin,
      portfolio,
      coverLetter,
    } = req.body;

    if (!candidateName?.trim() || !email?.trim() || !phone?.trim()) {
      return res.status(400).json({ success: false, message: 'Full name, email, and phone number are required.' });
    }

    let resumeUrl = null;

    if (req.file) {
      uploadedFilePath = req.file.path;
      await ensureResumeBucket();

      const safeFileName = `${Date.now()}-${req.file.originalname.replace(/\s+/g, '-')}`;
      const fileBuffer = fs.readFileSync(uploadedFilePath);

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(RESUME_BUCKET)
        .upload(safeFileName, fileBuffer, {
          contentType: req.file.mimetype,
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: publicUrlData } = supabase.storage.from(RESUME_BUCKET).getPublicUrl(safeFileName);
      resumeUrl = publicUrlData?.publicUrl || null;
    }

    const { data: application, error } = await supabase
      .from('job_applications')
      .insert([
        {
          requirement_id: requirementId,
          candidate_name: candidateName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          current_location: currentLocation?.trim() || null,
          experience: experience?.trim() || null,
          current_company: currentCompany?.trim() || null,
          current_ctc: currentCtc?.trim() || null,
          expected_ctc: expectedCtc?.trim() || null,
          notice_period: noticePeriod?.trim() || null,
          linkedin: linkedin?.trim() || null,
          portfolio: portfolio?.trim() || null,
          cover_letter: coverLetter?.trim() || null,
          resume_url: resumeUrl,
        },
      ])
      .select()
      .single();

    if (error) {
      throw error;
    }

    return res.status(201).json({
      success: true,
      data: application,
      message: 'Application submitted successfully.',
    });
  } catch (error) {
    console.error('Error submitting application:', error);

    if (error?.message?.includes('job_applications')) {
      return res.status(500).json({
        success: false,
        message: 'The job_applications table is missing. Please create it in Supabase before submitting applications.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Server error while submitting the application.',
    });
  } finally {
    if (uploadedFilePath) {
      fs.unlink(uploadedFilePath, (err) => {
        if (err) console.error('Failed to delete temp upload file:', err);
      });
    }
  }
};

/**
 * @desc    Parse an uploaded JD file (PDF or DOCX) and return the extracted text
 * @route   POST /api/requirements/parse-jd
 * @access  Private (Recruiter)
 *
 * Expects a single file on the multipart field name "jdFile" (see routes/requirementRoutes.js
 * for the Multer configuration that writes the upload to a temp directory first).
 */
exports.parseJD = async (req, res) => {
  let uploadedFilePath = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file was uploaded. Please attach a PDF or DOCX file.',
      });
    }

    uploadedFilePath = req.file.path;
    const originalName = req.file.originalname.toLowerCase();
    const fileBuffer = fs.readFileSync(uploadedFilePath);

    let extractedText = '';

    if (originalName.endsWith('.pdf')) {
      const pdfData = await pdfParse(fileBuffer);
      extractedText = pdfData.text;
    } else if (originalName.endsWith('.docx')) {
      const result = await mammoth.extractRawText({ buffer: fileBuffer });
      extractedText = result.value;
    } else if (originalName.endsWith('.doc')) {
      return res.status(400).json({
        success: false,
        message: 'Legacy .doc files are not supported. Please convert to .docx or .pdf and try again.',
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Unsupported file type. Please upload a PDF or DOCX file.',
      });
    }

    extractedText = extractedText
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (!extractedText) {
      return res.status(422).json({
        success: false,
        message: 'The file was processed but no readable text could be extracted from it.',
      });
    }

    return res.status(200).json({
      success: true,
      text: extractedText,
      fileName: req.file.originalname,
    });
  } catch (error) {
    console.error('Error parsing JD file:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while parsing the uploaded document.',
    });
  } finally {
    if (uploadedFilePath) {
      fs.unlink(uploadedFilePath, (err) => {
        if (err) console.error('Failed to delete temp upload file:', err);
      });
    }
  }
};
