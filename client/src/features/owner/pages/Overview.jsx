import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Package, ShoppingBasket, Gift, AlertTriangle, Leaf, Wallet, ReceiptText } from 'lucide-react';

import StatCard from '../components/StatCard';
import PageHeading from '../components/PageHeading';
import { getExpiryStatus } from '../data/ownerData';
import { money, formatDateTime } from '../../../shared/lib/format';

const FOOD_TARGET_KG = 50;

export default function Overview({ products, boxes, analytics, orders }) {
  const urgent = products.filter((item) => ['Urgent', 'Expired'].includes(getExpiryStatus(item.expiresAt))).length;
  const soonest = [...products].sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt)).slice(0, 5);
  const progress = Math.min(100, Math.round(((analytics?.foodSavedKg || 0) / FOOD_TARGET_KG) * 100));

  return (
    <>
      <PageHeading title="Dashboard Overview" description="Here's what's happening with your store today." />

      <div className="stats-grid">
        <StatCard index={0} title="Products Listed" value={products.length} note={`${analytics?.liveProducts ?? 0} live in the shop`} icon={Package} color="green" />
        <StatCard index={1} title="Items in Stock" value={analytics?.totalStock ?? 0} note="Available stock quantity" icon={ShoppingBasket} color="blue" />
        <StatCard index={2} title="Mystery Boxes" value={boxes.filter((b) => b.status === 'available').length} note={`${analytics?.boxesSold ?? 0} sold so far`} icon={Gift} color="purple" />
        <StatCard index={3} title="Urgent Expiry" value={urgent} note="Expiring within 6 hours" icon={AlertTriangle} color="orange" />
      </div>

      <div className="overview-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Expiring First</h3>
              <p>Products closest to their expiry time</p>
            </div>
            <Link to="/inventory" className="text-link">View All</Link>
          </div>

          <div className="recent-list">
            {soonest.length === 0 && <p className="empty-table">No products yet. Add your first one in Inventory.</p>}
            {soonest.map((item, i) => {
              const status = getExpiryStatus(item.expiresAt);
              return (
                <motion.div className="recent-item" key={item.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt="" style={{ width: 42, height: 42, borderRadius: 10, objectFit: 'cover' }} />
                  ) : (
                    <div className="recent-product-icon"><Package size={19} /></div>
                  )}
                  <div className="recent-product-info">
                    <strong>{item.name}</strong>
                    <span>
                      {item.category?.name} · {item.quantity} left · {item.isExpired ? 'expired' : `${money(item.currentPrice)} now`}
                    </span>
                  </div>
                  <span className={`status-badge ${status.toLowerCase()}`}>{status}</span>
                </motion.div>
              );
            })}
          </div>
        </section>

        <section className="panel impact-mini">
          <div className="impact-leaf"><Leaf size={28} /></div>
          <h3>Your Environmental Impact</h3>
          <p>Food rescued by your store</p>
          <div className="impact-number">{analytics?.foodSavedKg ?? 0} kg</div>
          <span className="impact-caption">{analytics?.co2SavedKg ?? 0} kg CO₂ avoided</span>
          <div className="impact-progress">
            <motion.span initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1, ease: 'easeOut' }} style={{ display: 'block' }} />
          </div>
          <p className="impact-message">{progress}% of a {FOOD_TARGET_KG} kg goal. Keep rescuing food!</p>
          <Link to="/analytics" className="primary-btn impact-link">View Analytics</Link>
        </section>
      </div>

      <section className="panel" style={{ marginTop: 22 }}>
        <div className="panel-heading">
          <div>
            <h3>Recent Orders</h3>
            <p>{money(analytics?.moneyRecovered ?? 0)} recovered from {analytics?.ordersCount ?? 0} orders</p>
          </div>
          <Wallet size={22} className="text-green-700" />
        </div>
        <div className="recent-list">
          {orders.length === 0 && <p className="empty-table">No orders yet.</p>}
          {orders.slice(0, 5).map((o) => (
            <div className="recent-item" key={o.id}>
              <div className="recent-product-icon">{o.mysteryBoxId ? <Gift size={19} /> : <ReceiptText size={19} />}</div>
              <div className="recent-product-info">
                <strong>{o.quantity} × {o.name}</strong>
                <span>{o.orderCode} · {o.customerName} · {formatDateTime(o.createdAt)}</span>
              </div>
              <strong>{money(o.unitPrice * o.quantity)}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="panel quick-actions">
        <h3>Quick Actions</h3>
        <div className="quick-action-grid">
          <Link to="/inventory"><Package size={21} /> Manage Inventory</Link>
          <Link to="/mystery-boxes"><Gift size={21} /> Create Mystery Box</Link>
          <Link to="/analytics"><Leaf size={21} /> View Impact</Link>
        </div>
      </section>
    </>
  );
}
