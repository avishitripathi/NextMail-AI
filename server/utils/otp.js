const crypto = require('crypto');
const { env } = require('../config/env');

const generateOtp = () => String(crypto.randomInt(100000, 1000000));

// Only a keyed hash of the code is stored in the database.
const hashOtp = (otp) => crypto.createHmac('sha256', env.jwtSecret).update(otp).digest('hex');

const otpMatches = (otp, storedHash) => {
    const expected = Buffer.from(hashOtp(otp));
    const actual = Buffer.from(storedHash || '');
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
};

module.exports = { generateOtp, hashOtp, otpMatches };
