require("dotenv").config();

const fs = require("fs");
const path = require("path");
const pool = require("./database");

async function migrate() {
  const migrationsDir = path.join(__dirname, "..", "migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    console.log(`Executando migração: ${file}`);
    await pool.query(sql);
  }

  console.log("Migrações concluídas.");
}

migrate()
  .catch((error) => {
    console.error("Falha na migração:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
