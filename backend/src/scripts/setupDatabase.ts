import fs from 'fs';
import path from 'path';
import { connectDatabase, getDatabase } from '../config/database';
import { logger } from '../utils/logger';
import dotenv from 'dotenv';

dotenv.config();

const runMigrations = async () => {
  try {
    await connectDatabase();
    const db = getDatabase();

    logger.info('Starting database setup...');

    // Read and execute migration files
    const migrationsDir = path.join(__dirname, '../database/migrations');
    const migrationFiles = fs.readdirSync(migrationsDir).sort();

    for (const file of migrationFiles) {
      if (file.endsWith('.sql')) {
        logger.info(`Running migration: ${file}`);
        const migrationSQL = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
        
        // Split by semicolon and execute each statement
        const statements = migrationSQL.split(';').filter(stmt => stmt.trim());
        
        for (const statement of statements) {
          if (statement.trim()) {
            try {
              await db.execute(statement);
            } catch (error: any) {
              // Log error but continue with other statements
              logger.warn(`Migration statement failed: ${error.message}`);
            }
          }
        }
        
        logger.info(`Migration completed: ${file}`);
      }
    }

    // Run seed data if in development
    if (process.env.NODE_ENV === 'development') {
      logger.info('Running seed data...');
      const seedSQL = fs.readFileSync(path.join(__dirname, '../database/seed.sql'), 'utf8');
      
      const statements = seedSQL.split(';').filter(stmt => stmt.trim());
      
      for (const statement of statements) {
        if (statement.trim()) {
          try {
            await db.execute(statement);
          } catch (error: any) {
            // Ignore duplicate entry errors for seed data
            if (!error.message.includes('Duplicate entry')) {
              throw error;
            }
          }
        }
      }
      
      logger.info('Seed data completed');
    }

    logger.info('Database setup completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Database setup failed:', error);
    process.exit(1);
  }
};

runMigrations();