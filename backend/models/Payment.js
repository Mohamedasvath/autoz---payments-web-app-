import mongoose from 'mongoose';

export const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer'];

const paymentEditHistorySchema = new mongoose.Schema(
  {
    previousCustomerName: { type: String, default: '' },
    newCustomerName: { type: String, default: '' },
    previousAmount: { type: Number, required: true },
    newAmount: { type: Number, required: true },
    previousDateString: { type: String, required: true },
    newDateString: { type: String, required: true },
    previousMethod: { type: String, required: true },
    newMethod: { type: String, required: true },
    previousTransactionRef: { type: String, default: '' },
    newTransactionRef: { type: String, default: '' },
    previousDescription: { type: String, default: '' },
    newDescription: { type: String, default: '' },
    reason: { type: String, trim: true, maxlength: 200, default: 'Updated by owner' },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    editedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
      index: true,
    },
    customerName: {
      type: String,
      trim: true,
      maxlength: [120, 'Customer name cannot exceed 120 characters'],
      default: '',
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: [0.01, 'Payment amount must be greater than zero'],
      max: [10000000, 'Payment amount exceeds allowed limit'],
    },
    date: {
      type: Date,
      required: [true, 'Payment date is required'],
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
    method: {
      type: String,
      enum: {
        values: PAYMENT_METHODS,
        message: 'Payment method must be Cash, UPI, Card, or Bank Transfer',
      },
      required: [true, 'Payment method is required'],
    },
    transactionRef: {
      type: String,
      trim: true,
      maxlength: [100, 'Transaction reference cannot exceed 100 characters'],
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [240, 'Description cannot exceed 240 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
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
    idempotencyKey: {
      type: String,
      trim: true,
      default: undefined,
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
    editHistory: {
      type: [paymentEditHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ ownerId: 1, dateString: -1 });
paymentSchema.index({ ownerId: 1, status: 1, year: 1, month: 1 });
paymentSchema.index({ dateString: -1, createdAt: -1 });
paymentSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
