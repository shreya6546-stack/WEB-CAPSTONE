import mongoose from 'mongoose';

const availableDateSchema = new mongoose.Schema(
  {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    spotsAvailable: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

const packageSchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Provider reference is required'],
      index: true,
    },
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: [true, 'Destination reference is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Package title is required'],
      trim: true,
      maxlength: [140, 'Package title cannot exceed 140 characters'],
    },
    type: {
      type: String,
      enum: ['Tour Package', 'Hotel Stay', 'Activity', 'Expedition'],
      default: 'Tour Package',
    },
    description: {
      type: String,
      required: [true, 'Package description is required'],
      minlength: [20, 'Description must be at least 20 characters'],
    },
    durationDays: {
      type: Number,
      required: [true, 'Duration in days is required'],
      min: [1, 'Duration must be at least 1 day'],
      max: [60, 'Duration cannot exceed 60 days'],
    },
    inclusions: [{ type: String, trim: true }],
    exclusions: [{ type: String, trim: true }],
    price: {
      type: Number,
      required: [true, 'Price per traveller is required'],
      min: [1, 'Price must be greater than 0'],
      index: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Maximum capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      default: 12,
    },
    availableDates: [availableDateSchema],
    images: {
      type: [String],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one package image is required',
      },
    },
    status: {
      type: String,
      enum: ['Available', 'Limited', 'Unavailable'],
      default: 'Available',
      index: true,
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

packageSchema.index({ title: 'text', description: 'text' });

export default mongoose.model('Package', packageSchema);
