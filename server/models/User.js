const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: true,
            select: false,
        },
        username: {
            type: String,
            required: true,
            trim: true,
        },
        isVerified: {
            type: Boolean,
            default: false,
            select: false,
        },
        otp: { type: String, select: false },
        otpExpiry: { type: Date, select: false },
        otpSentAt: { type: Date, select: false },
        otpAttempts: { type: Number, default: 0, select: false },
        // Increased on logout, which invalidates every token issued before it
        tokenVersion: { type: Number, default: 0 },
        // Set only while unverified. MongoDB deletes the account after this time.
        unverifiedExpiresAt: { type: Date, select: false, expires: 0 },
    },
    { timestamps: true }
);

// Hash the password before saving
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 12);
});

// Compare a login attempt with the stored hash
userSchema.methods.comparePassword = function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

// The only user fields that are ever sent to the browser
userSchema.methods.toPublic = function () {
    return { id: String(this._id), username: this.username, email: this.email };
};

module.exports = mongoose.model('User', userSchema);
