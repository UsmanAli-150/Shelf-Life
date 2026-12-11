import { useEffect, useState } from 'react';
import { Clock3 } from 'lucide-react';
import { formatTimeLeft, timeLeftParts } from '../../lib/format';

// Maira: live countdown until the product expires (updates every second)
function CountdownTimer({ expiresAt, className = '', onExpire }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const { ms } = timeLeftParts(expiresAt, now);

  useEffect(() => {
    if (ms <= 0 && onExpire) onExpire();
  }, [ms, onExpire]);

  const tone =
    ms <= 0 ? 'bg-gray-100 text-gray-500'
      : ms <= 2 * 3600e3 ? 'bg-red-50 text-red-700'
        : ms <= 12 * 3600e3 ? 'bg-orange-50 text-orange-700'
          : 'bg-green-50 text-green-800';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums shadow-sm ${tone} ${className}`}>
      <Clock3 size={14} className={ms > 0 && ms <= 2 * 3600e3 ? 'animate-pulse' : ''} />
      {formatTimeLeft(expiresAt, now)}
    </span>
  );
}

export default CountdownTimer;
