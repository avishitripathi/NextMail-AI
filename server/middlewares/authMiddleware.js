const User = require('../models/User');
const { COOKIE_NAME, readSession, endSession } = require('../utils/token');

const protect = async (req, res, next) => {
    const token = req.cookies[COOKIE_NAME];
    if (!token) {
        return res.status(401).json({ message: 'Please log in to continue' });
    }

    const reject = () => {
        endSession(res);
        return res.status(401).json({ message: 'Your session has expired. Please log in again.' });
    };

    let session;
    try {
        session = readSession(token);
    } catch {
        return reject();
    }

    // Check the database on every request: the user may be gone or logged out
    const user = await User.findById(session.id);
    if (!user || (user.tokenVersion || 0) !== session.v) {
        return reject();
    }

    req.user = user;
    return next();
};

module.exports = protect;
