const app = require('./app');
const connectDB = require('./config/database');
const env = require('./config/env');
const { startScheduler } = require('./services/jobs/scheduler');

const start = async () => {
  await connectDB();

  app.listen(env.PORT, () => {
    console.log(`CareFlow API running on port ${env.PORT}`);
    console.log(`Environment: ${env.NODE_ENV}`);
  });

  // Start background jobs
  startScheduler();
};

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
