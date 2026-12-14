import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { User, Mail, Lock, Store, MapPin, LoaderCircle } from 'lucide-react';

import AuthShell from '../components/AuthShell';
import { registerUser, clearAuthError } from '../authSlice';

function Field({ id, label, icon: Icon, ...props }) {
  return (
    <div className="mt-4">
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">{label}</label>
      <div className="flex items-center gap-3 rounded-xl border px-4 focus-within:border-green-600">
        <Icon size={18} className="text-gray-400" />
        <input id={id} className="w-full py-3 outline-none" required {...props} />
      </div>
    </div>
  );
}

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, status, error } = useSelector((state) => state.auth);

  const [role, setRole] = useState('customer');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', storeName: '', area: '' });
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (user) navigate(user.role === 'storeOwner' ? '/dashboard' : '/products', { replace: true });
  }, [user, navigate]);

  useEffect(() => () => dispatch(clearAuthError()), [dispatch]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.password.length < 6) return setLocalError('Password must be at least 6 characters.');
    if (form.password !== form.confirm) return setLocalError('Passwords do not match.');
    setLocalError('');
    dispatch(
      registerUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: role === 'owner' ? 'storeOwner' : 'customer',
        ...(role === 'owner' ? { storeName: form.storeName.trim(), area: form.area.trim() || 'Faisalabad' } : {}),
      }),
    );
  };

  const message = localError || error;

  return (
    <AuthShell title="Create an Account" subtitle="Join ShelfLife and start rescuing food">
      <div className="relative mt-8 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
        {['customer', 'owner'].map((r) => (
          <button key={r} type="button" onClick={() => setRole(r)} className={`relative rounded-lg py-2.5 font-semibold transition ${role === r ? 'text-white' : 'text-gray-600'}`}>
            {role === r && <motion.span layoutId="register-role" className="absolute inset-0 rounded-lg bg-green-800" />}
            <span className="relative">{r === 'owner' ? 'I own a store' : "I'm a customer"}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-3">
        <Field id="name" maxLength={80} label="Full Name" icon={User} value={form.name} onChange={set('name')} placeholder="Your name" autoComplete="name" />
        <Field id="email" maxLength={160} label="Email Address" icon={Mail} type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" />

        <AnimatePresence initial={false}>
          {role === 'owner' && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <Field id="storeName" maxLength={100} label="Store Name" icon={Store} value={form.storeName} onChange={set('storeName')} placeholder="e.g. Fresh Corner Bakery" />
              <Field id="area" maxLength={80} label="Area" icon={MapPin} value={form.area} onChange={set('area')} placeholder="e.g. D Ground, Faisalabad" required={false} />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid gap-x-3 sm:grid-cols-2">
          <Field id="password" maxLength={72} label="Password" icon={Lock} type="password" value={form.password} onChange={set('password')} placeholder="6+ characters" autoComplete="new-password" />
          <Field id="confirm" maxLength={72} label="Confirm" icon={Lock} type="password" value={form.confirm} onChange={set('confirm')} placeholder="Repeat it" autoComplete="new-password" />
        </div>

        {message && <p role="alert" className="mt-3 text-sm text-red-600">{message}</p>}

        <button type="submit" disabled={status === 'loading'} className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-green-800 py-3 font-semibold text-white hover:bg-green-900 disabled:opacity-60">
          {status === 'loading' && <LoaderCircle size={18} className="animate-spin" />}
          Create {role === 'owner' ? 'Store Owner' : 'Customer'} Account
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600">
        Already have an account? <Link to="/login" className="font-semibold text-green-800">Login</Link>
      </p>
    </AuthShell>
  );
}
