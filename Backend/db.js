import mysql from "mysql2";
import "dotenv/config";

// Create database connection pool
const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    allowPublicKeyRetrieval: process.env.DB_HOST === "127.0.0.1",
    waitForConnections: true,
    connectionLimit: 10
});

// Test database connection
db.getConnection((err, connection) => {
    if (err) {
        console.error("Database connection failed:", err.message);
        process.exit(1);
    }

    console.log("Connected to Sportic Store database successfully");

    connection.release();
});

export default db;