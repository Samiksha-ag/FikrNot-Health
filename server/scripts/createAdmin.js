// Creates an admin account. Admins can never be created through the public signup API.
// Run from the server folder:  npm run create-admin
// It asks for name, mobile, email and password in the terminal.
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { User } from '../src/models/index.js';
import { normalizePhone, isValidPhone } from '../src/utils/phone.js';

dotenv.config({ quiet: true });

const rl = readline.createInterface({ input, output });

const ask = async (question, check, errorMessage) => {
  for (;;) {
    const answer = (await rl.question(question)).trim();
    if (check(answer)) return answer;
    console.log(`  ✖ ${errorMessage}`);
  }
};

try {
  console.log('\nCreate a FikrNot admin account\n');
  const name = await ask('Full name: ', (v) => v.length >= 2, 'At least 2 characters');
  const phone = normalizePhone(
    await ask('Mobile number: ', (v) => isValidPhone(normalizePhone(v)), 'Enter a valid 10-digit mobile number')
  );
  const email = (await ask('Email: ', (v) => /^\S+@\S+\.\S+$/.test(v), 'Enter a valid email')).toLowerCase();
  console.log('  (Note: the password is visible while you type. Use a strong one and keep it private.)');
  const password = await ask('Password (min 12 characters): ', (v) => v.length >= 12 && v.length <= 72, '12 to 72 characters');

  await mongoose.connect(process.env.MONGO_URI);

  const existing = await User.findOne({ $or: [{ phone }, { email }] });
  if (existing) {
    console.log(`\n✖ A user with this mobile or email already exists (role: ${existing.role}). Nothing changed.`);
  } else {
    await User.create({
      name,
      phone,
      email,
      role: 'admin',
      passwordHash: await bcrypt.hash(password, 10),
    });
    console.log(`\n✔ Admin "${name}" created. Log in on the website with ${phone} or ${email}.`);
  }
} catch (error) {
  console.error('\n✖ Could not create admin:', error.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await mongoose.disconnect();
}
