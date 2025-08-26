# Initiative Tracker Setup Guide

## 🚀 Quick Start

### 1. Environment Setup
Create a `.env.local` file in the root directory with your Supabase credentials:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 2. Database Setup
Run the following SQL in your Supabase SQL Editor:

**IMPORTANT**: If you have an existing database, first run these ALTER statements:

```sql
-- Add new columns if they don't exist
ALTER TABLE initiatives ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE initiatives ADD COLUMN IF NOT EXISTS target_date DATE;
ALTER TABLE initiatives ADD COLUMN IF NOT EXISTS completed_date TIMESTAMPTZ;
ALTER TABLE initiatives ADD COLUMN IF NOT EXISTS last_updated TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE initiatives ADD COLUMN IF NOT EXISTS progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage BETWEEN 0 AND 100);

-- Create comments table if it doesn't exist
CREATE TABLE IF NOT EXISTS initiative_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    initiative_id UUID REFERENCES initiatives(id) ON DELETE CASCADE,
    author TEXT NOT NULL,
    comment TEXT NOT NULL,
    comment_type TEXT DEFAULT 'comment' CHECK (comment_type IN ('comment', 'status_change', 'progress_update', 'blocker_update')),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create/replace functions and triggers
CREATE OR REPLACE FUNCTION update_last_updated_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_updated = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_initiatives_last_updated ON initiatives;
CREATE TRIGGER update_initiatives_last_updated
BEFORE UPDATE ON initiatives
FOR EACH ROW EXECUTE FUNCTION update_last_updated_timestamp();

-- Progress update trigger
CREATE OR REPLACE FUNCTION update_status_from_progress()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.progress_percentage = 100 THEN
        NEW.status = 'complete';
        NEW.completed_date = NOW();
    ELSIF NEW.progress_percentage > 0 AND NEW.progress_percentage < 100 AND OLD.status != 'blocked' THEN
        NEW.status = 'in_progress';
        NEW.completed_date = NULL;
    ELSIF NEW.progress_percentage = 0 AND OLD.status != 'blocked' THEN
        NEW.status = 'active_pool';
        NEW.completed_date = NULL;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_status_on_progress_change ON initiatives;
CREATE TRIGGER update_status_on_progress_change
BEFORE UPDATE OF progress_percentage ON initiatives
FOR EACH ROW EXECUTE FUNCTION update_status_from_progress();

-- Activity logging triggers
CREATE OR REPLACE FUNCTION log_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO initiative_comments (initiative_id, author, comment, comment_type, metadata)
        VALUES (NEW.id, 'System', 'Status changed from ' || OLD.status || ' to ' || NEW.status, 'status_change', jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS initiative_status_change ON initiatives;
CREATE TRIGGER initiative_status_change
AFTER UPDATE OF status ON initiatives
FOR EACH ROW EXECUTE FUNCTION log_status_change();

CREATE OR REPLACE FUNCTION log_progress_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.progress_percentage IS DISTINCT FROM NEW.progress_percentage THEN
        INSERT INTO initiative_comments (initiative_id, author, comment, comment_type, metadata)
        VALUES (NEW.id, 'System', 'Progress updated from ' || OLD.progress_percentage || '% to ' || NEW.progress_percentage || '%', 'progress_update', jsonb_build_object('old_progress', OLD.progress_percentage, 'new_progress', NEW.progress_percentage));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS initiative_progress_change ON initiatives;
CREATE TRIGGER initiative_progress_change
AFTER UPDATE OF progress_percentage ON initiatives
FOR EACH ROW EXECUTE FUNCTION log_progress_change();
```

Then continue with the full setup:

```sql
-- Create tables
CREATE TABLE initiatives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    complexity_score INTEGER CHECK (complexity_score BETWEEN 1 AND 5),
    timeframe_score INTEGER CHECK (timeframe_score BETWEEN 1 AND 5),
    impact_score INTEGER CHECK (impact_score BETWEEN 1 AND 5),
    weighted_score DECIMAL GENERATED ALWAYS AS (
        (impact_score * 0.5) + 
        (5.0/timeframe_score * 0.3) + 
        (5.0/complexity_score * 0.2) * 10
    ) STORED,
    status TEXT DEFAULT 'active_pool' CHECK (status IN ('active_pool', 'blocked', 'in_progress', 'complete')),
    owner TEXT,
    has_blockers BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE blockers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    initiative_id UUID REFERENCES initiatives(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    blocker_type TEXT CHECK (blocker_type IN ('resource', 'technical', 'legal', 'budget', 'dependency')),
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'resolved')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create views for easy access
CREATE VIEW active_initiatives AS
SELECT * FROM initiatives 
WHERE has_blockers = false AND status != 'complete'
ORDER BY weighted_score DESC;

CREATE VIEW blocked_initiatives AS
SELECT i.*, COUNT(b.id) as blocker_count
FROM initiatives i
JOIN blockers b ON i.id = b.initiative_id
WHERE b.status = 'active'
GROUP BY i.id;

-- Auto-update blocker status
CREATE OR REPLACE FUNCTION update_blocker_flag()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE initiatives 
    SET has_blockers = EXISTS (
        SELECT 1 FROM blockers 
        WHERE initiative_id = NEW.initiative_id AND status = 'active'
    )
    WHERE id = NEW.initiative_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER blocker_change
AFTER INSERT OR UPDATE OR DELETE ON blockers
FOR EACH ROW EXECUTE FUNCTION update_blocker_flag();

-- Enable RLS (Row Level Security)
ALTER TABLE initiatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE blockers ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to do everything (adjust as needed)
CREATE POLICY "Enable all for authenticated users" ON initiatives
    FOR ALL USING (true) WITH CHECK (true);
    
CREATE POLICY "Enable all for authenticated users" ON blockers
    FOR ALL USING (true) WITH CHECK (true);
```

### 3. Add Sample Data (Optional)
```sql
-- Sample initiatives
INSERT INTO initiatives (name, description, complexity_score, timeframe_score, impact_score, owner, status) VALUES
('Mobile App Redesign', 'Redesign user interface', 3, 4, 5, 'Sarah Chen', 'active_pool'),
('Database Migration', 'Move to cloud infrastructure', 2, 2, 4, 'Mike Johnson', 'active_pool'),
('Customer Portal', 'Self-service portal for clients', 4, 3, 5, 'Lisa Park', 'active_pool'),
('API Integration', 'Connect to payment provider', 5, 5, 3, 'Tom Wilson', 'active_pool'),
('Security Audit', 'Annual security review', 3, 4, 4, 'Alex Kumar', 'blocked');

-- Add a blocker to the Security Audit
INSERT INTO blockers (initiative_id, description, blocker_type) 
SELECT id, 'Waiting for vendor selection', 'resource' 
FROM initiatives WHERE name = 'Security Audit';

-- Update the has_blockers flag
UPDATE initiatives SET has_blockers = true WHERE name = 'Security Audit';
```

### 4. Run the Application
```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to see your Initiative Tracker!

## 📊 Scoring Guide

| Score | Impact | Complexity | Timeframe |
|-------|--------|------------|-----------|
| 5 | Game-changer | Very Easy | < 1 week |
| 4 | Major benefit | Easy | 2-3 weeks |
| 3 | Moderate | Medium | 1 month |
| 2 | Minor | Hard | 2-3 months |
| 1 | Minimal | Very Hard | 3+ months |

**Score Formula**: (Impact × 0.5) + (5/Timeframe × 0.3) + (5/Complexity × 0.2) × 10
