const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'Product',
  tableName: 'products',
  columns: {
    id: { type: 'uuid', primary: true, generated: 'uuid' },
    storeId: { name: 'store_id', type: 'uuid' },
    categoryId: { name: 'category_id', type: 'int' },
    name: { type: 'varchar', length: 120 },
    description: { type: 'text', default: '' },
    imageUrl: { name: 'image_url', type: 'text', nullable: true },
    originalPrice: { name: 'original_price', type: 'int' },
    quantity: { type: 'int' },
    weightGrams: { name: 'weight_grams', type: 'int', default: 500 },
    expiresAt: { name: 'expires_at', type: 'timestamptz' },
    isActive: { name: 'is_active', type: 'boolean', default: true },
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
  },
  relations: {
    store: { type: 'many-to-one', target: 'Store', joinColumn: { name: 'store_id' } },
    category: { type: 'many-to-one', target: 'Category', joinColumn: { name: 'category_id' } },
  },
});
