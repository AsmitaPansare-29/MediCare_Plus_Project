require('dotenv').config();
const mysql = require("mysql2");

// Pool survives dropped connections; dateStrings stops dates shifting a day across time zones.
module.exports = mysql.createPool({
  host:     process.env.DB_HOST     || "localhost",
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME     || "healthcare_system",
  dateStrings: true,
  connectionLimit: 10
});
