const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'User',
  tableName: 'users',
  columns: {
    id: { type: 'uuid', primary: true, generated: 'uuid' },
    name: { type: 'varchar', length: 80 },
    email: { type: 'varchar', length: 160, unique: true },
    passwordHash: { name: 'password_hash', type: 'varchar', length: 100 },
    role: { type: 'varchar', length: 20 }, // 'customer' | 'storeOwner'
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
  },
});
