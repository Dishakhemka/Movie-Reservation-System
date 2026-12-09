import "dotenv/config";
import app from "./app.js";
import prisma from "./config/database.js";

const port = Number(process.env.PORT ?? 5000);

async function startServer() {
  try {
    await prisma.$connect();
    const server = app.listen(port, () => console.log(`CineBook API listening on port ${port}`));
    const shutdown = async () => {
      server.close();
      await prisma.$disconnect();
      process.exit(0);
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Could not connect to the database:", error);
    process.exit(1);
  }
}

void startServer();
