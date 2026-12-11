const { EntitySchema } = require('typeorm');

module.exports = new EntitySchema({
  name: 'Store',
  tableName: 'stores',
  columns: {
    id: { type: 'uuid', primary: true, generated: 'uuid' },
    ownerId: { name: 'owner_id', type: 'uuid', unique: true },
    name: { type: 'varchar', length: 100 },
    area: { type: 'varchar', length: 80 },
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
  },
  relations: {
    owner: { type: 'many-to-one', target: 'User', joinColumn: { name: 'owner_id' }, onDelete: 'CASCADE' },
  },
});
