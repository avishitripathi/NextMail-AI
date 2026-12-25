const mongoose = require('mongoose');

const connectDB = async (uri) => {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log('MongoDB connected successfully');
};

module.exports = connectDB;
