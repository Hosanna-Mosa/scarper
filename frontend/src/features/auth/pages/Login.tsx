import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Eye, EyeOff, Lock, Mail, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../../app/providers/AuthProvider';
import { useToast } from '../../../components/Toast';
import apiClient from '../../../api/apiClient';

const loginSchema = z.object({
  email: z.string().min(1, 'Email address is required.').email('Invalid email address format.'),
  password: z.string().min(6, 'Password must be at least 6 characters.')
});

type LoginFormFields = z.infer<typeof loginSchema>;

const Login: React.FC = () => {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Forgot / Reset Password Modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<'email' | 'reset'>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetTokenInput, setResetTokenInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalMsg, setModalMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Get the redirect path from state, or default to dashboard
  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<LoginFormFields>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  const onSubmit = async (data: LoginFormFields) => {
    setServerError(null);
    try {
      // API call to backend login endpoint
      const response: any = await apiClient.post('/auth/login', {
        email: data.email,
        password: data.password
      });

      if (response.success && response.token && response.user) {
        login(response.token, response.user);
        toast('Welcome back! Admin session initialized.', 'success', 'Login Successful');
        navigate(from, { replace: true });
      } else {
        setServerError('Invalid credentials or response structure from server.');
      }
    } catch (error: any) {
      console.error('[Login Error]', error);
      const errorMessage = error.response?.data?.message || error.message || 'Incorrect email or password. Please try again.';
      setServerError(errorMessage);
      toast(errorMessage, 'error', 'Authentication Failed');
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setModalLoading(true);
    setModalMsg(null);
    try {
      const res: any = await apiClient.post('/auth/forgot-password', { email: forgotEmail });
      if (res.resetToken) {
        setResetTokenInput(res.resetToken); // Pre-fill token for test demo
      }
      setModalMsg({ text: res.message || 'Reset token generated successfully.', type: 'success' });
      setForgotStep('reset');
    } catch (err: any) {
      setModalMsg({ text: err.response?.data?.message || 'Failed to process request', type: 'error' });
    } finally {
      setModalLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTokenInput || !newPasswordInput) return;
    setModalLoading(true);
    setModalMsg(null);
    try {
      const res: any = await apiClient.post('/auth/reset-password', {
        token: resetTokenInput,
        newPassword: newPasswordInput
      });
      toast(res.message || 'Password reset successfully!', 'success', 'Success');
      setShowForgotModal(false);
      setModalMsg(null);
      setForgotStep('email');
      setForgotEmail('');
      setResetTokenInput('');
      setNewPasswordInput('');
    } catch (err: any) {
      setModalMsg({ text: err.response?.data?.message || 'Password reset failed', type: 'error' });
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background text-foreground">
      
      {/* 1. Left side visual branding (Desktop only) */}
      <div className="hidden md:flex md:w-1/2 bg-zinc-950 border-r border-card-border flex-col justify-between p-12 relative overflow-hidden">
        {/* Glow grid background */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.06),transparent_50%)]" />
        
        <div className="z-10">
          <span className="font-brand font-black text-primary text-2xl tracking-wider">
            LeadHarvest CRM
          </span>
        </div>

        <div className="space-y-4 z-10 max-w-lg">
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight font-brand text-foreground">
            AI-Powered Sales Intelligence Workstation.
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Discover local leads, audit website SEO security structures, execute scored AI outreach templates, and manage your telemarketing pipelines inside a unified dashboard.
          </p>
        </div>

        <div className="z-10">
          <p className="text-xs text-muted-foreground/60 font-semibold">
            © 2026 LeadHarvest CRM. All rights reserved.
          </p>
        </div>
      </div>

      {/* 2. Right side login form */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 bg-background relative">
        <div className="w-full max-w-md space-y-8 bg-card border border-card-border p-8 rounded-2xl shadow-xl">
          
          {/* Header */}
          <div className="space-y-2 text-center md:text-left">
            <h2 className="text-2xl font-bold font-brand tracking-tight">Admin Sign In</h2>
            <p className="text-sm text-muted-foreground">
              Enter your email and password to access the portal.
            </p>
          </div>

          {/* Server Error Alert Banner */}
          {serverError && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl border border-status-lost/20 bg-status-lost/5 text-status-lost text-xs font-semibold leading-relaxed text-left animate-slide-in">
              <ShieldAlert size={16} className="shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            
            {/* Email Field */}
            <div className="space-y-1.5 text-left">
              <label htmlFor="email" className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-muted-foreground">
                  <Mail size={16} />
                </span>
                <input
                  id="email"
                  type="email"
                  placeholder="admin@triozen.tech"
                  disabled={isSubmitting}
                  {...register('email')}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-lg border text-sm bg-background transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.email 
                      ? 'border-status-lost focus:border-status-lost focus:ring-status-lost/10' 
                      : 'border-card-border focus:border-primary'
                  }`}
                />
              </div>
              {errors.email && (
                <p className="text-xs font-semibold text-status-lost mt-1 animate-slide-in">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-1.5 text-left">
              <div className="flex justify-between items-center">
                <label htmlFor="password" className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotModal(true);
                    setForgotStep('email');
                    setModalMsg(null);
                  }}
                  className="text-xs font-bold text-primary hover:text-primary-hover transition-colors cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-muted-foreground">
                  <Lock size={16} />
                </span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  disabled={isSubmitting}
                  {...register('password')}
                  className={`w-full pl-10 pr-10 py-2.5 rounded-lg border text-sm bg-background transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.password 
                      ? 'border-status-lost focus:border-status-lost focus:ring-status-lost/10' 
                      : 'border-card-border focus:border-primary'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs font-semibold text-status-lost mt-1 animate-slide-in">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex justify-center items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm shadow-primary/25 cursor-pointer disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>

          </form>

        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4">
          <div className="bg-card border border-card-border rounded-2xl max-w-md w-full p-6 space-y-5 text-left shadow-2xl animate-scale-in">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="font-bold text-foreground font-brand text-lg">Password Recovery</h3>
              <button
                onClick={() => setShowForgotModal(false)}
                className="text-muted-foreground hover:text-foreground font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {modalMsg && (
              <div className={`p-3 rounded-xl border text-xs font-semibold ${
                modalMsg.type === 'success' ? 'bg-status-interested/10 border-status-interested/30 text-status-interested' : 'bg-status-lost/10 border-status-lost/30 text-status-lost'
              }`}>
                {modalMsg.text}
              </div>
            )}

            {forgotStep === 'email' ? (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  Enter your registered account email address to receive a secure password reset token.
                </p>
                <div>
                  <label className="text-xs font-bold uppercase text-muted-foreground block mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="admin@triozen.tech"
                    className="w-full px-3.5 py-2 text-sm bg-background border border-card-border rounded-xl focus:outline-none focus:border-primary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="w-full py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-hover transition-colors shadow-md shadow-primary/20 cursor-pointer disabled:opacity-50"
                >
                  {modalLoading ? 'Sending Token...' : 'Request Password Reset'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  Enter the password reset token and your new account password.
                </p>
                <div>
                  <label className="text-xs font-bold uppercase text-muted-foreground block mb-1">Reset Token</label>
                  <input
                    type="text"
                    required
                    value={resetTokenInput}
                    onChange={(e) => setResetTokenInput(e.target.value)}
                    placeholder="Paste reset token here"
                    className="w-full px-3.5 py-2 text-sm bg-background border border-card-border rounded-xl focus:outline-none focus:border-primary font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-muted-foreground block mb-1">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full px-3.5 py-2 text-sm bg-background border border-card-border rounded-xl focus:outline-none focus:border-primary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="w-full py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-hover transition-colors shadow-md shadow-primary/20 cursor-pointer disabled:opacity-50"
                >
                  {modalLoading ? 'Updating Password...' : 'Reset Password & Update'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default Login;
