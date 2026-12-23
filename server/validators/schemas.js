const { z } = require('zod');

const email = z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .max(254, 'Email is too long')
    .pipe(z.email('Invalid email format'));

const registerSchema = z.object({
    username: z
        .string({ error: 'Full name is required' })
        .trim()
        .min(2, 'Full name must be at least 2 characters')
        .max(60, 'Full name cannot exceed 60 characters'),
    email,
    password: z
        .string({ error: 'Password is required' })
        .min(8, 'Password must be at least 8 characters')
        // bcrypt ignores everything after 72 bytes
        .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long'),
});

// No length rule here: accounts created earlier may have shorter passwords.
const loginSchema = z.object({
    email,
    password: z
        .string({ error: 'Password is required' })
        .min(1, 'Password is required')
        .max(200, 'Password is too long'),
});

const verifyOtpSchema = z.object({
    email,
    otp: z.string({ error: 'Code is required' }).regex(/^\d{6}$/, 'Enter the 6-digit code'),
});

const resendOtpSchema = z.object({ email });

const generateEmailSchema = z.object({
    prompt: z
        .string({ error: 'Prompt is required' })
        .trim()
        .min(1, 'Prompt cannot be empty')
        .max(2000, 'Prompt cannot exceed 2000 characters'),
});

module.exports = {
    registerSchema,
    loginSchema,
    verifyOtpSchema,
    resendOtpSchema,
    generateEmailSchema,
};
