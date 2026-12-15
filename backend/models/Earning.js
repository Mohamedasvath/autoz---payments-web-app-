import mongoose from 'mongoose';

const editHistorySchema = new mongoose.Schema(
  {
    previousAmount: { type: Number, required: true },
    newAmount: { type: Number, required: true },
    previousDateString: { type: String, required: true },
    newDateString: { type: String, required: true },
    previousDescription: { type: String, default: '' },
    newDescription: { type: String, default: '' },
    reason: { type: String, trim: true, maxlength: 200, default: 'Updated by admin' },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    editedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const earningSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
      index: true,
    },
    date: {
      type: Date,
      required: [true, 'Earning date is required'],
    },
    dateString: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'],
    },
    year: {
      type: Number,
      required: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
      max: [10000000, 'Amount exceeds allowed limit'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [240, 'Description cannot exceed 240 characters'],
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    editHistory: {
      type: [editHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

earningSchema.index({ ownerId: 1, dateString: -1 });
earningSchema.index({ ownerId: 1, year: 1, month: 1 });
earningSchema.index({ dateString: -1, createdAt: -1 });

const Earning = mongoose.model('Earning', earningSchema);
export default Earning;
