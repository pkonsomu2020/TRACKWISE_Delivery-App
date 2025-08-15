// Simple test script to verify backend setup
const mysql = require('mysql2/promise');
require('dotenv').config();

async function testConnection() {
  try {
    console.log('Testing database connection...');

    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306'),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'trackwise_db'
    });

    console.log('✅ Database connection successful!');

    // Test if users table exists
    const [tables] = await connection.execute("SHOW TABLES LIKE 'users'");
    if (tables.length > 0) {
      console.log('✅ Users table exists');

      // Check if we have any users
      const [users] = await connection.execute('SELECT COUNT(*) as count FROM users');
      console.log(`✅ Found ${users[0].count} users in database`);
    } else {
      console.log('❌ Users table not found. Run: npm run setup-db');
    }

    await connection.end();
    console.log('✅ Test completed successfully!');

  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('1. Make sure MySQL is running');
    console.log('2. Check your .env file configuration');
    console.log('3. Verify database and user exist');
    console.log('4. Run: npm run setup-db');
  }
}

testConnection();