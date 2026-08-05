require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://hosannaking2019_db_user:XokU3rl9fODMWmIk@cluster0.h0pl91a.mongodb.net/?appName=Cluster0';

const DEFAULT_USERS = [
  {
    email: 'admin@triozen.tech',
    password: 'AdminPassword123!',
    role: 'admin',
    isVerified: true,
    isActive: true,
    status: 'active'
  },
  {
    email: 'agent@triozen.tech',
    password: 'AgentPassword123!',
    role: 'agent',
    isVerified: true,
    isActive: true,
    status: 'active'
  }
];

async function seedUsers() {
  console.log('==================================================');
  console.log('👤 USER SEEDING UTILITY - TRIOZEN LEAD HARVEST');
  console.log('==================================================\n');

  try {
    console.log('⚡ Connecting to MongoDB database...');
    await mongoose.connect(MONGODB_URI);
    console.log('✔ Connected to MongoDB successfully.\n');

    for (const u of DEFAULT_USERS) {
      const existingUser = await User.findOne({ email: u.email });
      if (existingUser) {
        console.log(`ℹ️  User "${u.email}" already exists (Role: ${existingUser.role}). Updating status...`);
        existingUser.isActive = true;
        existingUser.isVerified = true;
        existingUser.status = 'active';
        existingUser.role = u.role;
        // Optionally update password if needed
        existingUser.password = u.password;
        await existingUser.save();
        console.log(`✔ User "${u.email}" updated successfully.`);
      } else {
        console.log(`➕ Creating new ${u.role.toUpperCase()} user: "${u.email}"...`);
        await User.create(u);
        console.log(`✔ Created user "${u.email}".`);
      }
    }

    console.log('\n==================================================');
    console.log('✨ SUCCESS: User accounts seeded successfully!');
    console.log('==================================================');
    console.log('🔑 CREATED CREDENTIALS:');
    console.log('--------------------------------------------------');
    console.log('1. ADMIN ACCOUNT:');
    console.log('   Email:    admin@triozen.tech');
    console.log('   Password: AdminPassword123!');
    console.log('   Role:     admin\n');
    console.log('2. AGENT ACCOUNT:');
    console.log('   Email:    agent@triozen.tech');
    console.log('   Password: AgentPassword123!');
    console.log('   Role:     agent');
    console.log('==================================================\n');

  } catch (error) {
    console.error('❌ User Seeding Error:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seedUsers();
