import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Mail, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { LoginForm } from '@/components/auth/LoginForm';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import api from '@/config/api';

export function AuthPage() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('login');
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [isSubmittingForgot, setIsSubmittingForgot] = useState(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      // Teachers live in the Quiz Studio; everyone else starts on the student dashboard
      navigate(user?.role === 'teacher' ? '/studio' : '/dashboard', { replace: true });
    }
  }, [isAuthenticated, isLoading, user?.role, navigate]);

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      toast.error('Please enter your email address');
      return;
    }

    try {
      setIsSubmittingForgot(true);
      await api.post('/auth/forgot-password', { email: forgotEmail });
      toast.success('Password reset link sent! Please check your inbox.');
      setIsForgotPassword(false);
      setForgotEmail('');
    } catch {
      // In accordance with security: generic message
      toast.info('If that email is registered, a password reset link has been sent.');
      setIsForgotPassword(false);
      setForgotEmail('');
    } finally {
      setIsSubmittingForgot(false);
    }
  };

  return (
    <div className="app-bg flex w-full items-center justify-center">
      {/* Just the sign-in and register form, centred on every screen size */}
      <div className="flex w-full max-w-lg flex-col items-center px-4 py-8 sm:py-12">
        {/* Dedication heading, shown on both Sign In and Create Account */}
        <header className="mb-6 w-full text-center">
          <h1 className="font-display text-xl font-bold leading-snug text-ink sm:text-2xl">
            Amar raho Sharma Ji, aapki khoj amar rahe!
          </h1>
          <p className="mt-2 text-sm font-medium text-ink-muted sm:text-base">
            Advocate T N Sharma — GOD Discovery: G=7 + O=15 + D=4 = 26 = A to Z
          </p>
        </header>
        <Card className="w-full p-6 sm:p-8 rounded-hero">
          {isForgotPassword ? (
            <div className="space-y-5 animate-in fade-in-50 duration-200">
              <button
                type="button"
                onClick={() => setIsForgotPassword(false)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-input text-sm font-semibold text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </button>

              <div>
                <h2 className="text-2xl font-bold font-display text-ink ">
                  Reset Password
                </h2>
                <p className="mt-1 text-sm text-ink-muted ">
                  Enter your registered email address to receive a secure, single-use password reset link.
                </p>
              </div>

              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <Input
                  label="Registered Email"
                  type="email"
                  placeholder="e.g. yourname@example.com"
                  leftIcon={<Mail className="w-4 h-4" />}
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                />

                <Button
                  type="submit"
                  size="lg"
                  fullWidth
                  loading={isSubmittingForgot}
                >
                  Send Reset Link
                </Button>
              </form>
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="mb-6">
                <h2 className="text-2xl font-bold font-display text-ink ">
                  {activeTab === 'login' ? 'Sign In to GYAN-26' : 'Create an Account'}
                </h2>
                <p className="mt-1 text-sm text-ink-muted ">
                  {activeTab === 'login'
                    ? 'Enter your credentials to enter the competition arena.'
                    : 'Students from Junior KG to PhD can register below.'}
                </p>
              </div>

              <TabsList className="grid grid-cols-2 mb-6">
                <TabsTrigger value="login">Sign In</TabsTrigger>
                <TabsTrigger value="register">Register</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="focus:outline-none">
                <LoginForm onForgotPasswordClick={() => setIsForgotPassword(true)} />
              </TabsContent>

              <TabsContent value="register" className="focus:outline-none">
                <RegisterForm />
              </TabsContent>
            </Tabs>
          )}
        </Card>
        <p className="mt-4 text-center text-xs text-ink-muted">
          By continuing you agree to our{' '}
          <Link to="/terms" className="font-medium text-primary underline underline-offset-2">Terms</Link> and{' '}
          <Link to="/privacy" className="font-medium text-primary underline underline-offset-2">Privacy Policy</Link>.
        </p>
      </div>
    </div>
  );
}