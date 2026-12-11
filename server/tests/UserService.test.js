const bcrypt = require('bcrypt');
const UserService = require('../src/application/services/UserService');
const createMemoryRepositories = require('../src/infrastructure/repositories/memory/createMemoryRepositories');

// Bia: UserService
describe('UserService Tests', () => {
  let db;
  let userService;

  beforeEach(() => {
    const memory = createMemoryRepositories();
    db = memory.db;
    userService = new UserService(memory.repos, { saltRounds: 4 });
  });

  test('should register a new user successfully', async () => {
    const user = await userService.registerUser({ name: 'Bia', email: 'Bia@Gmail.com ', password: '123456' });
    expect(user.name).toBe('Bia');
    expect(user.email).toBe('bia@gmail.com');
    expect(user.role).toBe('customer');
    expect(user.passwordHash).toBeUndefined();
  });

  test("should hash the user's password", async () => {
    await userService.registerUser({ name: 'Bia', email: 'bia@gmail.com', password: '123456' });
    expect(db.users[0].passwordHash).not.toBe('123456');
    expect(await bcrypt.compare('123456', db.users[0].passwordHash)).toBe(true);
  });

  test('should not allow duplicate emails', async () => {
    await userService.registerUser({ name: 'Bia', email: 'bia@gmail.com', password: '123456' });
    await expect(userService.registerUser({ name: 'Bia 2', email: 'BIA@gmail.com', password: '123456' })).rejects.toThrow('Email already registered');
  });

  test('should reject short passwords and bad emails', async () => {
    await expect(userService.registerUser({ name: 'A', email: 'a@b.com', password: '123' })).rejects.toThrow('at least 6');
    await expect(userService.registerUser({ name: 'A', email: 'not-an-email', password: '123456' })).rejects.toThrow('valid email');
  });

  test('should create a store for a store owner', async () => {
    const owner = await userService.registerUser({ name: 'Tahir', email: 't@shop.com', password: '123456', role: 'storeOwner', storeName: 'Tahir Mart' });
    expect(owner.role).toBe('storeOwner');
    expect(owner.store.name).toBe('Tahir Mart');
  });

  test('should validate the correct password only', async () => {
    await userService.registerUser({ name: 'Bia', email: 'bia@gmail.com', password: '123456' });
    expect(await userService.validatePassword('bia@gmail.com', '123456')).toMatchObject({ email: 'bia@gmail.com' });
    expect(await userService.validatePassword('bia@gmail.com', 'wrong')).toBeNull();
    expect(await userService.validatePassword('nobody@gmail.com', '123456')).toBeNull();
  });
});
