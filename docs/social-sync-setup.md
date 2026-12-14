# Social Sync Center setup

## Supported data sources

### GitHub — public profile and repositories

The GitHub connector uses the public GitHub REST API and imports only the following supported categories:

- **Public profile:** display name, bio and avatar.
- **Public repositories:** all public repositories, including forks, archived repositories and the profile-README repository. Private repositories are never requested.
- **Repository details:** description, repository URL and homepage/demo URL.
- **Technology metadata:** the primary programming language and repository topics.
- **Homepage selection:** imported projects are stored in Supabase. New projects remain hidden from the homepage until **Show on homepage** is enabled in Admin → Projects.

Matching curated projects retain their manually written content and are locked against automatic text replacement. Profile fields are only filled when the corresponding site field is empty. Use **Lock GitHub sync** in the project editor to keep a repository's title, summary, technologies and links under manual control.

The sync paginates public repositories (100 per page) and has a safety ceiling of 2,000 results per run. Imported repository records are hidden from the homepage by default, so you can decide which original projects, forks or archived repositories to feature.

### LinkedIn — OpenID Connect basic profile

The supported **Sign In with LinkedIn using OpenID Connect** product grants the scopes `openid`, `profile` and `email`. The userinfo response can include the LinkedIn member identifier, name, given/family name, profile picture, locale and email. Email and email-verification fields are optional and may be omitted by LinkedIn.

OIDC does **not** grant automatic access to full work history, education, skills, certifications, recommendations or posts. Continue using the existing LinkedIn ZIP/CSV importer in Admin for detailed sections and review its preview before applying the export.

OAuth access and refresh tokens are stored in Supabase Vault. They are never returned to browser code or saved in public portfolio content. The app refreshes an access token only when LinkedIn actually issued a refresh token to this application; otherwise Admin offers a reconnect action when the token expires.

## Create your LinkedIn developer app

1. Open the [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps) and sign in.
2. Select **Create app**, enter the app name, associate your LinkedIn Page if LinkedIn asks, upload an app logo, and accept the terms.
3. Open **Products** and request/add **Sign In with LinkedIn using OpenID Connect**. Wait until the product is available for the app.
4. Open **Auth** and add this redirect URL under **Authorized redirect URLs**:
   `https://ashwinraj-b.vercel.app/admin`
5. Save the app and copy the **Client ID** and **Client Secret** from its Auth page.

The redirect URL must match exactly, including scheme, hostname and path. For preview testing, add the exact preview URL shown in Admin → Integrations & Sync as a second redirect URL. Preview URLs can change between deployments.

Official references: [LinkedIn OpenID Connect](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2) and [LinkedIn authorization code flow](https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow).

## Add credentials to Vercel

1. Open [Vercel Project Settings → Environment Variables](https://vercel.com/caged-dragon1/ashwinraj-b-portfolio/settings/environment-variables).
2. Add `LINKEDIN_CLIENT_ID` using the Client ID from LinkedIn.
3. Add `LINKEDIN_CLIENT_SECRET` using the Client Secret. Mark it **Sensitive/Secret**.
4. Select **Preview** and **Production**. Select **Development** only when testing locally.
5. Ensure `SUPABASE_SERVICE_ROLE_KEY` is also configured as a **Sensitive/Secret** server-only variable for Preview and Production. It is required by the server to access Supabase Vault. Production is already configured; add the key to Preview from Supabase Dashboard → Project Settings → API Keys → `service_role` (legacy secret) when testing the feature branch.
6. Save and redeploy the preview so its server receives the credentials.

Never put `LINKEDIN_CLIENT_SECRET` or `SUPABASE_SERVICE_ROLE_KEY` in `VITE_*` variables, source code, a database table, or chat. Never expose either secret to browser code or share it in chat. The Admin connection button remains disabled until both LinkedIn credentials and the server-side Vault prerequisite are present.

## Connect LinkedIn

1. Open portfolio Admin and select **Integrations & Sync**.
2. Confirm LinkedIn is shown as configured and compare its displayed redirect URL with the LinkedIn app.
3. Select **Connect LinkedIn**, sign in, and approve `openid`, `profile`, and `email`.
4. When LinkedIn returns to Admin, verify the connected account and select **Sync LinkedIn now**.

If LinkedIn rejects the redirect, compare the exact redirect URI in both places. If the OIDC product is still pending, wait for LinkedIn's approval.

## API limitations and synchronization

The OIDC product is a basic sign-in/profile product, not full profile access. This implementation does not request legacy `r_liteprofile` or `r_emailaddress` scopes. Full experience, education, skill, certificate and post access requires separate LinkedIn API products and permissions; the ZIP/CSV importer remains the supported path otherwise.

LinkedIn access tokens expire according to the `expires_in` value returned during authorization. Programmatic refresh tokens are available only to eligible/approved LinkedIn partners. If the token response includes a refresh token, the server will attempt a secure refresh; otherwise use **Reconnect LinkedIn** in Admin. Disconnecting clears the Vault-held credential and stops future syncs; it does not delete imported records.

Default preferences are daily sync, GitHub enabled, LinkedIn enabled, and auto-publish enabled. The daily Vercel schedule runs in production; Preview supports manual sync. LinkedIn schedules run only after the account is connected.

In Auto-publish mode, eligible GitHub repositories are added to Admin → Projects but stay hidden until **Show on homepage** is enabled. Repository descriptions, repository/homepage links, primary language and topics are imported together. Basic profile values only fill empty site fields. In Review mode, imports wait in the Admin queue for Publish or Ignore. Use **Lock GitHub sync** on any project whose title, summary, tech or links should remain manually controlled.
