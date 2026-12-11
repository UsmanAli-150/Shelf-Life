const UserService = require('../../src/application/services/UserService');

// Week 6, Task 3: mock the database repository in a service test.
// The repositories here are jest.fn() mocks, so no database (real or in-memory) is used.
describe('UserService with mocked repositories', () => {
  let users;
  let stores;
  let service;

  beforeEach(() => {
    users = {
      findByEmail: jest.fn(),
      create: jest.fn(async (data) => ({ id: 'u-1', createdAt: new Date(), ...data })),
      findById: jest.fn(),
    };
    stores = {
      create: jest.fn(async (data) => ({ id: 's-1', ...data })),
      findByOwnerId: jest.fn(async () => null),
    };
    service = new UserService({ users, stores }, { saltRounds: 4 });
  });

  test('registerUser checks the email, then saves a hashed password', async () => {
    users.findByEmail.mockResolvedValue(null);

    const user = await service.registerUser({ name: 'Sania', email: ' SANIA@Test.com', password: 'secret123' });

    expect(users.findByEmail).toHaveBeenCalledWith('sania@test.com');
    expect(users.create).toHaveBeenCalledTimes(1);
    const saved = users.create.mock.calls[0][0];
    expect(saved.passwordHash).toMatch(/^\$2[aby]\$/); // a bcrypt hash, never the plain password
    expect(saved.passwordHash).not.toContain('secret123');
    expect(user.passwordHash).toBeUndefined();
    expect(stores.create).not.toHaveBeenCalled();
  });

  test('registerUser refuses an email that already exists, without saving', async () => {
    users.findByEmail.mockResolvedValue({ id: 'u-9', email: 'sania@test.com' });

    await expect(service.registerUser({ name: 'Sania', email: 'sania@test.com', password: 'secret123' })).rejects.toMatchObject({ status: 409 });
    expect(users.create).not.toHaveBeenCalled();
  });

  test('a store owner gets a store created for them', async () => {
    users.findByEmail.mockResolvedValue(null);

    await service.registerUser({ name: 'Tahir', email: 'tahir@test.com', password: 'secret123', role: 'storeOwner', storeName: 'Tahir Bakers' });

    expect(stores.create).toHaveBeenCalledWith(expect.objectContaining({ ownerId: 'u-1', name: 'Tahir Bakers' }));
  });

  test('validatePassword returns null for an unknown email', async () => {
    users.findByEmail.mockResolvedValue(null);
    await expect(service.validatePassword('nobody@test.com', 'x')).resolves.toBeNull();
  });
});
