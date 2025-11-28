import mysql from 'mysql2/promise';

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root', // Default XAMPP/MySQL user
    password: '', // Default XAMPP/MySQL password (empty)
    database: 'iot_project',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

export default pool;
