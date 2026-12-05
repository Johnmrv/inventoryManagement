const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required.'],
      unique: true,
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters.'],
      maxlength: [80, 'Category name cannot exceed 80 characters.']
    },
    code: {
      type: String,
      required: [true, 'Category code is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Category code must be at least 2 characters.'],
      maxlength: [20, 'Category code cannot exceed 20 characters.']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters.'],
      default: ''
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Category', categorySchema);
