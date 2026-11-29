CERES Personnel Review — Employee Creation Update

Replace the existing review.js in the root of your CERES-Internal GitHub repository
with this review.js file. Do not replace review.html or supabase-config.js.

What this update adds:
- A "Create employee record" button for approved applications only.
- A confirmation screen showing employee number, department, and clearance.
- A duplicate check using the application's unique application_id.
- A record inserted into the existing employees table.
- It does NOT create an authentication/login account.

Before testing, run this in Supabase SQL Editor:

GRANT SELECT, INSERT ON TABLE public.employees TO authenticated;

Your existing Row Level Security policies still restrict employee records to CERES administrators.

After replacing review.js and committing it:
1. Open https://lumensimulation.github.io/CERES-Internal/review.html
2. Press Ctrl+Shift+R and sign in.
3. Open the approved test application.
4. Click "Create employee record" and confirm.
5. Check Supabase Table Editor > employees.

Keep your existing test application until this test is complete.
