import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, LoaderCircle, Zap } from 'lucide-react';

import AuthShell from '../components/ui/AuthShell';
import { loginUser, clearAuthError } from '../features/auth/authSlice';

// Demo accounts from `npm run seed` in the server folder
const DEMO = {
  customer: { email: 'customer@example.com', password: 'customer123' },
  owner: { email: 'owner@shelflife.com', password: 'owner123' },
};

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, status, error } = useSelector((state) => state.auth);

  const [role, setRole] = useState('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // useRef (Week 7): the email box is focused when the page opens,
  // and again after a failed login so the user can retype straight away
  const emailRef = useRef(null);
  useEffect(() => {
    emailRef.current?.focus();
  }, []);
  useEffect(() => {
    if (error) emailRef.current?.select();
  }, [error]);

  // Already logged in (or just logged in): go to the right place
  useEffect(() => {
    if (!user) return;
    const next = params.get('next');
    if (user.role === 'storeOwner') navigate('/dashboard', { replace: true });
    else navigate(next && next.startsWith('/') && !next.startsWith('//') ? next : '/products', { replace: true });
  }, [user, params, navigate]);

  useEffect(() => () => dispatch(clearAuthError()), [dispatch]);

  const handleLogin = (e) => {
    e.preventDefault();
    dispatch(loginUser({ email: email.trim(), password }));
  };

  const fillDemo = () => {
    setEmail(DEMO[role].email);
    setPassword(DEMO[role].password);
  };

  const loading = status === 'loading';

  return (
    <AuthShell title="Welcome Back!" subtitle="Login to your ShelfLife account">
      <div className="relative mt-8 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
        {['customer', 'owner'].map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => {
              setRole(r);
              dispatch(clearAuthError());
            }}
            className={`relative rounded-lg py-2.5 font-semibold transition ${role === r ? 'text-white' : 'text-gray-600'}`}
          >
            {role === r && <motion.span layoutId="role-pill" className="absolute inset-0 rounded-lg bg-green-800" />}
            <span className="relative">{r === 'owner' ? 'Store Owner' : 'Customer'}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleLogin} className="mt-7">
        <label htmlFor="email" className="mb-2 block text-sm font-semibold">Email Address</label>
        <div className="flex items-center gap-3 rounded-xl border px-4 focus-within:border-green-600">
          <Mail size={18} className="text-gray-400" />
          <input id="email" ref={emailRef} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" className="w-full py-3 outline-none" autoComplete="email" required />
        </div>

        <label htmlFor="password" className="mb-2 mt-5 block text-sm font-semibold">Password</label>
        <div className="flex items-center gap-3 rounded-xl border px-4 focus-within:border-green-600">
          <Lock size={18} className="text-gray-400" />
          <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className="w-full py-3 outline-none" autoComplete="current-password" required />
          <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        <AnimatePresence>
          {error && (
            <motion.p role="alert" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: [0, -6, 6, -4, 4, 0] }} exit={{ opacity: 0 }} className="mt-3 text-sm text-red-600">
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <button type="submit" disabled={loading} className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-green-800 py-3 font-semibold text-white hover:bg-green-900 disabled:opacity-60">
          {loading && <LoaderCircle size={18} className="animate-spin" />}
          Login as {role === 'owner' ? 'Owner' : 'Customer'}
        </button>

        <button type="button" onClick={fillDemo} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-green-300 py-2.5 text-sm font-semibold text-green-800 hover:bg-green-50">
          <Zap size={16} /> Use demo {role === 'owner' ? 'owner' : 'customer'} account
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-semibold text-green-800">Sign Up</Link>
      </p>
    </AuthShell>
  );
}
