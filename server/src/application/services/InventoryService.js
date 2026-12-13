const { badRequest, notFound } = require('../../domain/errors');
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
  constructor({ repos, now = () => new Date() }) {
    this.repos = repos;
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

  async update(storeId, productId, body) {
    const product = await this.repos.products.findById(productId);
    if (!product || product.storeId !== storeId || !product.isActive) throw notFound('Product not found.');
    const data = readProductInput(body, { partial: true });
    if (data.expiresAt !== undefined) assertExpiry(data.expiresAt, this.now());
    if (data.categoryId !== undefined && !(await this.repos.categories.findById(data.categoryId))) {
      throw badRequest('Category not found.');
    }
    return toProductView(await this.repos.products.update(productId, data), this.now());
  }

  /** Soft delete: the product disappears from the shop but old orders keep their history. */
  async remove(storeId, productId) {
    const product = await this.repos.products.findById(productId);
    if (!product || product.storeId !== storeId || !product.isActive) throw notFound('Product not found.');
    await this.repos.products.update(productId, { isActive: false });
  }
}

module.exports = { InventoryService, readProductInput };
