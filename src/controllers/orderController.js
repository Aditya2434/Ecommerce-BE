const { Order, OrderItem, Cart, CartItem, Product } = require('../models');
const sequelize = require('../config/database');
const createOrder = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const userId = req.user.id;
    const { shippingAddress } = req.body;
    const cart = await Cart.findOne({
      where: { userId },
      include: [{
        model: CartItem,
        include: [{ model: Product }]
      }]
    });
    if (!cart || cart.CartItems.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Cart is empty' });
    }
    for (const item of cart.CartItems) {
      if (item.Product.stock < item.quantity) {
        await transaction.rollback();
        return res.status(400).json({
          error: `Insufficient stock for product: ${item.Product.name}`
        });
      }
    }
    const totalAmount = cart.CartItems.reduce((sum, item) => {
      return sum + (parseFloat(item.priceAtAdd) * item.quantity);
    }, 0);
    const order = await Order.create({
      userId,
      totalAmount: totalAmount.toFixed(2),
      status: 'pending',
      shippingAddress
    }, { transaction });
    for (const item of cart.CartItems) {
      await OrderItem.create({
        orderId: order.id,
        productId: item.productId,
        quantity: item.quantity,
        priceAtOrder: item.priceAtAdd
      }, { transaction });
      await item.Product.decrement('stock', {
        by: item.quantity,
        transaction
      });
    }
    await CartItem.destroy({
      where: { cartId: cart.id },
      transaction
    });
    await transaction.commit();
    const orderWithItems = await Order.findByPk(order.id, {
      include: [{
        model: OrderItem,
        include: [{ model: Product }]
      }]
    });
    res.status(201).json({
      message: 'Order placed successfully',
      order: orderWithItems
    });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ error: error.message });
  }
};
const getOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const orders = await Order.findAll({
      where: { userId },
      include: [{
        model: OrderItem,
        include: [{ model: Product }]
      }],
      order: [['createdAt', 'DESC']]
    });
    res.status(200).json({
      count: orders.length,
      orders
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const order = await Order.findOne({
      where: { id, userId },
      include: [{
        model: OrderItem,
        include: [{ model: Product }]
      }]
    });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.status(200).json({ order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      include: [{
        model: OrderItem,
        include: [{ model: Product }]
      }],
      order: [['createdAt', 'DESC']]
    });
    res.status(200).json({
      count: orders.length,
      orders
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const order = await Order.findByPk(id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    order.status = status;
    await order.save();
    res.status(200).json({
      message: 'Order status updated',
      order
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus
};
