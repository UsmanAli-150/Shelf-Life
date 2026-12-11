import { useEffect, useState } from 'react';
import { motion, animate } from 'framer-motion';

/** Counts up to the number when the card appears. */
function CountUp({ value, format = (n) => n }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const controls = animate(0, Number(value) || 0, { duration: 0.9, ease: 'easeOut', onUpdate: (v) => setShown(v) });
    return () => controls.stop();
  }, [value]);
  const decimals = String(value).includes('.') ? 1 : 0;
  return format(Number(shown.toFixed(decimals)));
}

export default function StatCard({ title, value, format, note, icon: Icon, color, index = 0 }) {
  return (
    <motion.div className="stat-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.07 }} whileHover={{ y: -4 }}>
      <div className={`stat-icon ${color}`}>
        <Icon size={23} />
      </div>
      <p className="stat-title">{title}</p>
      <h2>{typeof value === 'number' ? <CountUp value={value} format={format} /> : value}</h2>
      <span className="stat-note">{note}</span>
    </motion.div>
  );
}
