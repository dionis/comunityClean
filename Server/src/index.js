import app from "./app";
import { connectDB } from "./database";

const colors = require("colors");

async function startServer() {
  await connectDB();
  app.listen(8000);
  console.log("Server on port 8000".bold.green);
}

startServer();

