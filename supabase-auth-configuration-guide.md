# Supabase Authentication Configuration Guide

## Overview
This guide explains how to configure Supabase authentication to automatically create user profiles regardless of email confirmation settings.

## Database Setup

### Step 1: Run the Profile Automation Script
Execute the `complete-profile-automation.sql` script in your Supabase Dashboard → SQL Editor. This script:

- ✅ Creates triggers for both immediate and post-confirmation profile creation
- ✅ Sets up proper RLS policies
- ✅ Handles all user roles including `super_admin`
- ✅ Manages organization and branch assignments
- ✅ Includes error handling and logging

### Step 2: Configure Authentication Settings

#### Option A: Email Confirmation OFF (Immediate Profile Creation)
1. Go to **Supabase Dashboard** → **Authentication** → **Settings**
2. Under **User Signups**, set:
   - ✅ **Enable email confirmations**: `OFF`
   - ✅ **Enable phone confirmations**: `OFF` (if not using phone auth)

**How it works:**
```
User Signs Up → auth.users record created → handle_new_user() trigger → Profile created immediately
```

#### Option B: Email Confirmation ON (Profile Creation After Verification)
1. Go to **Supabase Dashboard** → **Authentication** → **Settings**
2. Under **User Signups**, set:
   - ✅ **Enable email confirmations**: `ON`
   - ✅ **Double confirm email changes**: `ON` (recommended)

**How it works:**
```
User Signs Up → auth.users record created → handle_new_user() trigger → Profile created immediately
                                        ↓
User Clicks Email Link → email_confirmed_at updated → handle_user_email_confirmed() trigger → Ensures profile exists
```

### Step 3: Email Templates (If Using Email Confirmation)
Configure your email templates in **Authentication** → **Email Templates**:

1. **Confirm signup**: Customize the email users receive to confirm their account
2. **Magic Link**: For passwordless login (optional)
3. **Change Email Address**: For email change confirmations

## Code Integration

### Frontend Signup Implementation
Your current signup code in `useAuth.tsx` is already correctly configured:

```typescript
const { data, error } = await supabase.auth.signUp({
  email,
  password,
  options: {
    emailRedirectTo: `${window.location.origin}/auth`,
    data: {
      full_name: fullName,
      branch_id: branchId,
      organization_id: organizationId,
      role: role
    }
  }
});
```

### Profile Creation Flow

#### Scenario 1: Email Confirmation OFF
1. User fills signup form
2. `supabase.auth.signUp()` called
3. User record created in `auth.users`
4. `handle_new_user()` trigger fires immediately
5. Profile created in `profiles` table
6. User can login immediately

#### Scenario 2: Email Confirmation ON
1. User fills signup form
2. `supabase.auth.signUp()` called
3. User record created in `auth.users` (unconfirmed)
4. `handle_new_user()` trigger fires immediately
5. Profile created in `profiles` table
6. Confirmation email sent
7. User clicks email link
8. `email_confirmed_at` field updated
9. `handle_user_email_confirmed()` trigger fires (ensures profile exists)
10. User can login

## Testing the Setup

### Test 1: Verify Triggers Are Active
Run this in SQL Editor:
```sql
SELECT public.test_profile_creation();
```

Expected output: `Profile automation setup complete. User creation trigger: ✓ Email confirmation trigger: ✓ Signup policy: ✓`

### Test 2: Create a Test User
1. Use your signup form to create a new user
2. Check the `auth.users` table for the new record
3. Check the `profiles` table for the corresponding profile
4. Verify all metadata (role, branch_id, organization_id) is correctly stored

### Test 3: Check Logs
Monitor Supabase logs for any trigger errors:
1. Go to **Supabase Dashboard** → **Logs**
2. Look for entries containing "Profile created for user" or "Error in handle_new_user"

## Troubleshooting

### Issue: Profile Not Created
**Check:**
1. Triggers exist: `SELECT * FROM pg_trigger WHERE tgname LIKE '%auth_user%';`
2. RLS policies allow insertion: `SELECT * FROM pg_policies WHERE tablename = 'profiles';`
3. User role enum includes all values: `SELECT unnest(enum_range(NULL::user_role));`

### Issue: Foreign Key Violations
**Check:**
1. Organization exists: `SELECT * FROM organizations WHERE id = 'your-org-id';`
2. Branch exists: `SELECT * FROM branches WHERE id = 'your-branch-id';`
3. UUIDs are valid format

### Issue: Permission Denied
**Check:**
1. Function permissions: `SELECT has_function_privilege('public.handle_new_user()', 'execute');`
2. RLS policies: Ensure "Enable profile creation during signup" policy exists

## Best Practices

### 1. Organization Management
- Always ensure the organization exists before creating users
- Super admins should create organizations first
- Regular admins can only create users within their organization

### 2. Branch Assignment
- Branch managers and parent/students should have a branch_id
- Super admins and regular admins can have NULL branch_id

### 3. Role Hierarchy
- `super_admin`: Can manage all organizations
- `admin`: Can manage their organization
- `branch_manager`: Can manage their branch
- `parent_student`: Can view their own data

### 4. Error Handling
- Triggers include exception handling to prevent signup failures
- All errors are logged for debugging
- Profile creation never blocks user authentication

## Security Considerations

### RLS Policies
The setup includes these security policies:
- Users can only view/edit their own profiles
- Admins can manage all profiles in their organization
- Profile creation during signup is allowed for all users

### Data Isolation
- Organization-based data isolation is enforced
- Users can only access data within their organization
- Branch-level isolation for non-admin users

## Monitoring

### Regular Checks
1. Monitor signup success rates
2. Check for orphaned auth.users without profiles
3. Verify organization and branch assignments
4. Review error logs for trigger failures

### Maintenance
1. Periodically clean up unconfirmed users (if using email confirmation)
2. Update email templates as needed
3. Review and update RLS policies as requirements change
