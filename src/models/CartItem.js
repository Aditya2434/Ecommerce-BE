const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const CartItem = sequelize.define('CartItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  cartId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Carts',
      key: 'id'
    }
  },
  productId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Products',
      key: 'id'
    }
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    validate: {
      min: 1
    }
  },
  priceAtAdd: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: 'Price of the product at the time it was added to cart (persistent pricing)'
  }
}, {
  timestamps: true
});
module.exports = CartItem;
