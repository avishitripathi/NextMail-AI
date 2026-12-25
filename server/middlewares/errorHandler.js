const notFound = (req, res) => {
    res.status(404).json({ message: 'Route not found' });
};

// Every unexpected error ends up here. Details are logged on the server only.
// Express recognises an error handler by its four arguments.
const errorHandler = (error, req, res, next) => {
    if (res.headersSent) return next(error);

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'Request body is not valid JSON' });
    }
    if (error.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Request body is too large' });
    }

    console.error(`${req.method} ${req.path} failed:`, error.message);
    return res.status(500).json({ message: 'Something went wrong. Please try again.' });
};

module.exports = { notFound, errorHandler };
