const { pool } = require('../config/db');

/**
 * Formats a numeric order ID into a display ID like `ORD001`.
 */
function formatOrderId(id) {
  return `ORD${String(id).padStart(3, '0')}`;
}

/**
 * Inserts an order and its line items inside a single database transaction.
 * Returns the newly created order ID.
 */
async function createOrderWithItems({ userId, shippingAddress, totalAmount, items }) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const orderSql = `
      INSERT INTO orders (user_id, shipping_address, total_amount)
      VALUES (?, ?, ?)
    `;
    const [orderResult] = await connection.query(orderSql, [
      userId,
      shippingAddress,
      totalAmount,
    ]);

    const orderId = orderResult.insertId;

    const itemSql = `
      INSERT INTO order_items (order_id, product_name, quantity, unit_price, subtotal)
      VALUES ?
    `;
    const itemValues = items.map((item) => [
      orderId,
      item.product_name,
      item.quantity,
      item.unit_price,
      item.subtotal,
    ]);

    await connection.query(itemSql, [itemValues]);

    await connection.commit();
    return orderId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Fetches an order by ID along with its line items.
 */
async function findOrderById(orderId) {
  const orderSql = `
    SELECT id, user_id, shipping_address, total_amount, status, created_at, updated_at
    FROM orders
    WHERE id = ?
    LIMIT 1
  `;
  const [orderRows] = await pool.query(orderSql, [orderId]);
  const order = orderRows[0];

  if (!order) {
    return null;
  }

  const itemsSql = `
    SELECT id, product_name, quantity, unit_price, subtotal
    FROM order_items
    WHERE order_id = ?
    ORDER BY id ASC
  `;
  const [items] = await pool.query(itemsSql, [orderId]);

  return {
    ...order,
    id: formatOrderId(order.id),
    items,
  };
}

/**
 * Fetches all orders for a given user along with their line items.
 */
async function findOrdersByUserId(userId) {
  const ordersSql = `
    SELECT id, user_id, shipping_address, total_amount, status, created_at, updated_at
    FROM orders
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
  `;
  const [orders] = await pool.query(ordersSql, [userId]);

  if (orders.length === 0) {
    return [];
  }

  const orderIds = orders.map((order) => order.id);
  const itemsSql = `
    SELECT id, order_id, product_name, quantity, unit_price, subtotal
    FROM order_items
    WHERE order_id IN (?)
    ORDER BY id ASC
  `;
  const [allItems] = await pool.query(itemsSql, [orderIds]);

  const itemsByOrderId = new Map();
  for (const item of allItems) {
    if (!itemsByOrderId.has(item.order_id)) {
      itemsByOrderId.set(item.order_id, []);
    }
    const { order_id: _, ...cleanItem } = item;
    itemsByOrderId.get(item.order_id).push(cleanItem);
  }

  return orders.map((order) => ({
    ...order,
    id: formatOrderId(order.id),
    items: itemsByOrderId.get(order.id) || [],
  }));
}

module.exports = {
  createOrderWithItems,
  findOrderById,
  findOrdersByUserId,
};



