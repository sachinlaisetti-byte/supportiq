/**
 * tickets/reply.model.js - Mongoose schema for Replies on support tickets.
 * Talks to: tickets/ticket.model.js and auth/user.model.js.
 */

const mongoose = require('mongoose');

const replySchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: [true, 'Ticket reference is required'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author reference is required'],
    },
    message: {
      type: String,
      required: [true, 'Reply message is required'],
      trim: true,
    },
    isAiDraft: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Reply', replySchema);
