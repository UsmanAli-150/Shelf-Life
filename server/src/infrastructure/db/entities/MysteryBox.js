const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'MysteryBox',
  tableName: 'mystery_boxes',
  columns: {
    id: { type: 'uuid', primary: true, generated: 'uuid' },
    storeId: { name: 'store_id', type: 'uuid' },
    title: { type: 'varchar', length: 100 },
    price: { type: 'int' },
    worth: { type: 'int' },
    itemCount: { name: 'item_count', type: 'int' },
    weightGrams: { name: 'weight_grams', type: 'int' },
    items: { type: 'jsonb' }, // [{ productId, name, imageUrl, quantity, unitPrice, weightGrams }]
    status: { type: 'varchar', length: 12, default: 'available' }, // available | sold
    buyerId: { name: 'buyer_id', type: 'uuid', nullable: true },
    expiresAt: { name: 'expires_at', type: 'timestamptz' }, // earliest expiry of the food inside
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
    soldAt: { name: 'sold_at', type: 'timestamptz', nullable: true },
  },
  relations: {
    store: { type: 'many-to-one', target: 'Store', joinColumn: { name: 'store_id' } },
  },
});
