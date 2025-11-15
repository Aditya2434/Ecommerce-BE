require("dotenv").config();
const app = require("./app");
const { sequelize } = require("./models");
const PORT = process.env.PORT || 3000;
const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log("✓ Database connection established successfully");
    if (process.env.NODE_ENV !== "production") {
      await sequelize.sync({ alter: false });
      console.log("✓ Database synchronized");
    }
    app.listen(PORT, () => {
      console.log(`✓ Server running on port ${PORT}`);
      console.log(`✓ API Documentation: http:`);
      console.log(`✓ Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    console.error("✗ Unable to start server:", error);
    process.exit(1);
  }
};
process.on("unhandledRejection", (err) => {
  console.error("Unhandled Promise Rejection:", err);
  process.exit(1);
});
startServer();
