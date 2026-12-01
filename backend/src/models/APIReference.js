const mongoose = require('mongoose');

const headerSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    value: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const apiReferenceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'API name is required'],
      trim: true,
      maxlength: [150, 'API name cannot exceed 150 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    baseUrl: {
      type: String,
      required: [true, 'Base URL is required'],
      trim: true,
    },
    endpoint: {
      type: String,
      default: '/',
      trim: true,
    },
    method: {
      type: String,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
      default: 'GET',
      uppercase: true,
    },
    authType: {
      type: String,
      enum: ['None', 'Bearer Token', 'API Key', 'Basic Auth', 'OAuth 2.0', 'Custom'],
      default: 'None',
    },
    headers: {
      type: [headerSchema],
      default: [],
    },
    exampleRequest: {
      type: String,
      default: '',
    },
    exampleResponse: {
      type: String,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    lastAccessedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('APIReference', apiReferenceSchema);
