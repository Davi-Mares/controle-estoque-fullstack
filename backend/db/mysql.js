import mysql from 'mysql2/promise';

// Pool de conexões: o mysql2 mantém algumas conexões abertas e reaproveita,
// em vez de abrir e fechar uma conexão nova a cada requisição.
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

export default db;
