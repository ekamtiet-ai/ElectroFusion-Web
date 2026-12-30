# Bootcamp 2027 review branch

Only use this in the personal ElectroFusion-Web repository. Keep the preview branch separate from main. The homepage links to register.html. The form is independent of Google. Email is supplied by the person completing it. No Google profile data is collected.

## Offline review

Open register.html or run a static server at the website root. Use fictional details and any harmless JPEG, PNG or WebP up to 10 MiB. Only the browser reads it. Submit validates the form and discards the preview without a network request. The QR is a real UPI payment link generated from the supplied recipient details. Do not pay. Confirm the recipient with the society before launch.

## Private test dataset

Use only dummy data, even when connected. No production project or credentials are included.

1. Create an isolated Supabase test project. Run bootcamp/setup.sql once in its SQL editor. Keep ef_bootcamp outside the exposed schemas. Leave public exposed for the three restricted RPC functions.
2. Enable email auth and email confirmation. In the email templates for magic links and signup confirmation include the verification code {{ .Token }}. Configure test SMTP for addresses outside the Supabase project team. Disable other login providers and anonymous sign-ins. Limit test access to invited accounts by disabling public signups and adding confirmed test users in Auth. With signups disabled, set the second argument of authenticate(updateEmail, true) in form.js to false.
3. In bootcamp/connect.js, fill in project with the HTTPS project URL without a trailing slash, and publishableKey with the public publishable key. Never put a secret key, service role key or database password into this site. Use a private preview over HTTPS.
4. Create or invite each reviewer under Authentication → Users. Copy their user UUID. Run the following SQL in the Supabase dashboard, substituting their actual UUID.

```sql
insert into ef_bootcamp.reviewers(account) values ('REVIEWER_UUID');
```

Reviewers go to responses.html and verify their own email. Remove access for subsequent requests with

```sql
delete from ef_bootcamp.reviewers where account = 'REVIEWER_UUID';
```

5. Test with two separate accounts. A submitter verifies email, submits once, and cannot list responses or fetch proofs. An allowlisted reviewer can open the list and individual images. Reviewers must sign out on shared devices. Removing access cannot retract data already downloaded.
6. Remove test submissions after review using the SQL editor.

```sql
truncate ef_bootcamp.responses;
```

The database stores each image as private bytea alongside the answers, with file signature and length checks. Images travel directly to Supabase as base64, which adds about one-third in size. Verify host request limits with a 10 MiB sample. Test the configured email and database services before inviting reviewers. No email service is needed for the offline version.

## Before any real launch

Require separate approval. Confirm fee, recipient and QR with the society, replace review instructions, and define how payments will be independently verified. Set access rules and retention, provide a privacy notice, add abuse protection and server-side image decoding, and review the one-response-per-account rule and the Supabase data and email limits. Do not collect real payment records during review.
