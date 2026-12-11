const { calculateCurrentPrice } = require('../../domain/pricing');

/** Adds today's price to a product before it is sent to the browser. */
function toProductView(product, now = new Date()) {
  const current = calculateCurrentPrice(product.originalPrice, product.expiresAt, now);
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    imageUrl: product.imageUrl,
    originalPrice: product.originalPrice,
    currentPrice: current ? current.price : null,
    discountPercent: current ? current.discountPercent : 0,
    isExpired: !current,
    quantity: product.quantity,
    weightGrams: product.weightGrams,
    expiresAt: new Date(product.expiresAt).toISOString(),
    category: product.category ? { id: product.category.id, name: product.category.name, slug: product.category.slug } : null,
    store: product.store ? { id: product.store.id, name: product.store.name, area: product.store.area } : null,
  };
}

module.exports = { toProductView };
