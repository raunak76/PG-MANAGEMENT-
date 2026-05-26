'use client';

import { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2, Building2, ArrowRight, CheckCircle2 } from 'lucide-react';

// Validation schema
const signupSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  pgName: z.string().min(2, 'PG/Hostel name must be at least 2 characters'),
  email: z.string().email('Valid email is required'),
  phone: z.string().regex(/^[0-9]{10}$/, 'Valid 10-digit phone number is required'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain uppercase letter')
    .regex(/[0-9]/, 'Password must contain number'),
  confirmPassword: z.string(),
  numberOfRooms: z.string().optional(),
  pgAddress: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type SignupFormData = z.infer<typeof signupSchema>;

export function SignupForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [emailCheckLoading, setEmailCheckLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isValid },
    trigger,
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    mode: 'onChange',
    defaultValues: {
      fullName: '',
      pgName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      numberOfRooms: '',
      pgAddress: '',
    },
  });

  const email = watch('email');

  // Check email availability
  const checkEmailAvailability = useCallback(async (e: React.FocusEvent<HTMLInputElement>) => {
    const emailValue = e.target.value;
    if (!emailValue || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) return;

    setEmailCheckLoading(true);
    try {
      const res = await fetch(`/api/auth/check-email?email=${encodeURIComponent(emailValue)}`);
      const data = await res.json();
      if (!data.available) {
        toast.error('Email already registered');
      }
    } catch (error) {
      console.error('Email check error:', error);
    } finally {
      setEmailCheckLoading(false);
    }
  }, []);

  const onSubmit = async (data: SignupFormData) => {
    if (!isValid) {
      toast.error('Please fix all errors before submitting');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: data.fullName,
          pgName: data.pgName,
          email: data.email,
          phone: data.phone,
          password: data.password,
          confirmPassword: data.confirmPassword,
          numberOfRooms: data.numberOfRooms || '',
          pgAddress: data.pgAddress || '',
        }),
      });

      const responseData = await res.json();

      if (!res.ok) {
        if (responseData.errors) {
          Object.entries(responseData.errors).forEach(([field, message]) => {
            toast.error(`${field}: ${message}`);
          });
        } else {
          toast.error(responseData.error || 'Signup failed');
        }
        return;
      }

      // Success
      toast.success('Account created successfully! Redirecting to dashboard...');

      // Redirect to admin dashboard
      setTimeout(() => {
        window.location.href = responseData.redirectUrl || '/admin';
      }, 1500);
    } catch (error) {
      console.error('Signup error:', error);
      toast.error('An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Full Name */}
      <div>
        <label className="block text-sm font-600 mb-2 text-white">
          Full Name
        </label>
        <input
          {...register('fullName')}
          type="text"
          placeholder="John Doe"
          className="w-full px-4 py-2.5 rounded-lg text-white placeholder:text-gray-500 focus:outline-none transition-all text-sm"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.04)',
            borderColor: errors.fullName ? 'rgba(200, 50, 50, 0.5)' : 'rgba(255, 255, 255, 0.1)',
            border: '1px solid',
          }}
        />
        {errors.fullName && (
          <p className="text-red-400 text-xs mt-1">{errors.fullName.message}</p>
        )}
      </div>

      {/* PG Name */}
      <div>
        <label className="block text-sm font-600 mb-2 text-white">
          PG / Hostel Name
        </label>
        <input
          {...register('pgName')}
          type="text"
          placeholder="Sunshine Residency"
          className="w-full px-4 py-2.5 rounded-lg text-white placeholder:text-gray-500 focus:outline-none transition-all text-sm"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.04)',
            borderColor: errors.pgName ? 'rgba(200, 50, 50, 0.5)' : 'rgba(255, 255, 255, 0.1)',
            border: '1px solid',
          }}
        />
        {errors.pgName && (
          <p className="text-red-400 text-xs mt-1">{errors.pgName.message}</p>
        )}
      </div>

      {/* Email */}
      <div>
        <label className="block text-sm font-600 mb-2 text-white">
          Email Address
        </label>
        <div className="relative">
          <input
            {...register('email')}
            type="email"
            placeholder="owner@pgname.com"
            onBlur={checkEmailAvailability}
            className="w-full px-4 py-2.5 rounded-lg text-white placeholder:text-gray-500 focus:outline-none transition-all text-sm"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              borderColor: errors.email ? 'rgba(200, 50, 50, 0.5)' : 'rgba(255, 255, 255, 0.1)',
              border: '1px solid',
            }}
          />
          {emailCheckLoading && (
            <Loader2 className="absolute right-3 top-2.5 text-blue-400 animate-spin" size={18} />
          )}
        </div>
        {errors.email && (
          <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>
        )}
      </div>

      {/* Phone */}
      <div>
        <label className="block text-sm font-600 mb-2 text-white">
          Mobile Number (10-digit)
        </label>
        <input
          {...register('phone')}
          type="tel"
          placeholder="9876543210"
          className="w-full px-4 py-2.5 rounded-lg text-white placeholder:text-gray-500 focus:outline-none transition-all text-sm"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.04)',
            borderColor: errors.phone ? 'rgba(200, 50, 50, 0.5)' : 'rgba(255, 255, 255, 0.1)',
            border: '1px solid',
          }}
        />
        {errors.phone && (
          <p className="text-red-400 text-xs mt-1">{errors.phone.message}</p>
        )}
      </div>

      {/* Password */}
      <div>
        <label className="block text-sm font-600 mb-2 text-white">
          Password
        </label>
        <div className="relative">
          <input
            {...register('password')}
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            className="w-full px-4 py-2.5 pr-10 rounded-lg text-white placeholder:text-gray-500 focus:outline-none transition-all text-sm"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              borderColor: errors.password ? 'rgba(200, 50, 50, 0.5)' : 'rgba(255, 255, 255, 0.1)',
              border: '1px solid',
            }}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-200"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {errors.password && (
          <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>
        )}
        <p className="text-xs text-gray-400 mt-1">
          Min 8 chars, 1 uppercase, 1 number
        </p>
      </div>

      {/* Confirm Password */}
      <div>
        <label className="block text-sm font-600 mb-2 text-white">
          Confirm Password
        </label>
        <div className="relative">
          <input
            {...register('confirmPassword')}
            type={showConfirmPassword ? 'text' : 'password'}
            placeholder="••••••••"
            className="w-full px-4 py-2.5 pr-10 rounded-lg text-white placeholder:text-gray-500 focus:outline-none transition-all text-sm"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              borderColor: errors.confirmPassword ? 'rgba(200, 50, 50, 0.5)' : 'rgba(255, 255, 255, 0.1)',
              border: '1px solid',
            }}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-200"
          >
            {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {errors.confirmPassword && (
          <p className="text-red-400 text-xs mt-1">{errors.confirmPassword.message}</p>
        )}
      </div>

      {/* Optional Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div>
          <label className="block text-sm font-600 mb-2 text-white">
            Number of Rooms (Optional)
          </label>
          <input
            {...register('numberOfRooms')}
            type="number"
            placeholder="e.g., 10"
            className="w-full px-4 py-2.5 rounded-lg text-white placeholder:text-gray-500 focus:outline-none transition-all text-sm"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
            }}
          />
        </div>

        <div>
          <label className="block text-sm font-600 mb-2 text-white">
            PG Address (Optional)
          </label>
          <input
            {...register('pgAddress')}
            type="text"
            placeholder="Street address"
            className="w-full px-4 py-2.5 rounded-lg text-white placeholder:text-gray-500 focus:outline-none transition-all text-sm"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
            }}
          />
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isSubmitting || !isValid}
        className="w-full py-2.5 rounded-lg bg-gradient-to-r from-purple-600 to-purple-500 text-white font-700 flex items-center justify-center gap-2 transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/30 disabled:opacity-50 disabled:cursor-not-allowed mt-5 text-sm"
      >
        {isSubmitting ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            Creating Account...
          </>
        ) : (
          <>
            Create Account
            <ArrowRight size={16} />
          </>
        )}
      </button>

      {/* Login Link */}
      <p className="text-center text-xs text-gray-400 mt-3">
        Already have an account?{' '}
        <a href="/sign-in" className="text-blue-400 hover:text-blue-300 font-600 transition-colors">
          Login here
        </a>
      </p>
    </form>
  );
}
