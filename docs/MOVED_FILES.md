# Where did my client files go?

On 14 December the client folder was reorganised **by feature**. No file was rewritten, only moved, and every import was updated automatically (lint, 22 tests and the production build all pass).
Find your old path in the left column.

| Old location (`client/src/`) | New location (`client/src/`) |
|---|---|
| `App.jsx` | `app/App.jsx` |
| `components/cart/ReserveButton.jsx` | `features/cart/components/ReserveButton.jsx` |
| `components/layout/Footer.jsx` | `app/layout/Footer.jsx` |
| `components/layout/Navbar.jsx` | `app/layout/Navbar.jsx` |
| `components/products/CountdownTimer.jsx` | `shared/ui/CountdownTimer.jsx` |
| `components/products/ProductCard.jsx` | `features/products/components/ProductCard.jsx` |
| `components/products/ProductTable.jsx` | `features/products/components/ProductTable.jsx` |
| `components/ui/AuthShell.jsx` | `features/auth/components/AuthShell.jsx` |
| `components/ui/EmptyState.jsx` | `shared/ui/EmptyState.jsx` |
| `components/ui/ErrorBoundary.jsx` | `shared/ui/ErrorBoundary.jsx` |
| `components/ui/PageTransition.jsx` | `shared/ui/PageTransition.jsx` |
| `components/ui/Skeleton.jsx` | `shared/ui/Skeleton.jsx` |
| `components/ui/SmartImage.jsx` | `shared/ui/SmartImage.jsx` |
| `components/ui/Toaster.jsx` | `shared/ui/Toaster.jsx` |
| `lib/format.js` | `shared/lib/format.js` |
| `lib/format.test.js` | `shared/lib/format.test.js` |
| `owner/components/PageHeading.jsx` | `features/owner/components/PageHeading.jsx` |
| `owner/components/Sidebar.jsx` | `features/owner/components/Sidebar.jsx` |
| `owner/components/StatCard.jsx` | `features/owner/components/StatCard.jsx` |
| `owner/components/Topbar.jsx` | `features/owner/components/Topbar.jsx` |
| `owner/data/ownerData.js` | `features/owner/data/ownerData.js` |
| `owner/layouts/OwnerLayout.jsx` | `features/owner/layouts/OwnerLayout.jsx` |
| `owner/pages/Analytics.jsx` | `features/owner/pages/Analytics.jsx` |
| `owner/pages/Inventory.jsx` | `features/owner/pages/Inventory.jsx` |
| `owner/pages/MysteryBoxes.jsx` | `features/owner/pages/BoxBuilder.jsx` (renamed in Round 3: the customer page has the same name) |
| `owner/pages/Overview.jsx` | `features/owner/pages/Overview.jsx` |
| `owner/styles/owner.css` | `features/owner/styles/owner.css` |
| `pages/About.jsx` | `features/home/pages/About.jsx` |
| `pages/Cart.jsx` | `features/cart/pages/Cart.jsx` |
| `pages/Checkout.jsx` | `features/cart/pages/Checkout.jsx` |
| `pages/Checkout.test.jsx` | `features/cart/pages/Checkout.test.jsx` |
| `pages/Home.jsx` | `features/home/pages/Home.jsx` |
| `pages/Login.jsx` | `features/auth/pages/Login.jsx` |
| `pages/MysteryBoxes.jsx` | `features/mystery-boxes/pages/MysteryBoxes.jsx` |
| `pages/NotFound.jsx` | `features/home/pages/NotFound.jsx` |
| `pages/Orders.jsx` | `features/orders/pages/Orders.jsx` |
| `pages/ProductDetails.jsx` | `features/products/pages/ProductDetails.jsx` |
| `pages/Products.jsx` | `features/products/pages/Products.jsx` |
| `pages/Products.test.jsx` | `features/products/pages/Products.test.jsx` |
| `pages/Register.jsx` | `features/auth/pages/Register.jsx` |
| `routes/ProtectedRoute.jsx` | `app/ProtectedRoute.jsx` |
| `services/api.js` | `shared/lib/api.js` |
| `services/authService.js` | `features/auth/authService.js` |
| `services/boxService.js` | `features/mystery-boxes/boxService.js` |
| `services/cartService.js` | `features/cart/cartService.js` |
| `services/orderService.js` | `features/orders/orderService.js` |
| `services/ownerService.js` | `features/owner/ownerService.js` |
| `services/productService.js` | `features/products/productService.js` |

## New files (split out of big files)

| New file | Taken from |
|---|---|
| `features/owner/components/ProductFormModal.jsx` | the add / edit dialog inside `Inventory.jsx` |
| `features/owner/components/DeleteProductModal.jsx` | the delete dialog inside `Inventory.jsx` |
| `features/owner/components/inventoryColumns.jsx` | the table columns inside `Inventory.jsx` |
| `features/owner/utils/resizeImage.js` | the image-resizing function inside `Inventory.jsx` |
| `features/mystery-boxes/components/Reveal.jsx` | the reveal animation inside `MysteryBoxes.jsx` |
| `features/owner/pages/Inventory.test.jsx` | new: 7 tests for the owner inventory page (9 since Round 3) |
| `features/owner/utils/changedFields.js` | new in Round 3: the edit form sends only the fields the owner changed |

## Removed

- `src/assets/hero.png`: it was not used anywhere.
- `public/icons.svg` (Round 3): left over from the Vite starter template (Bluesky/Discord icons), not used anywhere.
