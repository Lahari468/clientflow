import mongoose from 'mongoose';

export const PROJECT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed'];

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Project title is required'], trim: true, maxlength: [120, 'Title is too long'] },
    description: { type: String, trim: true, maxlength: [2000, 'Description is too long'], default: '' },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: [true, 'Client is required'], index: true },
    startDate: { type: Date, required: [true, 'Start date is required'] },
    deadline: { type: Date, required: [true, 'Deadline is required'] },
    status: {
      type: String,
      enum: { values: PROJECT_STATUSES, message: `Status must be one of: ${PROJECT_STATUSES.join(', ')}` },
      default: 'Planning',
      index: true,
    },
  },
  { timestamps: true }
);

projectSchema.pre('validate', function () {
  if (this.startDate && this.deadline && this.deadline < this.startDate) {
    this.invalidate('deadline', 'Deadline cannot be before the start date');
  }
});

export default mongoose.model('Project', projectSchema);
