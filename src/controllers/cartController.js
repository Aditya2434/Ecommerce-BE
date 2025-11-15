const { Cart, CartItem, Product } = require('../models');
const addToCart = async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    const userId = req.user.id;
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (product.stock < quantity) {
      return res.status(400).json({ error: 'Insufficient stock' });
    }
    let cart = await Cart.findOne({ where: { userId } });
    if (!cart) {
      cart = await Cart.create({ userId });
    }
    let cartItem = await CartItem.findOne({
      where: { cartId: cart.id, productId }
    });
    if (cartItem) {
      const newQuantity = cartItem.quantity + quantity;
      if (product.stock < newQuantity) {
        return res.status(400).json({ error: 'Insufficient stock' });
      }
      cartItem.quantity = newQuantity;
      await cartItem.save();
    } else {
      cartItem = await CartItem.create({
        cartId: cart.id,
        productId,
        quantity,
        priceAtAdd: product.price
      });
    }
    const cartWithItems = await Cart.findByPk(cart.id, {
      include: [{
        model: CartItem,
        include: [{ model: Product }]
      }]
    });
    res.status(200).json({
      message: 'Product added to cart',
      cart: cartWithItems
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
const getCart = async (req, res) => {
  try {
    const userId = req.user.id;
    let cart = await Cart.findOne({
      where: { userId },
      include: [{
        model: CartItem,
        include: [{ model: Product }]
      }]
    });
    if (!cart) {
      cart = await Cart.create({ userId });
      cart.CartItems = [];
    }
    const total = cart.CartItems.reduce((sum, item) => {
      return sum + (parseFloat(item.priceAtAdd) * item.quantity);
    }, 0);
    res.status(200).json({
      cart,
      total: total.toFixed(2)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
const updateCartItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;
    const userId = req.user.id;
    if (!quantity || quantity < 1) {
      return res.status(400).json({ error: 'Quantity must be at least 1' });
    }
    const cartItem = await CartItem.findByPk(itemId, {
      include: [{ model: Cart, where: { userId } }, { model: Product }]
    });
    if (!cartItem) {
      return res.status(404).json({ error: 'Cart item not found' });
    }
    if (cartItem.Product.stock < quantity) {
      return res.status(400).json({ error: 'Insufficient stock' });
    }
    cartItem.quantity = quantity;
    await cartItem.save();
    const cart = await Cart.findOne({
      where: { userId },
      include: [{
        model: CartItem,
        include: [{ model: Product }]
      }]
    });
    res.status(200).json({
      message: 'Cart item updated',
      cart
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
const removeFromCart = async (req, res) => {
  try {
    const { itemId } = req.params;
    const userId = req.user.id;
    const cartItem = await CartItem.findByPk(itemId, {
      include: [{ model: Cart, where: { userId } }]
    });
    if (!cartItem) {
      return res.status(404).json({ error: 'Cart item not found' });
    }
    await cartItem.destroy();
    const cart = await Cart.findOne({
      where: { userId },
      include: [{
        model: CartItem,
        include: [{ model: Product }]
      }]
    });
    res.status(200).json({
      message: 'Item removed from cart',
      cart
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
const clearCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const cart = await Cart.findOne({ where: { userId } });
    if (cart) {
      await CartItem.destroy({ where: { cartId: cart.id } });
    }
    res.status(200).json({
      message: 'Cart cleared successfully'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
module.exports = {
  addToCart,
  getCart,
  updateCartItem,
  removeFromCart,
  clearCart
};
