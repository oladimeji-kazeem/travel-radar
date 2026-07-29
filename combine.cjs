const fs = require('fs');

const migration1 = fs.readFileSync('supabase/migrations/20260328162017_787a59f4-b540-4602-99a7-46b17a99c73d.sql', 'utf8');
const migration2 = fs.readFileSync('supabase/migrations/20260329032516_de69f84b-5aa5-4c92-89e1-e8798650eb28.sql', 'utf8');
const seed = fs.readFileSync('seed_data.sql', 'utf8');

// Modify migration 1 to include views column
const modifiedMigration1 = migration1.replace(
  'updated_at TIMESTAMPTZ NOT NULL DEFAULT now()',
  'updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),\n  views INTEGER NOT NULL DEFAULT 0'
);

const finalSql = `-- MIGRATION 1 (Schema & Initial Roles/Profiles)
${modifiedMigration1}

-- MIGRATION 2 (Storage)
${migration2}

-- DATA MIGRATION (Seed)
${seed}
`;

fs.writeFileSync('C:/Users/oladi/.gemini/antigravity-ide/brain/a84e9d36-f2dd-404c-bcbc-fbd59e97ab54/migration_and_seed.sql', finalSql);
console.log('Combined SQL saved to artifact directory');
