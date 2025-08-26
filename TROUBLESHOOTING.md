# Troubleshooting Guide

## Common Issues and Solutions

### 1. Progress Bar Update Error: "Error updating progress: {}"

**Symptom**: When trying to update the progress slider, you see an error in the console with an empty error object.

**Possible Causes & Solutions**:

#### A. Missing Database Column
The `progress_percentage` column might be missing from your `initiatives` table.

**Solution**: Run this SQL in Supabase:
```sql
-- Check if column exists
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'initiatives' AND column_name = 'progress_percentage';

-- If missing, add it:
ALTER TABLE initiatives ADD COLUMN progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage BETWEEN 0 AND 100);
```

#### B. Missing Database Triggers
The progress update triggers might not be installed.

**Solution**: Run the complete database update script from `SETUP.md` section 2.

#### C. Row Level Security (RLS) Issues
Supabase RLS policies might be blocking updates.

**Solution**: 
1. Check if RLS is enabled on the `initiatives` table in Supabase dashboard
2. If enabled, either:
   - Disable RLS temporarily for testing
   - Or add appropriate policies:
   ```sql
   -- Allow all authenticated users to update initiatives
   CREATE POLICY "Enable update for all users" ON initiatives
   FOR UPDATE TO authenticated USING (true);
   ```

#### D. Authentication Issues
The Supabase client might not be properly authenticated.

**Solution**:
1. Verify your `.env.local` has correct Supabase credentials
2. Check browser console for any authentication errors
3. Try refreshing the page

### 2. Infinite Loop Error: "Maximum update depth exceeded"

**Symptom**: Console shows "Maximum update depth exceeded" error.

**Solution**: This has been fixed in the latest code. Make sure you have:
1. Removed the duplicate `useEffect` in `app/page.tsx`
2. Updated `SearchFilter` component with proper `useCallback`

### 3. Filters Not Working

**Symptom**: Search or filters don't update the displayed initiatives.

**Solutions**:
1. Check browser console for errors
2. Ensure all initiatives have the required fields (especially `progress_percentage`)
3. Try clearing browser cache and refreshing

### 4. Comments Not Showing

**Symptom**: Comments section appears empty or doesn't update.

**Solutions**:
1. Ensure `initiative_comments` table exists:
   ```sql
   SELECT EXISTS (
       SELECT FROM information_schema.tables 
       WHERE table_schema = 'public' 
       AND table_name = 'initiative_comments'
   );
   ```
2. Check if activity logging triggers are installed (see SETUP.md)

### 5. Date Picker Shows Wrong Timezone

**Symptom**: Dates appear in wrong timezone.

**Solution**: The app is configured for CST. If you need a different timezone:
1. Update `components/ui/date-picker.tsx` 
2. Change `America/Chicago` to your timezone

### 6. Charts Not Loading

**Symptom**: Charts view shows blank or errors.

**Solutions**:
1. Ensure you have at least one initiative with dates
2. Check browser console for specific errors
3. Verify date fields are properly formatted in database

## General Debugging Steps

1. **Check Browser Console**: Most errors will appear here with details
2. **Check Network Tab**: Look for failed Supabase requests
3. **Verify Database Schema**: Use the `database-check.sql` file
4. **Test in Incognito**: Rules out browser extension conflicts
5. **Check Supabase Logs**: Available in your Supabase dashboard

### 7. Blocker Resolve Button Not Working

**Symptom**: Clicking "Resolve" on a blocker does nothing.

**Possible Causes & Solutions**:

#### A. Row Level Security on Blockers Table
RLS might be blocking updates to the `blockers` table.

**Solution**:
```sql
-- Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'blockers';

-- If RLS is enabled, add policy:
CREATE POLICY "Enable update for all users" ON blockers
FOR UPDATE TO authenticated USING (true);
```

#### B. Missing Blocker Status Column
The `status` column might be missing from blockers table.

**Solution**:
```sql
-- Check columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'blockers';

-- If status column is missing:
ALTER TABLE blockers ADD COLUMN status TEXT DEFAULT 'active';
```

#### C. Database Trigger Issues
The `update_has_blockers_trigger` might not be working properly.

**Solution**: Re-create the trigger from SETUP.md

## Getting Help

If these solutions don't resolve your issue:

1. Check the error details in browser console
2. Look for any failed network requests
3. Verify your database schema matches SETUP.md
4. Consider temporarily disabling RLS for testing
5. Report the issue with:
   - Exact error message
   - Steps to reproduce
   - Browser and OS information
   - Any recent changes made
