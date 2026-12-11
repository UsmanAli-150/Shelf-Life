const { generateMysteryBox } = require('../../domain/mysteryBox');
const { badRequest, notFound, conflict } = require('../../domain/errors');
const { PAYMENT_METHODS, pickupCode } = require('./CheckoutService');

/**
 * Creating, selling and removing Mystery Rescue Boxes.
 * The items go into the box straight away, so they leave the shelf.
 */
class MysteryBoxService {
  constructor({ unitOfWork, repos, paymentGateway, now = () => new Date() }) {
    this.unitOfWork = unitOfWork;
    this.repos = repos;
    this.paymentGateway = paymentGateway;
    this.now = now;
  }

  async create(storeId, { title, items }) {
    if (!title || !String(title).trim()) throw badRequest('Give the box a name.');
    if (!Array.isArray(items) || items.length === 0) throw badRequest('Choose the products to put in the box.');

    return this.unitOfWork.run(async (repos) => {
      const selection = [];
      for (const { productId, quantity } of items) {
        const product = await repos.products.findByIdForUpdate(productId);
        if (!product || !product.isActive || product.storeId !== storeId) {
          throw badRequest('You can only add products from your own store.');
        }
        selection.push({ product, quantity: Number(quantity) });
      }

      const box = generateMysteryBox(selection, this.now());
      for (const { product, quantity } of selection) {
        await repos.products.update(product.id, { quantity: product.quantity - quantity });
      }
      return repos.boxes.create({ storeId, title: String(title).trim(), ...box, status: 'available' });
    });
  }

  /** Owner removes an unsold box: its items go back on the shelf. */
  async remove(storeId, boxId) {
    return this.unitOfWork.run(async (repos) => {
      const box = await repos.boxes.findByIdForUpdate(boxId);
      if (!box || box.storeId !== storeId) throw notFound('Box not found.');
      if (box.status !== 'available') throw conflict('This box has already been sold.');
      for (const item of box.items) {
        const product = await repos.products.findByIdForUpdate(item.productId);
        if (product) await repos.products.update(product.id, { quantity: product.quantity + item.quantity });
      }
      await repos.boxes.delete(box.id);
    });
  }

  /** Customer buys a box. Returns the order and the revealed contents. */
  async buy(userId, boxId, { paymentMethod } = {}) {
    if (!PAYMENT_METHODS.includes(paymentMethod)) throw badRequest('Choose a payment method.');

    return this.unitOfWork.run(async (repos) => {
      const box = await repos.boxes.findByIdForUpdate(boxId);
      if (!box) throw notFound('Box not found.');
      if (box.status !== 'available') throw conflict('Sorry, someone else just bought this box.');

      const payment = await this.paymentGateway.charge({ amount: box.price, method: paymentMethod });
      const order = await repos.orders.create(
        { userId, total: box.price, paymentMethod, paymentStatus: payment.status, paymentReference: payment.reference, status: 'confirmed', pickupCode: pickupCode() },
        [{ storeId: box.storeId, mysteryBoxId: box.id, name: `Mystery Box: ${box.title}`, quantity: 1, unitPrice: box.price, weightGrams: box.weightGrams }],
      );
      const sold = await repos.boxes.update(box.id, { status: 'sold', buyerId: userId, soldAt: this.now() });
      return { order, box: sold };
    });
  }

  /** What customers see before buying: everything except the contents. */
  static publicView(box) {
    return {
      id: box.id,
      title: box.title,
      price: box.price,
      worth: box.worth,
      itemCount: box.itemCount,
      weightGrams: box.weightGrams,
      status: box.status,
      createdAt: box.createdAt,
      store: box.store ? { id: box.store.id, name: box.store.name, area: box.store.area } : null,
    };
  }
}

module.exports = MysteryBoxService;
