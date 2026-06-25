import express from 'express';
import nodeRouter from './routes/nodeRouter';

const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/nodes', nodeRouter);

export default app;
