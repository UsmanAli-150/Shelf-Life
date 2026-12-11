const IUnitOfWork = require('../../../application/ports/IUnitOfWork');
const TypeOrmUserRepository = require('./TypeOrmUserRepository');
const TypeOrmStoreRepository = require('./TypeOrmStoreRepository');
const TypeOrmCategoryRepository = require('./TypeOrmCategoryRepository');
const TypeOrmProductRepository = require('./TypeOrmProductRepository');
const TypeOrmReservationRepository = require('./TypeOrmReservationRepository');
const TypeOrmOrderRepository = require('./TypeOrmOrderRepository');
const TypeOrmMysteryBoxRepository = require('./TypeOrmMysteryBoxRepository');

/** Builds every repository on top of one EntityManager (one connection / transaction). */
function makeRepositories(manager) {
  return {
    users: new TypeOrmUserRepository(manager),
    stores: new TypeOrmStoreRepository(manager),
    categories: new TypeOrmCategoryRepository(manager),
    products: new TypeOrmProductRepository(manager),
    reservations: new TypeOrmReservationRepository(manager),
    orders: new TypeOrmOrderRepository(manager),
    boxes: new TypeOrmMysteryBoxRepository(manager),
  };
}

/** Runs work inside a real PostgreSQL transaction (Sania). */
class TypeOrmUnitOfWork extends IUnitOfWork {
  constructor(dataSource) {
    super();
    this.dataSource = dataSource;
  }

  async run(work) {
    return this.dataSource.transaction((manager) => work(makeRepositories(manager)));
  }
}

module.exports = { TypeOrmUnitOfWork, makeRepositories };
