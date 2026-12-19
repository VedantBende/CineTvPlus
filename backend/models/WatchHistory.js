import mongoose from 'mongoose';

const watchHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mediaId: {
      type: String,
      required: true,
      trim: true,
    },
    mediaType: {
      type: String,
      enum: ['movie', 'tv', 'anime'],
      required: true,
    },
    season: {
      type: Number,
      default: null,
      min: 1,
    },
    episode: {
      type: Number,
      default: null,
      min: 1,
    },
    currentTime: {
      type: Number, // seconds
      required: true,
      default: 0,
      min: 0,
    },
    duration: {
      type: Number, // seconds
      default: 0,
      min: 0,
    },
    progress: {
      type: Number, // percentage (0-100)
      required: true,
      default: 0,
      min: 0,
      max: 100,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    lastWatchedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Unique per user/media/season/episode (movies store season: null, episode: null)
watchHistorySchema.index({ userId: 1, mediaId: 1, season: 1, episode: 1 }, { unique: true });
watchHistorySchema.index({ userId: 1, lastWatchedAt: -1 });
watchHistorySchema.index({ userId: 1, completed: 1 });

export function computeWatchProgress(currentTime, duration) {
  const safeCurrent = Math.max(0, Number(currentTime) || 0);
  const safeDuration = Math.max(0, Number(duration) || 0);
  if (safeDuration <= 0) {
    return { progress: 0, completed: false };
  }
  const progress = Math.min(100, Math.max(0, Math.round((safeCurrent / safeDuration) * 100)));
  return { progress, completed: progress >= 90 };
}

watchHistorySchema.pre('save', function () {
  if (this.duration > 0) {
    const computed = computeWatchProgress(this.currentTime, this.duration);
    this.progress = computed.progress;
    if (computed.completed) {
      this.completed = true;
    }
  }
  this.lastWatchedAt = new Date();
});

const WatchHistory = mongoose.model('WatchHistory', watchHistorySchema);

export default WatchHistory;
