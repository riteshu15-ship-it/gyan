import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Mail, Lock, AlertCircle } from 'lucide-react';
import { loginSchema, type LoginFormValues } from '@/lib/validators';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { cleanPhone } from '@/lib/phone';

interface LoginFormProps {
  onForgotPasswordClick?: () => void;
}

export function LoginForm({ onForgotPasswordClick }: LoginFormProps) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [genericError, setGenericError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      setGenericError(null);
      // Phones may be typed with spaces or +91; send the cleaned number
      const identifier = data.identifier.includes('@') ? data.identifier.trim() : cleanPhone(data.identifier);
      await login(identifier, data.password);
      toast.success('Welcome back to GYAN-26!');
      // With no saved destination, AuthPage sends each role to its own home
      const from = (location.state as { from?: { pathname: string } })?.from?.pathname;
      if (from) navigate(from, { replace: true });
    } catch (err: unknown) {
      // Credential failures stay strictly generic; other failures (rate limit, network,
      // deactivated account) get their real, human-readable message.
      const status = (err as { response?: { status?: number } })?.response?.status;
      const apiMessage = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message;
      const message =
        status === 401 || !status
          ? status === 401
            ? 'Invalid email or password'
            : 'Cannot reach the server. Check your connection and try again.'
          : apiMessage || 'Something went wrong. Please try again.';
      setGenericError(message);
      toast.error(message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {genericError && (
        <div className="flex items-center gap-2.5 p-3 rounded-card bg-danger-soft border border-danger/30 text-danger-text text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{genericError}</span>
        </div>
      )}

      <Input
        label="Email or Phone Number"
        placeholder="e.g. rahul@example.com or 9876543210"
        leftIcon={<Mail className="w-4 h-4" />}
        error={errors.identifier?.message}
        {...register('identifier')}
      />

      <div className="space-y-1">
        <Input
          label="Password"
          placeholder="Enter your password"
          isPassword
          leftIcon={<Lock className="w-4 h-4" />}
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="flex justify-end pt-0.5">
          <button
            type="button"
            onClick={onForgotPasswordClick}
            className="text-xs font-medium text-primary hover:text-info transition-colors"
          >
            Forgot password?
          </button>
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        loading={isSubmitting}
        fullWidth
        className="mt-2"
      >
        Sign In to GYAN-26
      </Button>
    </form>
  );
}
