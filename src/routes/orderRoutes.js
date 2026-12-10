const express = require('express');
const orderController = require('../controllers/orderController');
const { authenticate } = require('../middlewares/authMiddleware');
const {
  validateCreateOrder,
  validateOrderIdParam,
} = require('../validators/orderValidator');

const router = express.Router();

router.post('/', authenticate, validateCreateOrder, orderController.createOrder);
router.get('/', authenticate, orderController.getMyOrders);
router.get('/:id', authenticate, validateOrderIdParam, orderController.getOrderById);

module.exports = router;
