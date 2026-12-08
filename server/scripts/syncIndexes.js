// Makes the indexes in MongoDB match the indexes defined in our Mongoose models.
// Run after changing an index (e.g. making email optional):  npm run sync-indexes
// It creates missing indexes and drops ones that no longer match the models.
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import * as models from '../src/models/index.js';

dotenv.config({ quiet: true });

await mongoose.connect(process.env.MONGO_URI);
console.log(`Connected to ${mongoose.connection.host}`);

for (const [name, Model] of Object.entries(models)) {
  const dropped = await Model.syncIndexes();
  const current = (await Model.listIndexes()).map((i) => i.name).join(', ');
  console.log(`${name.padEnd(13)} dropped: [${dropped.join(', ')}]  now: [${current}]`);
}

await mongoose.disconnect();
console.log('Indexes are in sync.');
