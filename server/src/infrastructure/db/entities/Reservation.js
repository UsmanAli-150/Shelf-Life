const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'Reservation',
  tableName: 'reservations',
  columns: {
    id: { type: 'uuid', primary: true, generated: 'uuid' },
    userId: { name: 'user_id', type: 'uuid' },
    productId: { name: 'product_id', type: 'uuid' },
    quantity: { type: 'int' },
    unitPrice: { name: 'unit_price', type: 'int' },
    status: { type: 'varchar', length: 12 }, // active | expired | converted | cancelled
    expiresAt: { name: 'expires_at', type: 'timestamptz' },
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
  },
  relations: {
    user: { type: 'many-to-one', target: 'User', joinColumn: { name: 'user_id' }, onDelete: 'CASCADE' },
    product: { type: 'many-to-one', target: 'Product', joinColumn: { name: 'product_id' } },
  },
});
