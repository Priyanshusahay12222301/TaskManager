import dotenv from 'dotenv';
import app from './app.js';
import { connectToDatabase } from './db.js';
import { seedDatabase } from './utils/seed.js';

dotenv.config();

const port = process.env.PORT || 5000;
async function startServer() {
  try {
    await connectToDatabase();
    await seedDatabase();

    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
