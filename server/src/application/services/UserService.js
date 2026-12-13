const bcrypt = require('bcrypt');
const { badRequest, conflict } = require('../../domain/errors');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Same limits as the database columns, so a long value gives a clear 400 instead of a server error
const LIMITS = { name: 80, email: 160, password: 72, storeName: 100, area: 80 };
const isUniqueViolation = (error) => Boolean(error && (error.code === '23505' || (error.driverError && error.driverError.code === '23505')));

/**
 * Registration and login checks (Bia).
 * Uses the user and store repositories, so it works with PostgreSQL or the test arrays.
 */
class UserService {
  constructor({ users, stores }, { saltRounds = 10, unitOfWork = null } = {}) {
    this.users = users;
    this.stores = stores;
    this.saltRounds = saltRounds;
    this.unitOfWork = unitOfWork; // when given, the user and the store are saved in ONE transaction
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
    const cleanName = String(name).trim();
    const cleanStore = role === 'storeOwner' ? String(storeName).trim() : '';
    const cleanArea = String(area || 'Faisalabad').trim();
    if (cleanName.length > LIMITS.name) throw badRequest(`Name can have at most ${LIMITS.name} characters`);
    if (normalizedEmail.length > LIMITS.email) throw badRequest(`Email can have at most ${LIMITS.email} characters`);
    if (String(password).length > LIMITS.password) throw badRequest(`Password can have at most ${LIMITS.password} characters`);
    if (cleanStore.length > LIMITS.storeName) throw badRequest(`Store name can have at most ${LIMITS.storeName} characters`);
    if (cleanArea.length > LIMITS.area) throw badRequest(`Area can have at most ${LIMITS.area} characters`);

    if (await this.users.findByEmail(normalizedEmail)) {
      throw conflict('Email already registered');
    }

    const passwordHash = await bcrypt.hash(String(password), this.saltRounds);

    // The user and the store are created together: if the store fails, the user is rolled back too.
    const createBoth = async ({ users, stores }) => {
      if (await users.findByEmail(normalizedEmail)) throw conflict('Email already registered');
      const created = await users.create({ name: cleanName, email: normalizedEmail, passwordHash, role });
      if (role === 'storeOwner') await stores.create({ ownerId: created.id, name: cleanStore, area: cleanArea });
      return created;
    };

    let user;
    try {
      user = this.unitOfWork ? await this.unitOfWork.run(createBoth) : await createBoth({ users: this.users, stores: this.stores });
    } catch (error) {
      // Two people registering the same email at the same moment: the database's UNIQUE rule stops the second one.
      if (isUniqueViolation(error)) throw conflict('Email already registered');
      throw error;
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
