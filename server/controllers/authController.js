const bcrypt = require('bcrypt');
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');
const { generateOtp, hashOtp, otpMatches } = require('../utils/otp');
const { startSession, readSession, endSession, COOKIE_NAME } = require('../utils/token');

const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const UNVERIFIED_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
// Compared against when an email is unknown, so both cases take similar time.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const otpFields = (otp) => ({
    otp: hashOtp(otp),
    otpExpiry: new Date(Date.now() + OTP_TTL_MS),
    otpSentAt: new Date(),
    otpAttempts: 0,
});

const sendOtp = (email, otp) =>
    sendEmail({
        to: email,
        subject: 'Your NextMail AI Verification Code',
        text: `Your OTP code is ${otp}. It is valid for 10 minutes only.`,
    });

exports.register = async (req, res) => {
    const { username, email, password } = req.body;
    const duplicate = { message: 'Email already in use' };

    if (await User.exists({ email })) {
        return res.status(409).json(duplicate);
    }

    const otp = generateOtp();
    let user;
    try {
        user = await User.create({
            username,
            email,
            password,
            ...otpFields(otp),
            unverifiedExpiresAt: new Date(Date.now() + UNVERIFIED_TTL_MS),
        });
    } catch (error) {
        // Two sign-ups for the same email arrived at the same moment
        if (error.code === 11000) return res.status(409).json(duplicate);
        throw error;
    }

    try {
        await sendOtp(email, otp);
    } catch (error) {
        console.error('Could not send verification email:', error.message);
        // Remove the account so the person can simply try again
        await User.deleteOne({ _id: user._id });
        return res
            .status(503)
            .json({ message: 'We could not send the verification email. Please try again.' });
    }

    return res.status(201).json({ message: 'We sent a verification code to your email', email });
};

exports.verifyOtp = async (req, res) => {
    const { email, otp } = req.body;
    const invalid = { message: 'Invalid or expired code. Request a new one if needed.' };

    // Counting the attempt in the same query stops parallel guessing
    const user = await User.findOneAndUpdate(
        { email, isVerified: false, otpAttempts: { $not: { $gte: MAX_OTP_ATTEMPTS } } },
        { $inc: { otpAttempts: 1 } },
        { returnDocument: 'after' }
    ).select('+otp +otpExpiry');

    if (!user || !user.otpExpiry || user.otpExpiry < new Date() || !otpMatches(otp, user.otp)) {
        return res.status(400).json(invalid);
    }

    await User.updateOne(
        { _id: user._id },
        {
            $set: { isVerified: true },
            $unset: { otp: 1, otpExpiry: 1, otpSentAt: 1, otpAttempts: 1, unverifiedExpiresAt: 1 },
        }
    );

    startSession(res, user);
    return res.status(200).json({ message: 'Email verified successfully', user: user.toPublic() });
};

exports.resendOtp = async (req, res) => {
    const { email } = req.body;
    // Same answer whether or not the account exists
    const reply = { message: 'If that account needs verification, a new code has been sent.' };

    const otp = generateOtp();
    const user = await User.findOneAndUpdate(
        {
            email,
            isVerified: false,
            otpSentAt: { $not: { $gt: new Date(Date.now() - RESEND_COOLDOWN_MS) } },
        },
        { $set: otpFields(otp) }
    );

    if (user) {
        try {
            await sendOtp(email, otp);
        } catch (error) {
            console.error('Could not resend verification email:', error.message);
        }
    }

    return res.status(200).json(reply);
};

exports.login = async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password +isVerified');

    const passwordMatches = user
        ? await user.comparePassword(password)
        : await bcrypt.compare(password, DUMMY_HASH);

    if (!user || !passwordMatches) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!user.isVerified) {
        return res.status(403).json({
            message: 'Please verify your email first.',
            code: 'EMAIL_NOT_VERIFIED',
        });
    }

    startSession(res, user);
    return res.status(200).json({ message: 'Login successful', user: user.toPublic() });
};

exports.logout = async (req, res) => {
    const token = req.cookies[COOKIE_NAME];
    endSession(res);

    let session;
    try {
        session = token && readSession(token);
    } catch {
        session = null; // expired or invalid: clearing the cookie is enough
    }
    if (session) {
        await User.updateOne(
            { _id: session.id, tokenVersion: session.v === 0 ? { $in: [0, null] } : session.v },
            { $inc: { tokenVersion: 1 } }
        );
    }

    return res.status(200).json({ message: 'Logged out' });
};

exports.getMe = (req, res) => res.status(200).json({ user: req.user.toPublic() });
