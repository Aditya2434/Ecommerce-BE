require('dotenv').config();
const { User, Category, Product } = require('../models');
const seed = async () => {
  try {
    console.log('Starting database seeding...');
    const admin = await User.create({
      email: 'admin@ecommerce.com',
      password: 'admin123',
      role: 'admin',
      firstName: 'Admin',
      lastName: 'User'
    });
    console.log('✓ Admin user created');
    const customer = await User.create({
      email: 'customer@ecommerce.com',
      password: 'customer123',
      role: 'customer',
      firstName: 'John',
      lastName: 'Doe'
    });
    console.log('✓ Customer user created');
    const electronics = await Category.create({
      name: 'Electronics',
      description: 'Electronic devices and accessories'
    });
    const clothing = await Category.create({
      name: 'Clothing',
      description: 'Apparel and fashion items'
    });
    const books = await Category.create({
      name: 'Books',
      description: 'Books and publications'
    });
    console.log('✓ Categories created');
    await Product.create({
      name: 'Laptop',
      description: 'High-performance laptop',
      price: 999.99,
      stock: 50,
      categoryId: electronics.id
    });
    await Product.create({
      name: 'Smartphone',
      description: 'Latest smartphone model',
      price: 699.99,
      stock: 100,
      categoryId: electronics.id
    });
    await Product.create({
      name: 'T-Shirt',
      description: 'Cotton t-shirt',
      price: 19.99,
      stock: 200,
      categoryId: clothing.id
    });
    await Product.create({
      name: 'Jeans',
      description: 'Denim jeans',
      price: 49.99,
      stock: 150,
      categoryId: clothing.id
    });
    await Product.create({
      name: 'JavaScript Guide',
      description: 'Complete guide to JavaScript',
      price: 29.99,
      stock: 75,
      categoryId: books.id
    });
    console.log('✓ Products created');
    console.log('\nSeeding completed successfully!');
    console.log('\nTest credentials:');
    console.log('Admin: admin@ecommerce.com / admin123');
    console.log('Customer: customer@ecommerce.com / customer123');
    process.exit(0);
  } catch (error) {
    console.error('✗ Seeding failed:', error);
    process.exit(1);
  }
};
seed();
