import mongoose from 'mongoose';

const attractionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: 'Landmark' },
  },
  { _id: true }
);

const destinationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Destination name is required'],
      trim: true,
      maxlength: [100, 'Destination name cannot exceed 100 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true,
    },
    region: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      minlength: [20, 'Description must be at least 20 characters'],
    },
    images: {
      type: [String],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one destination image URL is required',
      },
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ['Mountains', 'Beaches', 'Historical Places', 'Cities', 'Adventure', 'Nature'],
        message: 'Invalid destination category',
      },
      index: true,
    },
    bestSeason: {
      type: String,
      required: [true, 'Best season to visit is required'],
      enum: {
        values: ['Spring', 'Summer', 'Autumn', 'Winter', 'Year-round'],
        message: 'Invalid season value',
      },
      index: true,
    },
    bestMonths: {
      type: String,
      trim: true,
      default: 'April – October',
    },
    attractions: [attractionSchema],
    averageBudget: {
      type: Number,
      min: 0,
      default: 1200,
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

destinationSchema.pre('validate', function generateSlug(next) {
  if (this.name && (!this.slug || this.isModified('name'))) {
    this.slug = `${this.name}-${this.country || ''}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

destinationSchema.index({ name: 'text', country: 'text', region: 'text', description: 'text' });

export default mongoose.model('Destination', destinationSchema);
