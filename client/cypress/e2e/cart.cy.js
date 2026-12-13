// Ibtisaam: end-to-end cart test.
// Needs the API (server: npm run seed && npm run dev) and the client (npm run dev) running.
describe('Cart flow', () => {
  beforeEach(() => {
    // Fresh demo data, then log in as the demo customer
    // Credentials are never written in the code. Pass them when you run Cypress:
    //   CYPRESS_CUSTOMER_EMAIL=... CYPRESS_CUSTOMER_PASSWORD=... npx cypress run
    cy.visit('/login');
    cy.get('#email').type(Cypress.env('CUSTOMER_EMAIL'));
    cy.get('#password').type(Cypress.env('CUSTOMER_PASSWORD'), { log: false });
    cy.contains('button', 'Login as Customer').click();
    cy.location('pathname').should('eq', '/products');
  });

  it('reserves a deal, keeps it after a reload, and checks out', () => {
    // Open the first deal and reserve it
    cy.get('article a[href^="/product/"]').first().click();
    cy.location('pathname').should('match', /^\/product\//);
    cy.get('h1').invoke('text').as('productName');
    cy.contains('button', 'Reserve This Deal').click();
    cy.contains('Reserved Successfully').should('be.visible');
    cy.get('[data-testid="cart-count"]').should('not.have.text', '0');

    // The cart is kept on the server, so it survives a reload
    cy.visit('/cart');
    cy.reload();
    cy.get('@productName').then((name) => cy.contains(name).should('be.visible'));
    cy.get('[data-testid="cart-total"]').should('contain', 'Rs.');

    // Pay with the mock JazzCash wallet
    cy.contains('Proceed to Checkout').click();
    cy.contains('button', 'JazzCash').click();
    cy.contains('Demo payment').should('be.visible'); // no card or phone fields are asked for
    cy.get('input[placeholder="4242 4242 4242 4242"]').should('not.exist');
    cy.contains('button', /^Pay Rs\./).click();

    cy.contains('Order confirmed!').should('be.visible');
    cy.get('[data-testid="pickup-code"]').invoke('text').should('match', /^\d{4}$/);

    cy.contains('button', 'My Orders').click();
    cy.contains('h1', 'My Orders').should('be.visible');
    cy.contains('confirmed').should('be.visible');
    cy.get('[data-testid="cart-count"]').should('have.text', '0');
  });

  it('removes an item from the cart', () => {
    cy.get('article').first().within(() => cy.contains('button', 'Reserve').click());
    cy.get('[data-testid="cart-count"]').should('not.have.text', '0');
    cy.visit('/cart');
    cy.contains('button', 'Remove').click();
    cy.contains('Your cart is empty').should('be.visible');
  });
});
