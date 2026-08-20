const mongoose = require('mongoose');

const oauthAccountSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  provider: {
    type: String,
    required: true,
    default: 'google',
  },
  accessToken: {
    type: String,
    required: true,
  },
  refreshToken: {
    type: String,
  },
  expiresAt: {
    type: Date,
  },
}, {
  timestamps: true,
});

oauthAccountSchema.index({ userId: 1, provider: 1 }, { unique: true });

module.exports = mongoose.model('OAuthAccount', oauthAccountSchema);
