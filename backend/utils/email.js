
const { Resend } = require('resend');
require('dotenv').config();

const resend = new Resend(process.env.RESEND_API_KEY);


const sendEmail = async ({ to, subject, html, text }) => {
    if (!process.env.RESEND_API_KEY) {
        throw new Error('RESEND_API_KEY is not configured');
    }

    const { data, error } = await resend.emails.send({
        from: process.env.RESEND_FROM,
        to: [to],
        subject,
        html,
        text
    });

    if (error) {
        console.error('Resend email error:', error);
        throw new Error(error.message);
    }

    console.log('Email sent successfully:', data.id);
    return data;
};

const sendBookingEmail = async (userEmail, userName, eventTitle) => {
    return sendEmail({
        to: userEmail,
        subject: `Booking Confirmed: ${eventTitle}`,
        html: `
            <h2>Hi ${userName}!</h2>
            <p>Your booking for the event
            <strong>${eventTitle}</strong> is successfully confirmed.</p>
            <p>Thank you for choosing VibeNest.</p>
        `,
        text: `Hi ${userName}! Your booking for ${eventTitle} is confirmed. Thank you for choosing VibeNest.`
    });
};

const sendOTPEmail = async (userEmail, otp, type) => {
    const title = type === 'account_verification'
        ? 'Verify your VibeNest account'
        : type === 'password_reset'
            ? 'Reset your VibeNest password'
            : 'VibeNest booking verification';

    const msg = type === 'account_verification'
        ? 'Use the following code to verify your new VibeNest account.'
        : type === 'password_reset'
            ? 'Use the following code to reset your VibeNest password.'
            : 'Use the following code to verify and confirm your event booking.';

    const codeName = type === 'password_reset'
        ? 'password reset code'
        : 'verification code';

    const html = `
        <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px;">
            <h2>${title}</h2>
            <p>${msg}</p>
            <div style="margin: 20px auto; padding: 15px;
                font-size: 24px; font-weight: bold;
                background: #f4f4f4; letter-spacing: 5px;">
                ${otp}
            </div>
            <p>This code expires in 5 minutes.</p>
            <p>If you didn't request this, please ignore this email.</p>
        </div>
    `;

    const text = `${msg}\n\nYour ${codeName} is ${otp}.\n\nThis code expires in 5 minutes.`;

    return sendEmail({
        to: userEmail,
        subject: title,
        html,
        text
    });
};

module.exports = { sendBookingEmail, sendOTPEmail };
