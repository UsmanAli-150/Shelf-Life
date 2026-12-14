import { screen, within, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Inventory from './Inventory';
import { createOwnerProduct, updateOwnerProduct, deleteOwnerProduct } from '../ownerService';
import { renderWithStore } from '../../../test/renderWithStore';

vi.mock('../ownerService', () => ({
  createOwnerProduct: vi.fn(),
  updateOwnerProduct: vi.fn(),
  deleteOwnerProduct: vi.fn(),
}));

const hours = (h) => new Date(Date.now() + h * 3_600_000).toISOString();
const category = { id: 1, name: 'Bakery', slug: 'bakery' };
const make = (id, name, expiresAt, extra = {}) => ({
  id, name, description: '', imageUrl: null, originalPrice: 400, currentPrice: 200, discountPercent: 50, isExpired: false,
  quantity: 5, weightGrams: 300, expiresAt, category, ...extra,
});
const fresh = make('p-fresh', 'Fresh Loaf', hours(40));
const soon = make('p-soon', 'Soon Croissant', hours(2));
const expired = make('p-old', 'Old Muffins', hours(-3), { isExpired: true, currentPrice: 0, discountPercent: 100 });
const categories = [category, { id: 2, name: 'Dairy', slug: 'dairy' }];

function setup(products = [fresh, soon, expired]) {
  const refresh = vi.fn();
  renderWithStore(<Inventory products={products} categories={categories} refresh={refresh} />);
  return { refresh };
}
const rowNames = () => screen.getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell')[1].textContent);

describe('Owner inventory (TanStack Table)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sorts by expiry, soonest first, with the expired product on top', () => {
    setup();
    expect(rowNames()).toEqual(['Old Muffins', 'Soon Croissant', 'Fresh Loaf']);
  });

  it('filters the table with the search box', async () => {
    setup();
    await userEvent.type(screen.getByLabelText('Search products'), 'croissant');
    expect(rowNames()).toEqual(['Soon Croissant']);
  });

  it('refuses a new product whose expiry is in the past, and does not call the server', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /Add Product/ }));
    const dialog = screen.getByRole('dialog', { name: 'Add product' });
    await userEvent.type(within(dialog).getByLabelText(/Product Name/), 'Test Cake');
    await userEvent.type(within(dialog).getByLabelText(/Full Price/), '300');
    await userEvent.type(within(dialog).getByLabelText(/Stock/), '3');
    fireEvent.change(within(dialog).getByLabelText(/Expires at/), { target: { value: '2020-01-01T10:00' } });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add Product' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Expiry must be in the future.');
    expect(createOwnerProduct).not.toHaveBeenCalled();
  });

  it('asks for a name, a category and a price before saving', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /Add Product/ }));
    const dialog = screen.getByRole('dialog', { name: 'Add product' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add Product' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/Please enter a name/);
  });

  it('lets the owner change the price of an EXPIRED product while leaving its expiry alone', async () => {
    updateOwnerProduct.mockResolvedValue({});
    const { refresh } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Old Muffins' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit product' });
    const price = within(dialog).getByLabelText(/Full Price/);
    await userEvent.clear(price);
    await userEvent.type(price, '250');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => expect(updateOwnerProduct).toHaveBeenCalledTimes(1));
    const [id, body] = updateOwnerProduct.mock.calls[0];
    expect(id).toBe('p-old');
    // Only the changed field is sent: no old stock (that would undo customers' reservations) and no expiry
    expect(body).toEqual({ originalPrice: 250 });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it('sends the stock the form showed (expectedQuantity) when the owner changes the stock', async () => {
    updateOwnerProduct.mockResolvedValue({});
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Old Muffins' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit product' });
    const stock = within(dialog).getByLabelText(/Stock/);
    await userEvent.clear(stock);
    await userEvent.type(stock, '9');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => expect(updateOwnerProduct).toHaveBeenCalledTimes(1));
    expect(updateOwnerProduct.mock.calls[0][1]).toEqual({ quantity: 9, expectedQuantity: expired.quantity });
  });

  it('shows the server message and reloads the stock when customers changed it meanwhile (409)', async () => {
    updateOwnerProduct.mockRejectedValue(Object.assign(new Error('The stock changed while you were editing'), { status: 409 }));
    const { refresh } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Old Muffins' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit product' });
    const stock = within(dialog).getByLabelText(/Stock/);
    await userEvent.clear(stock);
    await userEvent.type(stock, '9');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save Changes' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/stock changed/);
    expect(refresh).toHaveBeenCalled();
  });

  it('refuses to move a product to a new expiry in the past', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Fresh Loaf' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit product' });
    fireEvent.change(within(dialog).getByLabelText(/Expires at/), { target: { value: '2020-01-01T10:00' } });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save Changes' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Expiry must be in the future.');
    expect(updateOwnerProduct).not.toHaveBeenCalled();
  });

  it('asks before deleting, then deletes the right product', async () => {
    deleteOwnerProduct.mockResolvedValue({});
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Delete Soon Croissant' }));
    const confirm = screen.getByRole('alertdialog', { name: 'Delete product' });
    expect(confirm).toHaveTextContent('Delete Soon Croissant?');
    await userEvent.click(within(confirm).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(deleteOwnerProduct).toHaveBeenCalledWith('p-soon'));
  });
});
