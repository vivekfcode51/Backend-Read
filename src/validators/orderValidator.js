const AppError = require('../utils/AppError');

/**
 * Validates and normalizes the Create Order request body.
 */
function validateCreateOrder(req, res, next) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const errors = {};

  // 1. Shipping address
  const shipping_address =
    typeof body.shipping_address === 'string' ? body.shipping_address.trim() : '';

  if (!shipping_address) {
    errors.shipping_address = 'Shipping address is required';
  } else if (shipping_address.length < 5 || shipping_address.length > 255) {
    errors.shipping_address =
      'Shipping address must be between 5 and 255 characters';
  }

  // 2. Order items
  const normalizedItems = [];
  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.items = 'Order must contain at least one item';
  } else {
    body.items.forEach((rawItem, index) => {
      const item = rawItem && typeof rawItem === 'object' ? rawItem : {};
      const itemErrors = {};

      const product_name =
        typeof item.product_name === 'string' ? item.product_name.trim() : '';
      if (!product_name) {
        itemErrors.product_name = 'Product name is required';
      } else if (product_name.length > 150) {
        itemErrors.product_name = 'Product name must be at most 150 characters';
      }

      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) {
        itemErrors.quantity = 'Quantity must be a positive integer';
      }

      const unit_price = Number(item.unit_price);
      if (!Number.isFinite(unit_price) || unit_price <= 0) {
        itemErrors.unit_price = 'Unit price must be a positive number';
      }

      if (Object.keys(itemErrors).length > 0) {
        errors[`items[${index}]`] = itemErrors;
      } else {
        normalizedItems.push({
          product_name,
          quantity,
          unit_price: Number(unit_price.toFixed(2)),
        });
      }
    });
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.validatedBody = {
    shipping_address,
    items: normalizedItems,
  };

  return next();
}

/**
 * Validates the `:id` route parameter (accepts `ORD001` or numeric `1`).
 */
function validateOrderIdParam(req, res, next) {
  const rawId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
  const match = rawId.match(/^(?:ORD)?(\d+)$/i);
  const orderId = match ? Number(match[1]) : NaN;

  if (!Number.isInteger(orderId) || orderId < 1) {
    return next(
      new AppError('Invalid order ID', 400, {
        id: 'Order ID must be a positive integer or format like ORD001',
      })
    );
  }

  req.orderId = orderId;
  return next();
}

module.exports = {
  validateCreateOrder,
  validateOrderIdParam,
};
