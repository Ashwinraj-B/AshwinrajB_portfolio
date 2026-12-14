# Social Sync Center setup

## What is imported

- **GitHub:** your public profile and public, non-fork repositories. Matching curated projects keep their manual copy and are locked against automatic text changes. New repository records are stored in Admin but are hidden from the homepage until you select them.
- **LinkedIn:** the official OpenID Connect connection imports basic identity details: member ID, name, profile picture, and email when granted. It does not expose full work history, education, certifications, skills, or member posts.
- **LinkedIn export:** continue using the existing LinkedIn ZIP/CSV importer in Admin → LinkedIn sync for detailed work history, education, skills, certifications, posts, and connections. Review the preview before applying it.

OAuth tokens are stored in Supabase Vault. They are never returned to the browser or saved in plain-text portfolio content.

## Create your LinkedIn developer app

1. Open the [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps) and sign in.
2. Select **Create app**, enter the app name, associate your LinkedIn Page if LinkedIn asks, upload an app logo, and accept the terms.
3. Open **Products** and request/add **Sign In with LinkedIn using OpenID Connect**. Wait until the product is available for the app.
4. Open **Auth** and add this redirect URL under **Authorized redirect URLs**:
   `https://ashwinraj-b.vercel.app/admin`
5. Save the app and copy the **Client ID** and **Client Secret** from its Auth page.

The redirect URL must match exactly, including scheme, hostname and path. For preview testing, add the exact preview URL shown in Admin → Integrations & Sync as a second redirect URL. Preview URLs can change between deployments.

## Add credentials to Vercel

1. Open [Vercel Project Settings → Environment Variables](https://vercel.com/caged-dragon1/ashwinraj-b-portfolio/settings/environment-variables).
2. Add `LINKEDIN_CLIENT_ID` using the Client ID from LinkedIn.
3. Add `LINKEDIN_CLIENT_SECRET` using the Client Secret. Mark it **Sensitive/Secret**.
4. Select **Preview** and **Production**. Select **Development** only when testing locally.
5. Save and redeploy the preview so its server receives the credentials.

Never put these values in `VITE_*` variables, source code, a database table, or chat. Do not share the Client Secret.

## Connect LinkedIn

1. Open portfolio Admin and select **Integrations & Sync**.
2. Confirm LinkedIn is shown as configured and compare its displayed redirect URL with the LinkedIn app.
3. Select **Connect LinkedIn**, sign in, and approve `openid`, `profile`, and `email`.
4. When LinkedIn returns to Admin, verify the connected account and select **Sync LinkedIn now**.

If LinkedIn rejects the redirect, compare the exact redirect URI in both places. If the OIDC product is still pending, wait for LinkedIn's approval.

## API limitations and synchronization

The OIDC product is a basic sign-in/profile product, not full profile access. This implementation does not request legacy `r_liteprofile` or `r_emailaddress` scopes. Full experience, education, skill, certificate and post access requires separate LinkedIn API products and permissions; the ZIP/CSV importer remains the supported path otherwise.

LinkedIn tokens expire. Reconnect from Admin when LinkedIn access expires or cannot be refreshed under the app's granted entitlements. Disconnecting clears the Vault-held credential and stops future syncs; it does not delete imported records.

Default preferences are daily sync, GitHub enabled, LinkedIn enabled, and auto-publish enabled. The daily Vercel schedule runs in production; Preview supports manual sync. LinkedIn schedules run only after the account is connected.

In Auto-publish mode, GitHub repositories are added to Admin → Projects but stay hidden until **Show on homepage** is enabled. Basic profile values only fill empty site fields. In Review mode, imports wait in the Admin queue for Publish or Ignore. Use **Lock GitHub sync** on any project whose title, summary, tech or links should remain manually controlled.
