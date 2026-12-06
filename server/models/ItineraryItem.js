import mongoose from 'mongoose';

const itineraryItemSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    dayNumber: {
      type: Number,
      required: [true, 'Day number is required'],
      min: [1, 'Day number must be at least 1'],
    },
    title: {
      type: String,
      required: [true, 'Activity title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      enum: ['Sightseeing', 'Dining', 'Transport', 'Stay', 'Activity'],
      default: 'Sightseeing',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [800, 'Description cannot exceed 800 characters'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    time: {
      type: String,
      trim: true,
      default: '09:00',
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

itineraryItemSchema.index({ tripId: 1, dayNumber: 1, order: 1 });

export default mongoose.model('ItineraryItem', itineraryItemSchema);
