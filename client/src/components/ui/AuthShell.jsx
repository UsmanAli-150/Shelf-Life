import { motion } from 'framer-motion';
import { Leaf } from 'lucide-react';

// Shared frame for the Login and Register pages: photo on the left, form on the right.
export default function AuthShell({ title, subtitle, children }) {
  return (
    <main className="flex min-h-[calc(100vh-73px)] bg-[#f5f8f3]">
      <div className="relative hidden w-1/2 overflow-hidden lg:block">
        <motion.img
          initial={{ scale: 1.15 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.4, ease: 'easeOut' }}
          src="/images/bakeryFront.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d261a]/90 via-[#0d261a]/40 to-transparent" />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="absolute bottom-12 left-12 right-12 text-white">
          <p className="text-4xl font-extrabold leading-tight">Good food deserves a second chance.</p>
          <p className="mt-3 max-w-md text-green-100">Every deal you rescue keeps food out of the bin and money in your pocket.</p>
        </motion.div>
      </div>

      <div className="flex w-full items-center justify-center px-4 py-10 lg:w-1/2">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
          <div className="text-center">
            <motion.div initial={{ rotate: -20, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring' }} className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100 text-green-800">
              <Leaf size={32} />
            </motion.div>
            <h1 className="mt-5 text-3xl font-bold text-gray-900">{title}</h1>
            <p className="mt-2 text-sm text-gray-500">{subtitle}</p>
          </div>
          {children}
        </motion.div>
      </div>
    </main>
  );
}
