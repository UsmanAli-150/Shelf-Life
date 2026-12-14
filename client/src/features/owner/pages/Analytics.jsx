import { useState } from 'react';
import { motion } from 'framer-motion';
import { Leaf, ShoppingBasket, TrendingUp, Cloud, AlertTriangle } from 'lucide-react';

import StatCard from '../components/StatCard';
import PageHeading from '../components/PageHeading';
import { money, formatDateTime } from '../../../shared/lib/format';

const FOOD_TARGET_KG = 50;
const dayName = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-PK', { weekday: 'short' });

// Tahir: Impact Analytics tab, from GET /api/owner/analytics
export default function Analytics({ analytics }) {
  const [metric, setMetric] = useState('foodSavedKg');
  if (!analytics) return null;

  const daily = analytics.daily || [];
  const max = Math.max(1, ...daily.map((d) => d[metric]));
  const progress = Math.min(100, Math.round((analytics.foodSavedKg / FOOD_TARGET_KG) * 100));
  const show = (v) => (metric === 'revenue' ? money(v) : `${v} kg`);

  return (
    <>
      <PageHeading title="Impact Analytics" description="See how your store is helping reduce food waste." />

      <div className="stats-grid">
        <StatCard index={0} title="Total Food Saved" value={analytics.foodSavedKg} format={(n) => `${n} kg`} note="Weight of food sold instead of wasted" icon={Leaf} color="green" />
        <StatCard index={1} title="Items Rescued" value={analytics.itemsSold} note={`Across ${analytics.ordersCount} orders`} icon={ShoppingBasket} color="blue" />
        <StatCard index={2} title="Money Recovered" value={analytics.moneyRecovered} format={money} note="Income from stock that would be thrown away" icon={TrendingUp} color="purple" />
        <StatCard index={3} title="CO₂ Avoided" value={analytics.co2SavedKg} format={(n) => `${n} kg`} note="About 2.5 kg per kg of food" icon={Cloud} color="orange" />
      </div>

      <div className="analytics-grid">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h3>{metric === 'revenue' ? 'Money Recovered' : 'Food Saved'}, Last 7 Days</h3>
              <p>From real orders placed at your store</p>
            </div>
            <div className="flex gap-1 rounded-lg bg-gray-100 p-1 text-xs font-bold">
              {[['foodSavedKg', 'Food'], ['revenue', 'Money']].map(([key, text]) => (
                <button key={key} type="button" onClick={() => setMetric(key)} className={`relative rounded-md px-3 py-1.5 ${metric === key ? 'text-white' : 'text-gray-600'}`}>
                  {metric === key && <motion.span layoutId="metric-pill" className="absolute inset-0 rounded-md bg-green-700" />}
                  <span className="relative">{text}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bar-chart">
            {daily.map((item, i) => (
              <div className="bar-column" key={item.date}>
                <strong>{show(item[metric])}</strong>
                <div className="bar-track">
                  <motion.div
                    key={metric}
                    className="bar-fill"
                    initial={{ height: 0 }}
                    animate={{ height: `${(item[metric] / max) * 100}%` }}
                    transition={{ duration: 0.6, delay: i * 0.06, ease: 'easeOut' }}
                  />
                </div>
                <span>{dayName(item.date)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel analytics-message">
          <div className="impact-large-icon"><Leaf size={34} /></div>
          <h3>Making a Difference!</h3>
          <p>Every product rescued helps reduce food waste and supports a more sustainable food system.</p>
          <div className="big-impact-number">{analytics.foodSavedKg} kg</div>
          <span>Total food saved</span>
        </section>
      </div>

      <section className="panel">
        <h3 className="section-title">Your Contribution</h3>
        <div className="contribution-row">
          <div>
            <strong>Food Rescue Progress</strong>
            <p>Target: {FOOD_TARGET_KG} kg</p>
          </div>
          <strong>{progress}%</strong>
        </div>
        <div className="wide-progress">
          <motion.span initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1.1, ease: 'easeOut' }} style={{ display: 'block' }} />
        </div>
      </section>

      {analytics.expiringSoon?.length > 0 && (
        <section className="panel" style={{ marginTop: 22 }}>
          <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} color="var(--color-orange-600)" /> Expiring in the next 24 hours
          </h3>
          <div className="recent-list">
            {analytics.expiringSoon.map((p) => (
              <div className="recent-item" key={p.id}>
                <div className="recent-product-info">
                  <strong>{p.name}</strong>
                  <span>{p.quantity} left · {formatDateTime(p.expiresAt)}</span>
                </div>
                <strong style={{ color: 'var(--color-green-800)' }}>{money(p.currentPrice)} (-{p.discountPercent}%)</strong>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
