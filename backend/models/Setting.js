import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'global',
    },
    companyName: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Autoz Fleet',
    },
    currencySymbol: {
      type: String,
      trim: true,
      maxlength: 6,
      default: '₹',
    },
    dateFormat: {
      type: String,
      enum: ['DD MMM YYYY', 'YYYY-MM-DD', 'DD/MM/YYYY'],
      default: 'DD MMM YYYY',
    },
    defaultDailyTarget: {
      type: Number,
      min: 0,
      default: 1000,
    },
    supportPhone: {
      type: String,
      trim: true,
      maxlength: 24,
      default: '+91 98765 43210',
    },
    supportEmail: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'support@autoz.app',
    },
    address: {
      type: String,
      trim: true,
      maxlength: 200,
      default: 'Bengaluru, Karnataka, India',
    },
    notificationPrefs: {
      earningAlerts: { type: Boolean, default: true },
      paymentAlerts: { type: Boolean, default: true },
      securityAlerts: { type: Boolean, default: true },
    },
    lastBackupExportAt: {
      type: Date,
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Setting = mongoose.model('Setting', settingSchema);
export default Setting;
