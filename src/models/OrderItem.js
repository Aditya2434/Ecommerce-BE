const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const OrderItem = sequelize.define('OrderItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  orderId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Orders',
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
    validate: {
      min: 1
    }
  },
  priceAtOrder: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: 'Price of the product at the time of order (persistent pricing)'
  }
}, {
  timestamps: true
});
module.exports = OrderItem;
