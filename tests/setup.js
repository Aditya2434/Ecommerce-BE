require('dotenv').config({ path: '.env.test' });
const { sequelize } = require('../src/models');
beforeAll(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ force: true }); 
  } catch (error) {
    console.error('Test setup error:', error);
    throw error;
  }
});
afterAll(async () => {
  try {
    await sequelize.close();
  } catch (error) {
    console.error('Test cleanup error:', error);
  }
});
