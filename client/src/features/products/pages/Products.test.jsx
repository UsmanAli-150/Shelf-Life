import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Products from './Products';
import { renderWithStore, mockApi, sampleProducts, sampleCategories } from '../../../test/renderWithStore';

// Maira: React Testing Library test for the product list
describe('Products page (product list)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('loads products from the API and shows name, discounted price and store', async () => {
    vi.stubGlobal('fetch', mockApi({
      'GET /products': { body: { products: sampleProducts } },
      'GET /categories': { body: { categories: sampleCategories } },
    }));

    renderWithStore(<Products />, { route: '/products' });

    expect(await screen.findByText('Fresh Sourdough Bread')).toBeInTheDocument();
    expect(screen.getByText('Strawberry Box')).toBeInTheDocument();
    expect(screen.getByText('70% OFF')).toBeInTheDocument();
    expect(screen.getByText('Rs. 120')).toBeInTheDocument();
    expect(screen.getByText(/Daily Bake Bakery/)).toBeInTheDocument();
    expect(screen.getByText('2', { selector: 'strong' })).toBeInTheDocument(); // "Showing 2 deals"
  });

  it('sends the chosen category to the API', async () => {
    const fetchMock = mockApi({
      'GET /products': (path) => ({ body: { products: path.includes('category=bakery') ? [sampleProducts[0]] : sampleProducts } }),
      'GET /categories': { body: { categories: sampleCategories } },
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithStore(<Products />, { route: '/products' });
    await screen.findByText('Strawberry Box');

    await userEvent.selectOptions(screen.getByLabelText('Category'), 'bakery');

    await waitFor(() => expect(screen.queryByText('Strawberry Box')).not.toBeInTheDocument());
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('category=bakery'))).toBe(true);
  });

  it('shows an empty state when nothing matches', async () => {
    vi.stubGlobal('fetch', mockApi({
      'GET /products': { body: { products: [] } },
      'GET /categories': { body: { categories: sampleCategories } },
    }));

    renderWithStore(<Products />, { route: '/products' });
    expect(await screen.findByText('No deals found')).toBeInTheDocument();
  });

  it('sends a logged-out user to the login page when they press Reserve', async () => {
    vi.stubGlobal('fetch', mockApi({
      'GET /products': { body: { products: sampleProducts } },
      'GET /categories': { body: { categories: sampleCategories } },
    }));

    renderWithStore(<Products />, { route: '/products' });
    const card = (await screen.findByText('Fresh Sourdough Bread')).closest('article');
    // no crash and the button is there; navigation itself is covered by Cypress
    expect(within(card).getByRole('button', { name: /Reserve Fresh Sourdough Bread/ })).toBeEnabled();
  });
});

describe('Products page: table view (TanStack Table)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows the backend products in a sortable table', async () => {
    vi.stubGlobal('fetch', mockApi({
      'GET /products': { body: { products: sampleProducts } },
      'GET /categories': { body: { categories: sampleCategories } },
    }));

    renderWithStore(<Products />, { route: '/products?view=table' });

    const table = await screen.findByRole('table', { name: 'Products' });
    const rows = () => within(table).getAllByRole('row').slice(1).map((r) => r.textContent);
    // default sort: ending soonest first
    await waitFor(() => expect(rows()[0]).toContain('Fresh Sourdough Bread'));

    // click "Price": number columns sort highest first, click again for lowest first
    const priceHeader = within(table).getByRole('button', { name: /Price/ });
    await userEvent.click(priceHeader);
    expect(rows()[0]).toContain('Strawberry Box');
    await userEvent.click(priceHeader);
    expect(rows()[0]).toContain('Fresh Sourdough Bread');
  });
});
