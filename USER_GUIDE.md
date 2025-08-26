# Initiative Tracker User Guide 📚

## 🎯 Quick Start Tutorial

### What is Initiative Tracker?
A smart project management tool that automatically prioritizes your initiatives based on impact, complexity, and timeframe. Think of it as your project's "auto-pilot" for deciding what to work on next.

---

## 🚀 Core Concepts

### 1. **Priority Scoring Formula**
```
Score = (Impact × 0.5) + (5/Timeframe × 0.3) + (5/Complexity × 0.2) × 10
```

**Higher scores = Higher priority** (the "low-hanging fruit")

### 2. **Initiative States**
- **Active Pool**: Ready to work on
- **In Progress**: Currently being worked on
- **Blocked**: Has blockers preventing progress
- **Complete**: Finished!

---

## 📖 Step-by-Step Tutorial

### Step 1: Adding Your First Initiative

1. Click **"Add Initiative"** button
2. Fill in the details:
   - **Name**: Brief, descriptive title
   - **Description**: Optional details
   - **Scores** (1-5 scale):
     - **Impact**: How much value will this deliver?
     - **Complexity**: How easy is it? (5 = very easy)
     - **Timeframe**: How quickly can you finish? (5 = < 1 week)
   - **Owner**: Who's responsible?
   - **Dates**: Start and target completion dates (in CST)
   - **Progress**: Current completion percentage

3. Click **"Add Initiative"** to save

💡 **Pro Tip**: The system automatically calculates priority scores. Higher impact + lower complexity + shorter timeframe = higher priority!

### Step 2: Managing Progress

1. **Update Progress**: 
   - Use the slider on any initiative card
   - 0% = Not started
   - 1-99% = In progress (auto-changes status)
   - 100% = Complete (auto-marks as done)

2. **Progress Colors**:
   - 🔴 Red (0-24%): Just started
   - 🟠 Orange (25-49%): Making progress
   - 🟡 Yellow (50-74%): Halfway there
   - 🔵 Blue (75-99%): Almost done
   - 🟢 Green (100%): Complete!

### Step 3: Working with Blockers

**Adding a Blocker:**
1. Click **"Add Blocker"** on any initiative
2. Describe what's blocking progress
3. Select blocker type (resource, technical, legal, budget, dependency)
4. Initiative automatically moves to "Blocked" status

**Resolving Blockers:**
1. Click **"Resolve"** next to any blocker
2. Initiative returns to active pool if all blockers resolved
3. All changes are logged in the activity history

### Step 4: Using Search & Filters

1. **Quick Search**: Type in the search box to find initiatives by:
   - Name
   - Description
   - Owner

2. **Advanced Filters** (click "Filters" button):
   - **Status**: Filter by active, in progress, blocked, or complete
   - **Owner**: Show only specific person's initiatives
   - **Priority Score**: Drag sliders to filter score range
   - **Progress**: Filter by completion percentage
   - **Blockers**: Show only blocked/unblocked initiatives

3. **Clear Filters**: Click the X button to reset all filters

### Step 5: Viewing Analytics

Switch between three views using the top buttons:

1. **Cards View** 📋
   - Default list view with all details
   - Best for day-to-day management

2. **Charts View** 📊
   - **Status Distribution**: Pie chart of initiative states
   - **Score Distribution**: Bar chart showing priority ranges
   - **Velocity Chart**: Completion rate over last 30 days
   - **Burndown Chart**: Actual vs ideal progress

3. **Timeline View** 📅
   - Gantt chart showing all initiatives
   - Visual timeline with start/end dates
   - Color-coded by status
   - Red outline = overdue initiatives

### Step 6: Collaboration with Comments

1. **View Activity**: Click "Comments & Activity" on any initiative
2. **Add Comment**: 
   - Enter your name (saved for session)
   - Type comment and click send
3. **Activity Types**:
   - 💬 Comments: Team discussions
   - 🕐 Status Changes: Automatic logs
   - 📈 Progress Updates: Automatic logs
   - 🚫 Blocker Updates: When blockers added/resolved

---

## 🎨 Best Practices

### 1. **Scoring Guidelines**

| Score | Impact | Complexity | Timeframe |
|-------|--------|------------|-----------|
| **5** | Company game-changer | Trivial task | < 1 week |
| **4** | Major improvement | Straightforward | 2-3 weeks |
| **3** | Moderate benefit | Some challenges | ~1 month |
| **2** | Minor improvement | Difficult | 2-3 months |
| **1** | Minimal impact | Very complex | 3+ months |

### 2. **Workflow Tips**

1. **Daily Standup**:
   - Check Cards view filtered to "Active"
   - Update progress on in-progress items
   - Resolve any blockers

2. **Weekly Planning**:
   - Review Charts view for trends
   - Check Timeline view for upcoming deadlines
   - Reassess scores if priorities changed

3. **Sprint Planning**:
   - Sort by priority score
   - Pick top items that fit sprint capacity
   - Consider dependencies between initiatives

### 3. **Team Collaboration**

- **Use Comments** for important decisions or updates
- **Tag Owners** appropriately for accountability
- **Update Progress** regularly (daily is ideal)
- **Document Blockers** immediately when discovered

---

## 🔧 Advanced Features

### Date Range Filtering
- Available in Charts and Timeline views
- All dates display in CST timezone
- Use to analyze specific time periods

### Real-time Updates
- Changes appear instantly for all users
- No need to refresh the page
- Activity logs update automatically

### Smart Status Management
- Progress updates can auto-change status
- Resolving all blockers auto-activates initiatives
- 100% progress auto-completes initiatives

---

## 💡 Power User Tips

1. **Keyboard Shortcuts** (coming soon):
   - `Ctrl/Cmd + N`: New initiative
   - `Ctrl/Cmd + F`: Focus search
   - `Escape`: Close forms

2. **Bulk Operations** (coming soon):
   - Multi-select initiatives
   - Bulk status updates
   - Export to CSV

3. **URL Sharing**:
   - Filter states are preserved in URL
   - Share specific views with teammates

---

## 🆘 Troubleshooting

**Initiative not showing up?**
- Check your filters
- Refresh the page
- Verify it was saved successfully

**Can't update progress?**
- Check if initiative is already complete
- Ensure you have proper permissions
- Try refreshing the page

**Dates showing incorrectly?**
- All dates display in CST timezone
- Your local timezone doesn't affect display
- Dates are stored in UTC internally

---

## 📝 Example Scenarios

### Scenario 1: Starting a New Sprint
1. Go to Cards view
2. Filter by "Active" status
3. Sort by priority score (highest first)
4. Pick top 5-8 initiatives
5. Change their status to "In Progress"
6. Set start dates to today

### Scenario 2: Daily Progress Check
1. Filter by "In Progress" status
2. Update progress sliders
3. Add comments on any issues
4. Check for new blockers
5. Resolve any cleared blockers

### Scenario 3: Monthly Review
1. Switch to Charts view
2. Check velocity trend
3. Review score distribution
4. Analyze blocked vs active ratio
5. Export data for reports

---

## 🎉 You're Ready!

You now know how to:
- ✅ Add and score initiatives
- ✅ Track progress effectively
- ✅ Manage blockers
- ✅ Use search and filters
- ✅ Analyze with charts
- ✅ Collaborate with comments

Remember: The goal is to always work on the highest-impact, easiest tasks first. Let the scoring system guide you, but use your judgment too!

---

## 📧 Need Help?

- Check this guide first
- Ask in team chat
- Report bugs in the issue tracker
- Suggest features for next version

Happy tracking! 🚀
