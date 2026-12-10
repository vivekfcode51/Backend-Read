const orderModel = require('../models/orderModel');
const AppError = require('../utils/AppError');

/**
 * Creates a new order for the authenticated user.
 * POST /api/orders
 */
async function createOrder(req, res) {
  const userId = req.user.id;
  const { shipping_address, items } = req.validatedBody;

  let totalAmount = 0;
  const itemsWithSubtotal = items.map((item) => {
    const subtotal = Number((item.quantity * item.unit_price).toFixed(2));
    totalAmount += subtotal;
    return {
      ...item,
      subtotal,
    };
  });

  totalAmount = Number(totalAmount.toFixed(2));

  const orderId = await orderModel.createOrderWithItems({
    userId,
    shippingAddress: shipping_address,
    totalAmount,
    items: itemsWithSubtotal,
  });

  const order = await orderModel.findOrderById(orderId);

  return res.status(201).json({
    success: true,
    message: 'Order created successfully',
    data: {
      order,
    },
  });
}

/**
 * Returns all orders belonging to the authenticated user.
 * GET /api/orders
 */
async function getMyOrders(req, res) {
  const userId = req.user.id;
  const orders = await orderModel.findOrdersByUserId(userId);

  return res.status(200).json({
    success: true,
    message: 'Orders fetched successfully',
    data: {
      count: orders.length,
      orders,
    },
  });
}

/**
 * Returns a single order by ID if it belongs to the authenticated user.
 * GET /api/orders/:id
 */
async function getOrderById(req, res) {
  const userId = req.user.id;
  const order = await orderModel.findOrderById(req.orderId);

  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (order.user_id !== userId) {
    throw new AppError('You do not have permission to view this order', 403);
  }

  return res.status(200).json({
    success: true,
    message: 'Order fetched successfully',
    data: {
      order,
    },
  });
}

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
};
