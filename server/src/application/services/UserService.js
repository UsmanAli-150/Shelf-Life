const bcrypt = require('bcrypt');
const { badRequest, conflict } = require('../../domain/errors');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Registration and login checks (Bia).
 * Uses the user and store repositories, so it works with PostgreSQL or the test arrays.
 */
class UserService {
  constructor({ users, stores }, { saltRounds = 10 } = {}) {
    this.users = users;
    this.stores = stores;
    this.saltRounds = saltRounds;
  }

  // Register a new customer, or a store owner together with their store
  async registerUser({ name, email, password, role = 'customer', storeName, area }) {
    if (!name || !email || !password) {
      throw badRequest('Name, email and password are required');
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    if (!EMAIL.test(normalizedEmail)) {
      throw badRequest('Enter a valid email address');
    }
    if (String(password).length < 6) {
      throw badRequest('Password must be at least 6 characters');
    }
    if (!['customer', 'storeOwner'].includes(role)) {
      throw badRequest('Role must be customer or storeOwner');
    }
    if (role === 'storeOwner' && (!storeName || !String(storeName).trim())) {
      throw badRequest('Store name is required for store owners');
    }
    if (await this.users.findByEmail(normalizedEmail)) {
      throw conflict('Email already registered');
    }

    const passwordHash = await bcrypt.hash(String(password), this.saltRounds);
    const user = await this.users.create({ name: String(name).trim(), email: normalizedEmail, passwordHash, role });

    if (role === 'storeOwner') {
      await this.stores.create({ ownerId: user.id, name: String(storeName).trim(), area: String(area || 'Faisalabad').trim() });
    }
    return this.toSafeUser(user);
  }

  async findByEmail(email) {
    if (!email) return null;
    return this.users.findByEmail(email);
  }

  // Returns the user (without the password hash) or null when the login is wrong
  async validatePassword(email, password) {
    if (!email || !password) return null;
    const user = await this.findByEmail(email);
    if (!user) return null;
    const ok = await bcrypt.compare(String(password), user.passwordHash);
    return ok ? this.toSafeUser(user) : null;
  }

  async getProfile(userId) {
    const user = await this.users.findById(userId);
    return user ? this.toSafeUser(user) : null;
  }

  async toSafeUser(user) {
    const { passwordHash, ...safe } = user;
    if (safe.role === 'storeOwner' && this.stores) {
      const store = await this.stores.findByOwnerId(safe.id);
      safe.store = store ? { id: store.id, name: store.name, area: store.area } : null;
    }
    return safe;
  }
}

module.exports = UserService;
