/**
 * When editing, send ONLY the fields the owner changed. Customers keep reserving while the form is
 * open, so sending the old stock back would undo their reservations. When the stock itself is
 * changed, `expectedQuantity` tells the server what the form showed; the server refuses (409) if
 * the real stock moved meanwhile.
 */
export function changedFields(body, original) {
  const before = {
    name: original.name,
    categoryId: original.category?.id,
    quantity: original.quantity,
    originalPrice: original.originalPrice,
    weightGrams: original.weightGrams,
    description: original.description || '',
    imageUrl: original.imageUrl || null,
  };
  const changes = {};
  for (const [key, value] of Object.entries(body)) {
    if (key === 'expiresAt') {
      if (Math.abs(Date.parse(value) - Date.parse(original.expiresAt)) >= 60 * 1000) changes.expiresAt = value;
    } else if (value !== before[key]) {
      changes[key] = value;
    }
  }
  if (changes.quantity !== undefined) changes.expectedQuantity = original.quantity;
  return changes;
}
