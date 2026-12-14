const UserService = require('./UserService');
const { ReserveItemService } = require('./ReserveItemService');
const { CheckoutService } = require('./CheckoutService');
const ReservationCleanupService = require('./ReservationCleanupService');
const MysteryBoxService = require('./MysteryBoxService');
const { InventoryService } = require('./InventoryService');
const AnalyticsService = require('./AnalyticsService');

/**
 * Wires every service to the repositories it needs.
 * server.js passes the PostgreSQL repositories; the tests pass the in-memory ones.
 * The payment gateway is passed in too, so this layer never depends on infrastructure.
 */
function buildServices({ repos, unitOfWork, paymentGateway, now = () => new Date(), saltRounds = 10 }) {
  if (!paymentGateway) throw new Error('buildServices needs a paymentGateway');
  return {
    users: new UserService(repos, { saltRounds, unitOfWork }),
    reservations: new ReserveItemService({ unitOfWork, repos, now }),
    checkout: new CheckoutService({ unitOfWork, paymentGateway, now }),
    cleanup: new ReservationCleanupService({ unitOfWork, now }),
    boxes: new MysteryBoxService({ unitOfWork, repos, paymentGateway, now }),
    inventory: new InventoryService({ repos, unitOfWork, now }),
    analytics: new AnalyticsService({ repos, now }),
  };
}

module.exports = { buildServices };
