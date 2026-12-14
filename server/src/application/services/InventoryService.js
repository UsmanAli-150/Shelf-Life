const { badRequest, notFound, conflict } = require('../../domain/errors');
const { toProductView } = require('./productView');

const MAX_EXPIRY_DAYS = 30;

/** Expiry must be in the future and not absurdly far away (used when creating AND updating). */
function assertExpiry(expiresAt, now) {
  if (expiresAt <= now) throw badRequest('Expiry must be in the future.');
  if (expiresAt.getTime() - now.getTime() > MAX_EXPIRY_DAYS * 24 * 60 * 60 * 1000) {
    throw badRequest(`Expiry can be at most ${MAX_EXPIRY_DAYS} days from now.`);
  }
}

function readProductInput(body, { partial = false } = {}) {
  const data = {};
  const need = (field) => !partial || body[field] !== undefined;

  if (need('name')) {
    if (!body.name || !String(body.name).trim()) throw badRequest('Product name is required.');
    data.name = String(body.name).trim().slice(0, 120);
  }
  if (body.description !== undefined) data.description = String(body.description).slice(0, 500);
  if (body.imageUrl !== undefined) data.imageUrl = body.imageUrl ? String(body.imageUrl) : null;
  if (need('categoryId')) {
    if (!Number.isInteger(Number(body.categoryId))) throw badRequest('Choose a category.');
    data.categoryId = Number(body.categoryId);
  }
  if (need('originalPrice')) {
    const price = Number(body.originalPrice);
    if (!Number.isInteger(price) || price <= 0) throw badRequest('Price must be a whole number above 0.');
    data.originalPrice = price;
  }
  if (need('quantity')) {
    const qty = Number(body.quantity);
    if (!Number.isInteger(qty) || qty < 0) throw badRequest('Stock must be 0 or more.');
    data.quantity = qty;
  }
  // The stock the edit form showed when it was opened (see InventoryService.update)
  if (body.expectedQuantity !== undefined) {
    const expected = Number(body.expectedQuantity);
    if (!Number.isInteger(expected) || expected < 0) throw badRequest('expectedQuantity must be 0 or more.');
    data.expectedQuantity = expected;
  }
  if (body.weightGrams !== undefined) {
    const grams = Number(body.weightGrams);
    if (!Number.isInteger(grams) || grams <= 0) throw badRequest('Weight must be a whole number of grams.');
    data.weightGrams = grams;
  }
  if (need('expiresAt')) {
    // new Date(null) is 1 January 1970 and would look "valid", so reject these explicitly
    if (body.expiresAt === null || body.expiresAt === '' || typeof body.expiresAt === 'boolean') {
      throw badRequest('Enter a valid expiry date and time.');
    }
    const expires = new Date(body.expiresAt);
    if (Number.isNaN(expires.getTime())) throw badRequest('Enter a valid expiry date and time.');
    data.expiresAt = expires;
  }
  return data;
}

/** The store owner's product management (Bia's /owner/products endpoints). */
class InventoryService {
  constructor({ repos, unitOfWork, now = () => new Date() }) {
    this.repos = repos;
    this.unitOfWork = unitOfWork;
    this.now = now;
  }

  async list(storeId) {
    const now = this.now();
    return (await this.repos.products.listByStore(storeId)).map((p) => toProductView(p, now));
  }

  async create(storeId, body) {
    const data = readProductInput(body);
    assertExpiry(data.expiresAt, this.now());
    if (!(await this.repos.categories.findById(data.categoryId))) throw badRequest('Category not found.');
    const product = await this.repos.products.create({ ...data, storeId, isActive: true });
    return toProductView(product, this.now());
  }

  /**
   * Changes a product. Runs in one transaction with the product row locked, so a customer
   * reserving at the same moment waits instead of being overwritten.
   *
   * Stock safety: the edit form sends `expectedQuantity` (the stock it showed when it was
   * opened) together with a new `quantity`. If customers reserved or bought some units
   * meanwhile, the real stock no longer matches and the change is refused (409), instead of
   * silently putting the reserved units back on the shelf.
   */
  async update(storeId, productId, body) {
    const data = readProductInput(body, { partial: true });
    const { expectedQuantity, ...changes } = data;

    return this.unitOfWork.run(async (repos) => {
      const product = await repos.products.findByIdForUpdate(productId);
      if (!product || product.storeId !== storeId || !product.isActive) throw notFound('Product not found.');

      if (changes.quantity !== undefined && expectedQuantity !== undefined && expectedQuantity !== product.quantity) {
        throw conflict(
          `The stock changed while you were editing (customers reserved or bought some). It is now ${product.quantity}. Close the form, check the stock and try again.`,
        );
      }
      // The edit form always sends the expiry back. Check it only when the owner really changed it
      // (the form works in whole minutes, so a difference under a minute counts as "unchanged").
      // Otherwise an expired product could never get a new price or stock.
      const expiryChanged = changes.expiresAt !== undefined
        && Math.abs(changes.expiresAt.getTime() - new Date(product.expiresAt).getTime()) >= 60 * 1000;
      if (expiryChanged) assertExpiry(changes.expiresAt, this.now());
      if (changes.categoryId !== undefined && !(await repos.categories.findById(changes.categoryId))) {
        throw badRequest('Category not found.');
      }
      return toProductView(await repos.products.update(productId, changes), this.now());
    });
  }

  /**
   * Soft delete: the product disappears from the shop but old orders keep their history.
   * Customers who had it in their cart lose that cart line, so nobody can pay for it afterwards.
   * Lock order (as everywhere): the product row first, then its holds.
   */
  async remove(storeId, productId) {
    return this.unitOfWork.run(async (repos) => {
      const product = await repos.products.findByIdForUpdate(productId);
      if (!product || product.storeId !== storeId || !product.isActive) throw notFound('Product not found.');
      const holds = await repos.reservations.findActiveByProductForUpdate(productId);
      const heldUnits = holds.reduce((sum, r) => sum + r.quantity, 0);
      for (const hold of holds) await repos.reservations.update(hold.id, { status: 'cancelled' });
      await repos.products.update(productId, { isActive: false, quantity: product.quantity + heldUnits });
    });
  }
}

module.exports = { InventoryService, readProductInput };
