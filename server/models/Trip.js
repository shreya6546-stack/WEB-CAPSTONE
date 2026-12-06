import mongoose from 'mongoose';

const tripSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      unique: true,
      sparse: true,
    },
    title: {
      type: String,
      required: [true, 'Trip title is required'],
      trim: true,
      maxlength: [120, 'Trip title cannot exceed 120 characters'],
    },
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: [true, 'Destination is required'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    travellers: {
      type: Number,
      required: [true, 'Number of travellers is required'],
      min: [1, 'At least 1 traveller is required'],
      max: [30, 'Maximum 30 travellers per trip'],
      default: 2,
    },
    budget: {
      type: Number,
      min: 0,
      default: 0,
    },
    preferences: {
      pace: { type: String, enum: ['Relaxed', 'Balanced', 'Packed'], default: 'Balanced' },
      accommodation: { type: String, default: 'Boutique Hotel' },
      interests: [{ type: String, trim: true }],
      notes: { type: String, trim: true, maxlength: 1000, default: '' },
    },
    status: {
      type: String,
      enum: ['Planning', 'Upcoming', 'Completed'],
      default: 'Planning',
    },
  },
  { timestamps: true }
);

tripSchema.pre('validate', function validateDates(next) {
  if (this.startDate && this.endDate && new Date(this.endDate) < new Date(this.startDate)) {
    this.invalidate('endDate', 'End date must be on or after start date');
  }
  next();
});

export default mongoose.model('Trip', tripSchema);
