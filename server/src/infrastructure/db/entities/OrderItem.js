const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'OrderItem',
  tableName: 'order_items',
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    orderId: { name: 'order_id', type: 'int' },
    storeId: { name: 'store_id', type: 'uuid' },
    productId: { name: 'product_id', type: 'uuid', nullable: true },
    mysteryBoxId: { name: 'mystery_box_id', type: 'uuid', nullable: true },
    name: { type: 'varchar', length: 120 },
    quantity: { type: 'int' },
    unitPrice: { name: 'unit_price', type: 'int' },
    weightGrams: { name: 'weight_grams', type: 'int' },
  },
  relations: {
    order: { type: 'many-to-one', target: 'Order', joinColumn: { name: 'order_id' }, inverseSide: 'items', onDelete: 'CASCADE' },
    store: { type: 'many-to-one', target: 'Store', joinColumn: { name: 'store_id' } },
  },
});
