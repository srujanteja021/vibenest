const nodemailer = require('nodemailer');
const dotenv = require('dotenv');

dotenv.config();

const emailUser = process.env.EMAIL_USER?.trim();
const emailPass = process.env.EMAIL_PASS?.replace(/\s/g, '');

const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
        user: emailUser,
        pass: emailPass
    }
});

const sendBookingEmail = async (userEmail, userName, eventTitle) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: userEmail,
            subject: `Booking Confirmed: ${eventTitle}`,
            html: `
        <h2>Hi ${userName}!</h2>
        <p>Your booking for the event <strong>${eventTitle}</strong> is successfully confirmed.</p>
        <p>Thank you for choosing VibeNest.</p>
      `
        };
        await transporter.sendMail(mailOptions);
        console.log('Email sent successfully to', userEmail);
    } catch (error) {
        console.error('Error sending email:', error);
    }
};

const sendOTPEmail = async (userEmail, otp, type) => {
    if (!emailUser || !emailPass) {
        throw new Error('EMAIL_USER and EMAIL_PASS must be configured');
    }
    if (emailPass.length !== 16) {
        throw new Error('EMAIL_PASS must be a 16-character Google App Password');
    }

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
    const codeName = type === 'password_reset' ? 'password reset code' : 'verification code';

    const mailOptions = {
        from: { name: 'VibeNest', address: emailUser },
        to: userEmail,
        subject: title,
        text: `${msg}\n\nYour ${codeName} is ${otp}.\n\nThis code expires in 5 minutes.`,
        html: `
            <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px;">
                <h2 style="color: #111;">${title}</h2>
                <p style="color: #555; font-size: 16px;">${msg}</p>
                <div style="margin: 20px auto; padding: 15px; font-size: 24px; font-weight: bold; background: #f4f4f4; width: max-content; letter-spacing: 5px;">
                    ${otp}
                </div>
                <p style="color: #999; font-size: 12px;">This code expires in 5 minutes. If you didn't request this, please ignore this email.</p>
            </div>
        `
    };

    const info = await transporter.sendMail(mailOptions);
    if (info.accepted.length === 0) {
        throw new Error('The mail server did not accept the OTP recipient');
    }

    console.log(`OTP email accepted for ${userEmail}; message ID: ${info.messageId}`);
};

module.exports = { sendBookingEmail, sendOTPEmail };