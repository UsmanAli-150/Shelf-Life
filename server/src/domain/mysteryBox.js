/**
 * Mystery Rescue Box generator (Usman).
 *
 * A store owner picks some near-expiry products (and how many of each).
 * This function checks the choice and works out the box's value and price.
 * It does not touch the database; MysteryBoxService saves the result.
 */
const { calculateCurrentPrice } = require('./pricing');
const { badRequest } = require('./errors');

const MIN_ITEMS = 2;
const MAX_ITEMS = 12;
const BOX_PRICE_SHARE = 0.4; // the customer pays 40% of what the contents are worth today

/**
 * @param {Array<{ product: object, quantity: number }>} selection
 * @param {Date} [now]
 */
function generateMysteryBox(selection, now = new Date()) {
  if (!Array.isArray(selection) || selection.length === 0) {
    throw badRequest('Choose at least one product for the box.');
  }

  // The same product twice would let the stock checks below be passed twice. Merge such lines first.
  const productIds = selection.map(({ product }) => product.id);
  if (new Set(productIds).size !== productIds.length) {
    throw badRequest('Each product can appear only once in a box. Increase its quantity instead.');
  }

  const items = selection.map(({ product, quantity }) => {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw badRequest(`Choose a valid quantity for ${product.name}.`);
    }
    if (quantity > product.quantity) {
      throw badRequest(`Only ${product.quantity} left of ${product.name}.`);
    }
    const current = calculateCurrentPrice(product.originalPrice, product.expiresAt, now);
    if (!current) {
      throw badRequest(`${product.name} has expired and cannot go in a box.`);
    }
    return {
      productId: product.id,
      name: product.name,
      imageUrl: product.imageUrl || null,
      quantity,
      unitPrice: current.price,
      weightGrams: product.weightGrams,
    };
  });

  const storeIds = new Set(selection.map(({ product }) => product.storeId));
  if (storeIds.size > 1) {
    throw badRequest('All items in a box must come from your own store.');
  }

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  if (itemCount < MIN_ITEMS) throw badRequest(`A box needs at least ${MIN_ITEMS} items.`);
  if (itemCount > MAX_ITEMS) throw badRequest(`A box can hold at most ${MAX_ITEMS} items.`);

  const worth = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const price = Math.max(50, Math.floor((worth * BOX_PRICE_SHARE) / 10) * 10);
  const weightGrams = items.reduce((sum, item) => sum + (item.weightGrams || 0) * item.quantity, 0);

  // The box can only be sold while ALL the food inside is still good
  const expiresAt = new Date(Math.min(...selection.map(({ product }) => new Date(product.expiresAt).getTime())));

  return { items, itemCount, worth, price, weightGrams, expiresAt };
}

module.exports = { generateMysteryBox, MIN_ITEMS, MAX_ITEMS, BOX_PRICE_SHARE };
