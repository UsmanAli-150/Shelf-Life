const IOrderRepository = require('../../../application/ports/IOrderRepository');

const withCode = (order) => order && { ...order, code: `SL-${1000 + order.id}` };

/** PostgreSQL implementation of IOrderRepository (Sania). */
class TypeOrmOrderRepository extends IOrderRepository {
  constructor(manager) {
    super();
    this.manager = manager;
  }

  query() {
    return this.manager.createQueryBuilder('Order', 'o').leftJoinAndSelect('o.items', 'i');
  }

  async create(order, items) {
    const saved = await this.manager.save('Order', this.manager.create('Order', order));
    await this.manager.save(
      'OrderItem',
      items.map((item) => this.manager.create('OrderItem', { ...item, orderId: saved.id })),
    );
    return withCode(await this.query().where('o.id = :id', { id: saved.id }).orderBy('i.id', 'ASC').getOne());
  }

  async listByUser(userId) {
    const orders = await this.query()
      .where('o.user_id = :userId', { userId })
      .orderBy('o.created_at', 'DESC')
      .addOrderBy('i.id', 'ASC')
      .getMany();
    return orders.map(withCode);
  }

  async findByIdForUser(id, userId) {
    if (!Number.isInteger(Number(id))) return null;
    const order = await this.query()
      .where('o.id = :id', { id: Number(id) })
      .andWhere('o.user_id = :userId', { userId })
      .orderBy('i.id', 'ASC')
      .getOne();
    return withCode(order);
  }

  async listItemsByStore(storeId, limit = 20) {
    const rows = await this.manager.query(
      `SELECT i.id, i.name, i.quantity, i.unit_price AS "unitPrice", i.mystery_box_id AS "mysteryBoxId",
              o.id AS "orderId", o.status, o.payment_method AS "paymentMethod", o.created_at AS "createdAt",
              u.name AS "customerName"
         FROM order_items i
         JOIN orders o ON o.id = i.order_id
         JOIN users u  ON u.id = o.user_id
        WHERE i.store_id = $1
        ORDER BY o.created_at DESC, i.id DESC
        LIMIT $2`,
      [storeId, limit],
    );
    return rows.map((row) => ({ ...row, orderCode: `SL-${1000 + row.orderId}` }));
  }

  async getStoreStats(storeId) {
    const [row] = await this.manager.query(
      `SELECT COUNT(DISTINCT i.order_id)::int                   AS "ordersCount",
              COALESCE(SUM(i.quantity), 0)::int                  AS "itemsSold",
              COALESCE(SUM(i.quantity * i.unit_price), 0)::int   AS "moneyRecovered",
              COALESCE(SUM(i.quantity * i.weight_grams), 0)::int AS "foodSavedGrams"
         FROM order_items i
         JOIN orders o ON o.id = i.order_id
        WHERE i.store_id = $1 AND o.status <> 'cancelled'`,
      [storeId],
    );
    return row;
  }

  async getStoreDailyRevenue(storeId, days = 7, now = new Date()) {
    const rows = await this.manager.query(
      `SELECT to_char(day, 'YYYY-MM-DD') AS date,
              COALESCE(SUM(i.quantity * i.unit_price), 0)::int   AS revenue,
              COALESCE(SUM(i.quantity * i.weight_grams), 0)::int AS "foodSavedGrams"
         FROM generate_series(date_trunc('day', $2::timestamptz) - ($3::int - 1) * interval '1 day',
                              date_trunc('day', $2::timestamptz), interval '1 day') AS day
         LEFT JOIN orders o ON date_trunc('day', o.created_at) = day AND o.status <> 'cancelled'
         LEFT JOIN order_items i ON i.order_id = o.id AND i.store_id = $1
        GROUP BY day
        ORDER BY day`,
      [storeId, now, days],
    );
    return rows;
  }
}

module.exports = TypeOrmOrderRepository;
