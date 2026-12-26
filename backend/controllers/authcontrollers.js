const User = require('../models/Users');
const bcrypt = require('bcryptjs');
const OTP = require('../models/Otps');
const jwt = require('jsonwebtoken');
const { sendOTPEmail } = require('../utils/email');

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

const otpEmailErrorMessage = (error) => (
    error?.message === 'EMAIL_PASS must be a 16-character Google App Password'
        ? 'Set EMAIL_PASS in backend/.env to a 16-character Google App Password.'
        : 'Could not send the email. Check the backend terminal.'
);

const generateToken = (id, role) => {
    return jwt.sign(
        { id, role },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
};

exports.register = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ message: 'User already exists' });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: 'user', // Hardcoded to prevent frontend passing role
            isVerified: false
        });

        const otp = generateOTP();
        const otpRecord = await OTP.create({ email, otp, action: 'account_verification' });
        try {
            await sendOTPEmail(email, otp, 'account_verification');
        } catch (emailError) {
            await Promise.all([
                OTP.deleteOne({ _id: otpRecord._id }),
                User.deleteOne({ _id: user._id })
            ]);
            console.error('Registration OTP email failed:', emailError);
            return res.status(502).json({ message: otpEmailErrorMessage(emailError) });
        }

        res.status(201).json({
            message: 'OTP sent to email. Please verify.',
            email: user.email
        });
    } catch (error) {
        console.error('Registration failed:', error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};



exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: 'Invalid credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        if (!user.isVerified && user.role !== 'admin') {
            const otp = generateOTP();
            await OTP.findOneAndDelete({ email: user.email, action: 'account_verification' });
            await OTP.create({ email: user.email, otp, action: 'account_verification' });
            try {
                await sendOTPEmail(user.email, otp, 'account_verification');
            } catch (emailError) {
                console.error('Login verification email failed:', emailError);
                return res.status(502).json({ message: otpEmailErrorMessage(emailError) });
            }
            return res.status(403).json({ message: 'Account not verified', needsVerification: true, email: user.email });
        }

        res.json({
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user.id, user.role)
        });
    } catch (error) {
        console.error('Login failed:', error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};



exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const validOTP = await OTP.findOne({ email, otp, action: 'account_verification' });

        if (!validOTP) {
            return res.status(400).json({ message: 'Invalid or expired OTP' });
        }

        const user = await User.findOneAndUpdate({ email }, { isVerified: true }, { new: true });
        if (!user) {
            return res.status(404).json({ message: 'User not found for this OTP' });
        }

        await OTP.deleteOne({ _id: validOTP._id }); // Delete OTP after usage

        res.json({
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user.id, user.role)
        });
    } catch (error) {
        console.error('OTP verification failed:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

exports.requestPasswordReset = async (req, res) => {
    try {
        const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
        if (!email) {
            return res.status(400).json({ message: 'Email is required' });
        }

        const genericMessage = 'If that account exists, a password reset code has been sent.';
        const user = await User.findOne({ email });
        if (!user) {
            return res.json({ message: genericMessage });
        }

        const recentOTP = await OTP.findOne({ email, action: 'password_reset' }).sort({ createdAt: -1 });
        if (recentOTP && Date.now() - recentOTP.createdAt.getTime() < 60_000) {
            return res.json({ message: genericMessage });
        }

        await OTP.deleteMany({ email, action: 'password_reset' });
        const otp = generateOTP();
        const otpRecord = await OTP.create({ email, otp, action: 'password_reset' });

        try {
            await sendOTPEmail(email, otp, 'password_reset');
        } catch (emailError) {
            await OTP.deleteOne({ _id: otpRecord._id });
            console.error('Password reset email failed:', emailError);
            return res.status(502).json({ message: otpEmailErrorMessage(emailError) });
        }

        return res.json({ message: genericMessage });
    } catch (error) {
        console.error('Password reset request failed:', error);
        return res.status(500).json({ message: 'Could not request a password reset.' });
    }
};

exports.resetPassword = async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body || {};
        if (
            typeof email !== 'string' ||
            typeof otp !== 'string' ||
            typeof newPassword !== 'string' ||
            !email.trim() ||
            !otp.trim() ||
            newPassword.length < 8
        ) {
            return res.status(400).json({ message: 'Enter the email, 6-digit code, and a password with at least 8 characters.' });
        }

        const validOTP = await OTP.findOne({
            email: email.trim(),
            otp: otp.trim(),
            action: 'password_reset'
        });
        if (!validOTP || Date.now() - validOTP.createdAt.getTime() > 5 * 60 * 1000) {
            return res.status(400).json({ message: 'Invalid or expired password reset code.' });
        }

        const user = await User.findOne({ email: email.trim() });
        if (!user) {
            await OTP.deleteOne({ _id: validOTP._id });
            return res.status(400).json({ message: 'Invalid or expired password reset code.' });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.isVerified = true;
        await user.save();
        await OTP.deleteOne({ _id: validOTP._id });

        return res.json({ message: 'Password reset successfully. You can now sign in.' });
    } catch (error) {
        console.error('Password reset failed:', error);
        return res.status(500).json({ message: 'Could not reset the password.' });
    }
};
