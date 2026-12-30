const mongoose = require('mongoose');

const facebookSchema = new mongoose.Schema(
  {
    facebookLink: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['page', 'post'],
      default: 'post',
    },
  },
  { timestamps: true }
);

const facebookModel = mongoose.model('facebook', facebookSchema);
module.exports = facebookModel;
