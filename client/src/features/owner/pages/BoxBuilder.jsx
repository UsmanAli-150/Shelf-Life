import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, Plus, CircleCheck, X, LoaderCircle, Package } from 'lucide-react';

import PageHeading from '../components/PageHeading';
import { useToast } from '../../../shared/ui/Toaster';
import { createOwnerBox, deleteOwnerBox } from '../ownerService';
import { previewBoxPrice } from '../data/ownerData';
import { money, formatDateTime } from '../../../shared/lib/format';

// Tahir: the Mystery Box generation form. The owner picks 2-12 items from
// their live stock; the server (Usman's generateMysteryBox) works out the price.
/** For sale / Expired (unsold, food inside has expired) / Sold */
function boxState(box) {
  if (box.status !== 'available') return { label: 'Sold', badge: 'soon' };
  if (box.expiresAt && Date.parse(box.expiresAt) <= Date.now()) return { label: 'Expired', badge: 'expired' };
  return { label: 'For sale', badge: 'fresh' };
}

export default function BoxBuilder({ boxes, products, refresh }) {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [picked, setPicked] = useState({}); // productId -> quantity
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(null);

  const available = products.filter((p) => !p.isExpired && p.quantity > 0);
  const lines = available.filter((p) => picked[p.id]);
  const itemCount = lines.reduce((n, p) => n + picked[p.id], 0);
  const worth = lines.reduce((n, p) => n + p.currentPrice * picked[p.id], 0);
  const price = previewBoxPrice(worth);

  const change = (product, delta) => {
    setPicked((prev) => {
      const next = Math.max(0, Math.min(product.quantity, (prev[product.id] || 0) + delta));
      const copy = { ...prev };
      if (next === 0) delete copy[product.id];
      else copy[product.id] = next;
      return copy;
    });
    setError('');
  };

  async function createBox(e) {
    e.preventDefault();
    if (!title.trim()) return setError('Give the box a name.');
    if (itemCount < 2 || itemCount > 12) return setError('A box needs between 2 and 12 items.');

    setSaving(true);
    try {
      await createOwnerBox({ title: title.trim(), items: lines.map((p) => ({ productId: p.id, quantity: picked[p.id] })) });
      toast('Mystery Box created! Customers can buy it now.');
      setTitle('');
      setPicked({});
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeBox(box) {
    setRemoving(box.id);
    try {
      await deleteOwnerBox(box.id);
      toast('Box removed and items returned to stock.');
      await refresh();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setRemoving(null);
    }
  }

  return (
    <>
      <PageHeading title="Mystery Boxes" description="Bundle items that are close to expiry into a surprise box at a low fixed price." />

      <div className="mystery-layout">
        <section className="panel create-box-panel">
          <div className="panel-heading">
            <div>
              <h3>Create a Mystery Box</h3>
              <p>Pick 2–12 items from your stock</p>
            </div>
            <div className="gift-heading-icon"><Gift size={22} /></div>
          </div>

          <form className="box-form" onSubmit={createBox}>
            <label htmlFor="box-title">Box Name</label>
            <input id="box-title" type="text" placeholder="e.g. Evening Bakery Rescue" value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} />

            <label>Items ({itemCount} picked)</label>
            <div className="picker-list">
              {available.length === 0 && <p className="empty-table">No items in stock. Add products in Inventory first.</p>}
              {available.map((p) => {
                const qty = picked[p.id] || 0;
                return (
                  <motion.div layout key={p.id} className={`picker-item ${qty ? 'selected' : ''}`}>
                    {p.imageUrl ? <img src={p.imageUrl} alt="" /> : <div className="table-product-icon"><Package size={18} /></div>}
                    <div className="picker-info">
                      <strong>{p.name}</strong>
                      <span>{money(p.currentPrice)} now · {p.quantity} in stock</span>
                    </div>
                    <div className="qty-stepper">
                      <button type="button" aria-label={`One less ${p.name}`} onClick={() => change(p, -1)}>−</button>
                      <span>{qty}</span>
                      <button type="button" aria-label={`One more ${p.name}`} onClick={() => change(p, 1)}>+</button>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <AnimatePresence>
              {itemCount > 0 && (
                <motion.div className="box-preview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
                  <div>Worth<strong>{money(worth)}</strong></div>
                  <div>Customer pays<strong>{money(price)}</strong></div>
                  <div>Saving<strong>{worth ? Math.round((1 - price / worth) * 100) : 0}%</strong></div>
                </motion.div>
              )}
            </AnimatePresence>

            {error && <p role="alert" style={{ color: 'var(--color-red-500)', fontSize: 13, marginTop: 10 }}>{error}</p>}

            <button type="submit" className="primary-btn create-box-btn" disabled={saving}>
              {saving ? <LoaderCircle size={18} className="animate-spin" /> : <Plus size={18} />} Create Mystery Box
            </button>
          </form>
        </section>

        <section className="panel box-info-panel">
          <motion.div className="box-info-art" animate={{ rotate: [0, -6, 6, 0] }} transition={{ repeat: Infinity, duration: 3, repeatDelay: 2 }}>
            <Gift size={43} />
          </motion.div>
          <h3>What is a Mystery Box?</h3>
          <p>Customers buy a surprise selection of surplus food for about 40% of its value. They only see what's inside after buying.</p>
          <div className="box-benefit"><CircleCheck size={17} /> Items leave your shelf straight away</div>
          <div className="box-benefit"><CircleCheck size={17} /> Delete an unsold box to restock the items</div>
          <div className="box-benefit"><CircleCheck size={17} /> Sales count towards your impact</div>
        </section>
      </div>

      <section className="panel boxes-list-panel">
        <div className="panel-heading">
          <div>
            <h3>Your Mystery Boxes</h3>
            <p>Unsold boxes can be removed. A box stops selling when the first item inside it expires.</p>
          </div>
          <span className="count-pill">{boxes.length} Boxes</span>
        </div>

        {boxes.length === 0 ? (
          <p className="empty-table">No mystery boxes yet.</p>
        ) : (
          <div className="box-list">
            <AnimatePresence>
              {boxes.map((box) => (
                <motion.div layout className="box-list-item" key={box.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }}>
                  <div className="box-list-icon"><Gift size={20} /></div>
                  <div className="box-list-info">
                    <strong>{box.title}</strong>
                    <span>
                      {box.itemCount} items · worth {money(box.worth)} · sells for {money(box.price)} · made {formatDateTime(box.createdAt)}
                      {box.expiresAt && ` · good until ${formatDateTime(box.expiresAt)}`}
                    </span>
                    <span style={{ fontSize: 11 }}>{box.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</span>
                  </div>
                  <span className={`status-badge ${boxState(box).badge}`}>{boxState(box).label}</span>
                  {box.status === 'available' && (
                    <button className="delete-box-btn" aria-label={`Remove ${box.title}`} onClick={() => removeBox(box)} disabled={removing === box.id}>
                      {removing === box.id ? <LoaderCircle size={17} className="animate-spin" /> : <X size={17} />}
                    </button>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>
    </>
  );
}
