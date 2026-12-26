import React, { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/Authcontext';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [codeSent, setCodeSent] = useState(false);
    const [complete, setComplete] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [loading, setLoading] = useState(false);
    const { requestPasswordReset, resetPassword } = useContext(AuthContext);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError('');
        setNotice('');

        try {
            if (!codeSent) {
                const result = await requestPasswordReset(email);
                setCodeSent(true);
                setNotice(`${result.message} Check your inbox and spam folder.`);
            } else {
                await resetPassword(email, otp, newPassword);
                setComplete(true);
                setNotice('Password reset successfully. You can now sign in.');
            }
        } catch (requestError) {
            setError(requestError.message || requestError);
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="mx-auto mt-16 max-w-md rounded-xl border border-gray-100 bg-white p-8 shadow-lg">
            <div className="mb-8 text-center">
                <h1 className="mb-2 text-3xl font-extrabold text-gray-900">Reset your password</h1>
                <p className="text-gray-500">We’ll email a one-time code to verify your account.</p>
            </div>

            {error && <p role="alert" className="mb-6 rounded-lg border border-red-100 bg-red-50 p-3 text-center text-red-600">{error}</p>}
            {notice && <p role="status" className="mb-6 rounded-lg border border-green-100 bg-green-50 p-3 text-center text-green-700">{notice}</p>}

            {!complete && (
                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label htmlFor="reset-email" className="mb-2 block text-sm font-semibold text-gray-700">
                            Email address
                        </label>
                        <input
                            id="reset-email"
                            type="email"
                            required
                            readOnly={codeSent}
                            autoComplete="email"
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 shadow-sm focus:border-gray-700 focus:ring-2 focus:ring-gray-700 read-only:bg-gray-100"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                        />
                    </div>

                    {codeSent && (
                        <>
                            <div>
                                <label htmlFor="reset-otp" className="mb-2 block text-sm font-semibold text-gray-700">
                                    Six-digit code
                                </label>
                                <input
                                    id="reset-otp"
                                    type="text"
                                    required
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-center text-lg font-bold tracking-widest shadow-sm focus:border-gray-700 focus:ring-2 focus:ring-gray-700"
                                    value={otp}
                                    onChange={(event) => setOtp(event.target.value)}
                                />
                            </div>
                            <div>
                                <label htmlFor="new-password" className="mb-2 block text-sm font-semibold text-gray-700">
                                    New password
                                </label>
                                <input
                                    id="new-password"
                                    type="password"
                                    required
                                    minLength={8}
                                    autoComplete="new-password"
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 shadow-sm focus:border-gray-700 focus:ring-2 focus:ring-gray-700"
                                    value={newPassword}
                                    onChange={(event) => setNewPassword(event.target.value)}
                                />
                            </div>
                        </>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-gray-900 py-3 font-bold text-white shadow-md transition hover:bg-black disabled:opacity-60"
                    >
                        {loading ? 'Processing...' : codeSent ? 'Reset password' : 'Send reset code'}
                    </button>
                </form>
            )}

            <p className="mt-6 text-center text-gray-600">
                <Link to="/login" className="font-bold text-gray-900 hover:underline">
                    Back to sign in
                </Link>
            </p>
        </section>
    );
};

export default ForgotPassword;
