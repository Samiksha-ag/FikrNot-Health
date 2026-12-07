import express from 'express';

const app = express();
const PORT = process.env.PORT || 5000;

// Parse JSON request bodies
app.use(express.json());

// Health check - used to confirm the server is running (locally and on Render)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'FikrNot API' });
});

app.listen(PORT, () => {
  console.log(`FikrNot API running on http://localhost:${PORT}`);
});
