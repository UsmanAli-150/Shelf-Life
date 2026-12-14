import { motion } from 'framer-motion';

export default function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl border border-dashed border-green-200 bg-white px-6 py-16 text-center"
    >
      {Icon && (
        <motion.div
          initial={{ scale: 0.6, rotate: -8 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 14 }}
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-50 text-green-800"
        >
          <Icon size={30} />
        </motion.div>
      )}
      <h3 className="mt-5 text-xl font-bold text-gray-900">{title}</h3>
      {text && <p className="mx-auto mt-2 max-w-md text-gray-500">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  );
}
