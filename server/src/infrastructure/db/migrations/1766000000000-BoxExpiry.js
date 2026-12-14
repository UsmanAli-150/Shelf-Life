/**
 * Gives every Mystery Box its own expiry time: the earliest expiry of the food inside it.
 * A box whose food has expired is no longer listed or sold.
 * Run with: npm run migrate   (Render runs it automatically on every deploy)
 */
module.exports = class BoxExpiry1766000000000 {
  name = 'BoxExpiry1766000000000';

  async up(queryRunner) {
    await queryRunner.query('ALTER TABLE mystery_boxes ADD COLUMN expires_at timestamptz');

    // Boxes that already exist: use the earliest expiry of the products inside them
    await queryRunner.query(`
      UPDATE mystery_boxes b
      SET expires_at = sub.earliest
      FROM (
        SELECT b2.id, MIN(p.expires_at) AS earliest
        FROM mystery_boxes b2
        CROSS JOIN LATERAL jsonb_array_elements(b2.items) AS item
        JOIN products p ON p.id = (item->>'productId')::uuid
        GROUP BY b2.id
      ) sub
      WHERE b.id = sub.id`);
    // If a product could not be found, treat the box as expired (safer than selling unknown food)
    await queryRunner.query('UPDATE mystery_boxes SET expires_at = created_at WHERE expires_at IS NULL');

    await queryRunner.query('ALTER TABLE mystery_boxes ALTER COLUMN expires_at SET NOT NULL');
    await queryRunner.query('CREATE INDEX mystery_boxes_available_idx ON mystery_boxes (status, expires_at)');
  }

  async down(queryRunner) {
    await queryRunner.query('DROP INDEX IF EXISTS mystery_boxes_available_idx');
    await queryRunner.query('ALTER TABLE mystery_boxes DROP COLUMN IF EXISTS expires_at');
  }
};
