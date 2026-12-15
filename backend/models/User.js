import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    shopName: {
      type: String,
      trim: true,
      maxlength: [100, 'Shop name cannot exceed 100 characters'],
      default: '',
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      default: undefined,
      validate: {
        validator(val) {
          if (val === undefined || val === null || val === '') return this.role !== 'admin';
          return /^\S+@\S+\.\S+$/.test(val);
        },
        message: 'Please provide a valid email address',
      },
    },
    phone: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      maxlength: [20, 'Mobile number cannot exceed 20 characters'],
      default: undefined,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['admin', 'owner'],
      required: true,
      default: 'owner',
    },
    vehicleNumber: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [30, 'Vehicle number cannot exceed 30 characters'],
      default: '',
    },
    vehicleModel: {
      type: String,
      trim: true,
      maxlength: [60, 'Vehicle model cannot exceed 60 characters'],
      default: '',
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
    termsAcceptedAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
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
    sessionVersion: {
      type: Number,
      default: 1,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    lockUntil: {
      type: Date,
      default: null,
      select: false,
    },
    resetTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    resetTokenExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('validate', function normalizeEmptyContacts() {
  if (typeof this.email === 'string' && this.email.trim() === '') {
    this.email = undefined;
  }
  if (typeof this.phone === 'string' && this.phone.trim() === '') {
    this.phone = undefined;
  }
});

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ name: 'text', email: 'text', vehicleNumber: 'text', phone: 'text' });

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
};

userSchema.statics.hashPassword = async function hashPassword(plainPassword) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plainPassword, salt);
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.failedLoginAttempts;
    delete ret.lockUntil;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);
export default User;
