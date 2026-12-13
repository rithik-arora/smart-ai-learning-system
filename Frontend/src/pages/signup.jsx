import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { NavLink, useNavigate } from 'react-router';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser } from '../slices/authSlice';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Code, ArrowRight, User, Mail, Lock } from 'lucide-react';

const signupSchema = z.object({
  firstName: z.string().min(3, "First name must be at least 3 characters"),
  emailId: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters")
});

function Signup() {
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, loading } = useSelector((state) => state.auth);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({ resolver: zodResolver(signupSchema) });

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const onSubmit = (data) => {
    dispatch(registerUser(data));
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden selection:bg-purple-500 selection:text-white">
      {/* Background Ambient Glows */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-[120px] pointer-events-none animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-pink-600/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-[350px] h-[350px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e1b4b15_1px,transparent_1px),linear-gradient(to_bottom,#1e1b4b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Main Signup Card */}
      <div className="w-full max-w-md relative z-10">
        {/* Card Subtle Outer Glow */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-600/30 via-pink-600/20 to-purple-600/30 rounded-[2.2rem] blur-xl opacity-75" />

        <div className="relative bg-slate-900/80 backdrop-blur-2xl border border-purple-500/20 rounded-[2rem] p-8 sm:p-10 shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
          
          {/* Brand Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 text-purple-400 mb-4 shadow-[0_0_20px_rgba(168,85,247,0.2)]">
              <Code size={26} />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-purple-100 to-purple-300 bg-clip-text text-transparent sm:text-4xl">
              Create an account
            </h1>
            <p className="text-slate-400 text-sm mt-2 font-medium">
              Join <span className="text-purple-400 font-semibold">CodeVerse</span> to start practicing coding
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* First Name Field */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                First Name
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  placeholder="John"
                  className={`w-full pl-11 pr-4 py-3.5 bg-slate-950/70 border rounded-2xl text-white placeholder-slate-500 text-sm transition-all duration-300 outline-none ${
                    errors.firstName
                      ? 'border-rose-500/80 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-purple-500/20 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/25 focus:bg-slate-950'
                  }`}
                  {...register('firstName')}
                />
              </div>
              {errors.firstName && (
                <p className="mt-2 text-xs text-rose-400 font-medium flex items-center gap-1">
                  <span>•</span> {errors.firstName.message}
                </p>
              )}
            </div>

            {/* Email Field */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  placeholder="name@example.com"
                  className={`w-full pl-11 pr-4 py-3.5 bg-slate-950/70 border rounded-2xl text-white placeholder-slate-500 text-sm transition-all duration-300 outline-none ${
                    errors.emailId
                      ? 'border-rose-500/80 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-purple-500/20 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/25 focus:bg-slate-950'
                  }`}
                  {...register('emailId')}
                />
              </div>
              {errors.emailId && (
                <p className="mt-2 text-xs text-rose-400 font-medium flex items-center gap-1">
                  <span>•</span> {errors.emailId.message}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
                  <Lock size={18} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className={`w-full pl-11 pr-11 py-3.5 bg-slate-950/70 border rounded-2xl text-white placeholder-slate-500 text-sm transition-all duration-300 outline-none ${
                    errors.password
                      ? 'border-rose-500/80 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-purple-500/20 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/25 focus:bg-slate-950'
                  }`}
                  {...register('password')}
                />
                <button
                  type="button"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors p-1"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-2 text-xs text-rose-400 font-medium flex items-center gap-1">
                  <span>•</span> {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full mt-2 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 bg-[length:200%_auto] hover:bg-[position:right_center] text-white py-3.5 px-4 rounded-2xl font-bold text-sm transition-all duration-500 flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(147,51,234,0.35)] hover:shadow-[0_0_35px_rgba(147,51,234,0.5)] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight size={17} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Footer Navigation */}
          <div className="text-center mt-8 pt-6 border-t border-purple-500/15">
            <p className="text-slate-400 text-sm font-medium">
              Already have an account?{' '}
              <NavLink
                to="/login"
                className="text-purple-400 hover:text-purple-300 font-bold transition-colors ml-1 hover:underline underline-offset-4"
              >
                Sign in
              </NavLink>
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}

export default Signup;