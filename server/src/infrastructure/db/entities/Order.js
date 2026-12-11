const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'Order',
  tableName: 'orders',
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    userId: { name: 'user_id', type: 'uuid' },
    total: { type: 'int' },
    paymentMethod: { name: 'payment_method', type: 'varchar', length: 20 },
    paymentStatus: { name: 'payment_status', type: 'varchar', length: 20 },
    paymentReference: { name: 'payment_reference', type: 'varchar', length: 60, nullable: true },
    status: { type: 'varchar', length: 20, default: 'confirmed' },
    pickupCode: { name: 'pickup_code', type: 'varchar', length: 4 },
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
  },
  relations: {
    user: { type: 'many-to-one', target: 'User', joinColumn: { name: 'user_id' }, onDelete: 'CASCADE' },
    items: { type: 'one-to-many', target: 'OrderItem', inverseSide: 'order' },
  },
});
