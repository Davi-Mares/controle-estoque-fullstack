import mysql from 'mysql2/promise';

// O MySQL 8 usa o login "caching_sha2_password". Sem TLS, o mysql2 precisa buscar
// a chave pública do servidor — liberamos isso só quando o banco é local,
// porque aí não existe rede no caminho para alguém trocar a chave.
const bancoLocal = ['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST);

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
  allowPublicKeyRetrieval: bancoLocal,
  // Devolve DECIMAL (preco_unitario) como número, e não como texto "32.90"
  decimalNumbers: true,
});

export default db;
