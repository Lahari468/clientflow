import mongoose from 'mongoose';

const clientSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Client name is required'], trim: true, maxlength: [100, 'Name is too long'] },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      unique: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    company: { type: String, trim: true, maxlength: [100, 'Company name is too long'], default: '' },
    phone: { type: String, trim: true, maxlength: [30, 'Phone number is too long'], default: '' },
    address: { type: String, trim: true, maxlength: [200, 'Address is too long'], default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Client', clientSchema);
