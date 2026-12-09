import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Input, Toast } from '../../components/common';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1); // 1: request, 2: reset, 3: done
  const [identifier, setIdentifier] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleRequest = (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim()) {
      setError('Please enter your registered email or mobile number.');
      return;
    }
    setStep(2);
  };

  const handleReset = (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setStep(3);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-text-main">Reset Password</h1>
          <p className="mt-1 text-sm text-text-muted">
            Simulated password recovery flow (demo only)
          </p>
        </div>

        {error && (
          <Toast
            type="error"
            title="Validation Error"
            message={error}
            onClose={() => setError('')}
          />
        )}

        <Card>
          {step === 1 && (
            <form onSubmit={handleRequest} className="space-y-4">
              <Input
                label="Registered Email or Mobile"
                placeholder="user@singerhire.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
              <Button type="submit" variant="primary" className="w-full">
                Send Reset Link (Demo)
              </Button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleReset} className="space-y-4">
              <Toast
                type="info"
                title="Demo Reset Ready"
                message={`Resetting password for ${identifier}. No real SMS/email was sent.`}
              />
              <Input
                label="New Password"
                type="password"
                placeholder="Min 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Input
                label="Confirm New Password"
                type="password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <Button type="submit" variant="primary" className="w-full">
                Update Password
              </Button>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-4 text-center">
              <Toast
                type="success"
                title="Password Updated"
                message="Your demo password has been reset. You can now sign in."
              />
              <Link to="/login" className="block">
                <Button variant="primary" className="w-full">
                  Back to Login
                </Button>
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
