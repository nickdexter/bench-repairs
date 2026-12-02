import { db } from '../config/db.js';

const createTables = async () => {
    const queryText = `
    SET TIME ZONE 'Australia/Hobart';

    CREATE TABLE IF NOT EXISTS parts (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 0,
        cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    DO $$ BEGIN
        CREATE TYPE device_status AS ENUM ('acquired', 'broken', 'in_repair', 'refurbished', 'listed', 'sold');
    EXCEPTION
        WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
        CREATE TYPE repair_status AS ENUM ('queue', 'in_progress', 'waiting_for_parts', 'completed');
    EXCEPTION
        WHEN duplicate_object THEN NULL;
    END $$;
    
    CREATE TABLE IF NOT EXISTS devices (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        serial_number VARCHAR(100),
        status device_status NOT NULL DEFAULT 'acquired',
        purchase_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        sold_price DECIMAL(10, 2),
        image_url TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    ALTER TABLE devices ADD COLUMN IF NOT EXISTS image_url TEXT;

    CREATE TABLE IF NOT EXISTS repairs (
        id SERIAL PRIMARY KEY,
        device_id INTEGER NOT NULL UNIQUE REFERENCES devices(id) ON DELETE CASCADE,
        description TEXT,
        status repair_status NOT NULL DEFAULT 'queue',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS repair_issues (
        id SERIAL PRIMARY KEY,
        repair_id INTEGER REFERENCES repairs(id) ON DELETE CASCADE,
        description TEXT NOT NULL,
        is_resolved BOOLEAN NOT NULL DEFAULT FALSE
    );

    CREATE TABLE IF NOT EXISTS repair_parts (
        id SERIAL PRIMARY KEY,
        repair_id INTEGER REFERENCES repairs(id) ON DELETE CASCADE,
        part_id INTEGER REFERENCES parts(id) ON DELETE RESTRICT,
        quantity_used INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS repair_logs (
        id SERIAL PRIMARY KEY,
        repair_id INTEGER REFERENCES repairs(id) ON DELETE CASCADE,
        content TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    ALTER TABLE repair_logs ALTER COLUMN content DROP NOT NULL;

    CREATE TABLE IF NOT EXISTS repair_log_images (
        id SERIAL PRIMARY KEY,
        repair_log_id INTEGER NOT NULL REFERENCES repair_logs(id) ON DELETE CASCADE,
        image_url TEXT NOT NULL
    );
  `;

    try {
        await db.any(queryText);
        console.log('All database tables verified / created successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Error executing database migration:', err);
        process.exit(1);
    }
};

createTables();