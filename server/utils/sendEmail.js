const axios = require('axios');
const nodemailer = require('nodemailer');

// Brevo's HTTPS API works on hosts that block SMTP ports (such as Render's free plan).
const sendWithBrevo = ({ to, subject, text }) =>
    axios.post(
        'https://api.brevo.com/v3/smtp/email',
        {
            sender: { name: 'NextMail AI', email: process.env.EMAIL_FROM || process.env.EMAIL_USER },
            to: [{ email: to }],
            subject,
            textContent: text,
        },
        { headers: { 'api-key': process.env.BREVO_API_KEY }, timeout: 15000 }
    );

const sendWithGmail = ({ to, subject, text }) => {
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
    });

    return transporter.sendMail({ from: process.env.EMAIL_USER, to, subject, text });
};

const sendEmail = async (message) => {
    if (process.env.BREVO_API_KEY) {
        await sendWithBrevo(message);
    } else if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        await sendWithGmail(message);
    } else {
        throw new Error('No email provider is configured');
    }
};

module.exports = sendEmail;
