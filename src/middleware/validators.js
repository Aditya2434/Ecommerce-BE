const { body, query, param, validationResult } = require('express-validator');
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};
const registerValidator = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['admin', 'customer']).withMessage('Role must be admin or customer'),
  handleValidationErrors
];
const loginValidator = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors
];
const categoryValidator = [
  body('name').notEmpty().withMessage('Category name is required'),
  body('description').optional().isString(),
  handleValidationErrors
];
const productValidator = [
  body('name').notEmpty().withMessage('Product name is required'),
  body('description').optional().isString(),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('categoryId').isInt().withMessage('Valid category ID is required'),
  handleValidationErrors
];
const productUpdateValidator = [
  body('name').optional().notEmpty().withMessage('Product name cannot be empty'),
  body('description').optional().isString(),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('categoryId').optional().isInt().withMessage('Valid category ID is required'),
  handleValidationErrors
];
const addToCartValidator = [
  body('productId').isInt().withMessage('Valid product ID is required'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  handleValidationErrors
];
const createOrderValidator = [
  body('shippingAddress').optional().isString(),
  handleValidationErrors
];
const productFilterValidator = [
  query('minPrice').optional().isFloat({ min: 0 }).withMessage('Min price must be positive'),
  query('maxPrice').optional().isFloat({ min: 0 }).withMessage('Max price must be positive'),
  query('categoryId').optional().isInt().withMessage('Category ID must be an integer'),
  query('search').optional().isString(),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be at least 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  handleValidationErrors
];
const idParamValidator = [
  param('id').isInt().withMessage('ID must be a valid integer'),
  handleValidationErrors
];
module.exports = {
  registerValidator,
  loginValidator,
  categoryValidator,
  productValidator,
  productUpdateValidator,
  addToCartValidator,
  createOrderValidator,
  productFilterValidator,
  idParamValidator
};
