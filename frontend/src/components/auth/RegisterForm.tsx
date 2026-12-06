import { useState, useMemo, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  User as UserIcon,
  Mail,
  Phone,
  Lock,
  Calendar,
  School,
  ShieldAlert,
  KeyRound,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import {
  registerStep1Schema,
  registerStep2Schema,
  registerStep3Schema,
  registerStep4Schema,
  type RegisterFormValues,
} from '@/lib/validators';
import { useAuth } from '@/hooks/useAuth';
import api from '@/config/api';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Stepper, type StepItem } from '@/components/ui/Stepper';
import { PasswordStrength } from '@/components/ui/PasswordStrength';
import { LocationFields } from '@/components/auth/LocationFields';
import { apiError } from '@/lib/quiz';
import { cleanPhone } from '@/lib/phone';

const STEPS: StepItem[] = [
  { id: 1, title: 'Account' },
  { id: 2, title: 'Personal' },
  { id: 3, title: 'Education' },
  { id: 4, title: 'Verify' },
];

const RESEND_SECONDS = 60;

const EDUCATION_LEVELS = [
  'Junior KG',
  'Senior KG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Undergraduate',
  'Postgraduate',
  'PhD',
];

export function RegisterForm() {
  const [currentStep, setCurrentStep] = useState(1);
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    watch,
    getValues,
    setValue,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(
      currentStep === 1
        ? registerStep1Schema
        : currentStep === 2
        ? registerStep2Schema
        : currentStep === 3
        ? registerStep3Schema
        : registerStep4Schema
    ),
    mode: 'onTouched',
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      dateOfBirth: '',
      city: '',
      state: '',
      country: 'India',
      guardianName: '',
      guardianPhone: '',
      guardianEmail: '',
      guardianConsent: false,
      educationLevel: '',
      institution: '',
      otp: '',
    },
  });

  // Seconds until the user may ask for another code
  const [resendIn, setResendIn] = useState(0);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const touchedLocation = useRef(false);
  const countryValue = watch('country');
  const stateValue = watch('state');
  const cityValue = watch('city');
  const passwordValue = watch('password');
  const dobValue = watch('dateOfBirth');

  // Calculate if the user is a minor (<18 years)
  const isMinor = useMemo(() => {
    if (!dobValue) return false;
    const dob = new Date(dobValue);
    if (isNaN(dob.getTime())) return false;
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age < 18;
  }, [dobValue]);

  const handleNextStep = async () => {
    let isValid = false;
    if (currentStep === 1) {
      isValid = await trigger(['name', 'email', 'phone', 'password', 'confirmPassword']);
    } else if (currentStep === 2) {
      const step2Fields = ['dateOfBirth', 'city', 'state', 'country'] as (keyof RegisterFormValues)[];
      if (isMinor) {
        step2Fields.push('guardianName', 'guardianPhone', 'guardianEmail', 'guardianConsent');
      }
      isValid = await trigger(step2Fields);
    }

    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, 4));
    }
  };

  const handlePrevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  /** Ask the server to email a 6-digit code. Throws on failure so callers can decide what to do. */
  const requestOtp = async () => {
    const v = getValues();
    const { data } = await api.post<{ data?: { cooldownSeconds?: number } }>('/auth/register/send-otp', {
      email: v.email,
      phone: cleanPhone(v.phone),
    });
    setResendIn(data?.data?.cooldownSeconds ?? RESEND_SECONDS);
  };

  const handleResend = async () => {
    if (resendIn > 0 || isResending) return;
    setIsResending(true);
    try {
      await requestOtp();
      setValue('otp', '');
      toast.success('A new code is on its way to your email.');
    } catch (err: unknown) {
      toast.error(apiError(err, 'Could not send the code. Please try again.'));
    } finally {
      setIsResending(false);
    }
  };

  const onFinalSubmit = async () => {
    // The resolver swaps schema on every step, and zod strips keys a schema doesn't list, so the
    // value handleSubmit passes in only holds the current step's fields. Read every step's values instead.
    const formData = getValues() as RegisterFormValues;

    // Step 3 → email a code and move to the verify step
    if (currentStep === 3) {
      try {
        await requestOtp();
        setValue('otp', '');
        setCurrentStep(4);
        toast.success('We emailed you a 6-digit verification code.');
      } catch (err: unknown) {
        toast.error(apiError(err, 'Could not send the verification code. Please try again.'));
      }
      return;
    }

    // Step 4 → create the account with the code
    try {
      await registerUser({
        name: formData.name,
        email: formData.email,
        phone: cleanPhone(formData.phone),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        dateOfBirth: formData.dateOfBirth,
        city: formData.city,
        state: formData.state,
        country: formData.country,
        guardianName: isMinor ? formData.guardianName : undefined,
        guardianPhone: isMinor && formData.guardianPhone ? cleanPhone(formData.guardianPhone) : undefined,
        guardianEmail: isMinor ? formData.guardianEmail : undefined,
        guardianConsent: isMinor ? formData.guardianConsent : undefined,
        educationLevel: formData.educationLevel,
        institution: formData.institution,
        otp: formData.otp.trim(),
      });

      toast.success('Registration successful! Welcome to GYAN-26.');
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      toast.error(apiError(err, 'Registration failed. Please try again.'));
    }
  };

  return (
    <div className="space-y-6">
      {/* 3-Step Stepper */}
      <div className="pb-4">
        <Stepper steps={STEPS} currentStep={currentStep} />
      </div>

      <form onSubmit={handleSubmit(onFinalSubmit)} className="space-y-4 pt-2">
        {/* ── STEP 1: ACCOUNT ──────────────────────────────────── */}
        {currentStep === 1 && (
          <div className="space-y-4 animate-in fade-in-50 duration-200">
            <Input
              label="Full Name"
              placeholder="e.g. Aarav Sharma"
              leftIcon={<UserIcon className="w-4 h-4" />}
              error={errors.name?.message}
              {...register('name')}
            />

            <Input
              label="Email Address"
              type="email"
              placeholder="e.g. aarav@example.com"
              leftIcon={<Mail className="w-4 h-4" />}
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Phone Number"
              placeholder="e.g. 9876543210"
              leftIcon={<Phone className="w-4 h-4" />}
              error={errors.phone?.message}
              helperText="10-digit Indian mobile number"
              {...register('phone')}
            />

            <div>
              <Input
                label="Password"
                placeholder="Min. 8 characters"
                isPassword
                leftIcon={<Lock className="w-4 h-4" />}
                error={errors.password?.message}
                {...register('password')}
              />
              <PasswordStrength password={passwordValue || ''} />
            </div>

            <Input
              label="Confirm Password"
              placeholder="Re-enter password"
              isPassword
              leftIcon={<Lock className="w-4 h-4" />}
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <Button
              type="button"
              size="lg"
              fullWidth
              onClick={handleNextStep}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="mt-4"
            >
              Continue to Personal Details
            </Button>
          </div>
        )}

        {/* ── STEP 2: PERSONAL ─────────────────────────────────── */}
        {currentStep === 2 && (
          <div className="space-y-4 animate-in fade-in-50 duration-200">
            <Input
              label="Date of Birth"
              type="date"
              leftIcon={<Calendar className="w-4 h-4" />}
              error={errors.dateOfBirth?.message}
              {...register('dateOfBirth')}
            />

            <LocationFields
              value={{ country: countryValue, state: stateValue, city: cityValue }}
              onChange={(next) => {
                setValue('country', next.country, { shouldValidate: touchedLocation.current });
                setValue('state', next.state, { shouldValidate: touchedLocation.current });
                setValue('city', next.city, { shouldValidate: touchedLocation.current });
                touchedLocation.current = true;
              }}
              errors={{ country: errors.country?.message, state: errors.state?.message, city: errors.city?.message }}
            />

            {/* Under-18 DPDP Parental Consent Section */}
            {isMinor && (
              <div className="p-4 rounded-card bg-accent-soft border border-accent/30 space-y-3 mt-4">
                <div className="flex items-center gap-2 text-accent-text font-semibold text-sm">
                  <ShieldAlert className="w-5 h-5 text-accent-text " />
                  <span>DPDP Act Minor Protection & Consent</span>
                </div>
                <p className="text-xs text-accent-text leading-relaxed">
                  Participants under 18 years of age require verifiable parental or guardian consent. Minor phone and email are never shown publicly.
                </p>

                <Input
                  label="Parent / Guardian Name"
                  placeholder="e.g. Rajesh Sharma"
                  error={errors.guardianName?.message}
                  {...register('guardianName')}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Guardian Phone"
                    placeholder="e.g. 9811122233"
                    error={errors.guardianPhone?.message}
                    {...register('guardianPhone')}
                  />
                  <Input
                    label="Guardian Email"
                    type="email"
                    placeholder="e.g. guardian@example.com"
                    error={errors.guardianEmail?.message}
                    {...register('guardianEmail')}
                  />
                </div>

                <div className="flex items-start gap-2.5 pt-1">
                  <input
                    type="checkbox"
                    id="guardianConsent"
                    className="mt-1 h-4 w-4 rounded border-accent/40 text-primary focus:ring-primary"
                    {...register('guardianConsent')}
                  />
                  <label
                    htmlFor="guardianConsent"
                    className="text-xs text-accent-text cursor-pointer"
                  >
                    I hereby declare that I am the parent/legal guardian and consent to the student participating in GYAN-26 under the Digital Personal Data Protection Act.
                  </label>
                </div>
                {errors.guardianConsent && (
                  <p className="text-xs text-danger-text font-medium">
                    {errors.guardianConsent.message}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={handlePrevStep}
                leftIcon={<ArrowLeft className="w-4 h-4" />}
                className="w-full sm:flex-1"
              >
                Back
              </Button>
              <Button
                type="button"
                size="lg"
                onClick={handleNextStep}
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="flex-1"
              >
                Next
              </Button>
            </div>
          </div>
        )}

        {/* ── STEP 3: EDUCATION ────────────────────────────────── */}
        {currentStep === 3 && (
          <div className="space-y-4 animate-in fade-in-50 duration-200">
            <Select
              label="Education Level"
              error={errors.educationLevel?.message}
              {...register('educationLevel')}
            >
              <option value="">Select your class / level</option>
              {EDUCATION_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </Select>

            <Input
              label="School / College / Institution"
              placeholder="e.g. Delhi Public School / IIT Bombay"
              leftIcon={<School className="w-4 h-4" />}
              error={errors.institution?.message}
              {...register('institution')}
            />

            {/* Stacked on phones (primary action first), side by side from sm up, so nothing runs off a 360px screen */}
            <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={handlePrevStep}
                leftIcon={<ArrowLeft className="w-4 h-4" />}
                className="flex-1"
              >
                Back
              </Button>
              <Button
                type="submit"
                size="lg"
                loading={isSubmitting}
                className="w-full sm:flex-1"
              >
                Send Verification Code
              </Button>
            </div>
          </div>
        )}

        {/* ── STEP 4: VERIFY EMAIL ─────────────────────────────── */}
        {currentStep === 4 && (
          <div className="space-y-4 animate-in fade-in-50 duration-200">
            <p className="text-sm text-ink-muted">
              We sent a 6-digit code to <span className="font-semibold text-ink">{getValues('email')}</span>. Enter it below to
              verify your email and create your account. The code is valid for 10 minutes.
            </p>

            <Input
              label="Verification Code"
              placeholder="123456"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              leftIcon={<KeyRound className="w-4 h-4" />}
              error={errors.otp?.message}
              {...register('otp', {
                onChange: (e) => setValue('otp', e.target.value.replace(/\D/g, '').slice(0, 6)),
              })}
            />

            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-muted">Didn't get it? Check your spam folder.</span>
              <button
                type="button"
                onClick={handleResend}
                disabled={resendIn > 0 || isResending}
                className="font-semibold text-primary disabled:text-ink-muted disabled:cursor-not-allowed"
              >
                {isResending ? 'Sending…' : resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
              </button>
            </div>

            <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={handlePrevStep}
                leftIcon={<ArrowLeft className="w-4 h-4" />}
                className="flex-1"
              >
                Back
              </Button>
              <Button type="submit" size="lg" loading={isSubmitting} className="w-full sm:flex-1">
                Verify &amp; Create Account
              </Button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
