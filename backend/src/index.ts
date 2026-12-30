import { PORT } from './config';
import { app } from './app';

app.listen(PORT, () => {
  console.log(`WholesSync API running on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
});
