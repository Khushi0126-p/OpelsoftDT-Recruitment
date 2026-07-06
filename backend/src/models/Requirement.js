const mongoose = require('mongoose');

const requirementSchema = new mongoose.Schema(
  {
    jobTitle: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
    },
    client: {
      type: String,
      required: [true, 'Client/Vendor name is required'],
      trim: true,
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    contractDuration: {
      type: String,
      trim: true,
      default: '',
    },
    rate: {
      type: String,
      trim: true,
      default: '',
    },
    owner: {
      type: String,
      trim: true,
      default: '',
    },
    sourceContact: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    workType: {
      type: String,
      enum: ['onsite', 'remote', 'hybrid'],
      default: 'onsite',
    },
    status: {
      type: String,
      enum: ['new', 'active', 'submitted', 'on hold', 'closed'],
      default: 'new',
    },
    compiledJD: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt automatically
  }
);

// Helpful indexes for the public feed and recruiter dashboard
requirementSchema.index({ status: 1, createdAt: -1 });
requirementSchema.index({ jobTitle: 'text', client: 'text', compiledJD: 'text' });

module.exports = mongoose.model('Requirement', requirementSchema);
