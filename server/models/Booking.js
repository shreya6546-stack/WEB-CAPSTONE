import mongoose from 'mongoose';

const travellerDetailSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Traveller name is required'], trim: true },
    age: { type: Number, min: 0, max: 120 },
    email: { type: String, trim: true, lowercase: true },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    packageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      required: true,
      index: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Travel start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'Travel end date is required'],
    },
    travellers: {
      type: Number,
      required: [true, 'Traveller count is required'],
      min: [1, 'At least 1 traveller is required'],
    },
    travellerDetails: {
      type: [travellerDetailSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one traveller detail record is required',
      },
    },
    specialRequests: {
      type: String,
      trim: true,
      maxlength: [500, 'Special requests cannot exceed 500 characters'],
      default: '',
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Rejected', 'Cancelled', 'Completed'],
      default: 'Pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Successful', 'Failed', 'Refunded'],
      default: 'Pending',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['Mock Card', 'Sandbox UPI', 'Test Bank Transfer'],
      default: 'Mock Card',
    },
    transactionId: {
      type: String,
      default: '',
    },
    bookingRef: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    statusNote: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Booking', bookingSchema);
