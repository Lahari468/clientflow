import mongoose from 'mongoose';

export const TASK_STATUSES = ['Pending', 'In Progress', 'Completed'];

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Task title is required'], trim: true, maxlength: [150, 'Title is too long'] },
    description: { type: String, trim: true, maxlength: [1000, 'Description is too long'], default: '' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: [true, 'Project is required'], index: true },
    dueDate: { type: Date, default: null },
    status: {
      type: String,
      enum: { values: TASK_STATUSES, message: `Status must be one of: ${TASK_STATUSES.join(', ')}` },
      default: 'Pending',
      index: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Task', taskSchema);
