# BeforeItGoes
BeforeItGoes — Circular Food Waste Management Platform (3R-Based). Cloud-native SaaS application deployed on private OpenStack infrastructure with Kubernetes orchestration and AI-based monitoring.

## Frontend (Angular) integration guide
Recommended structure for two Angular apps (front + admin):

```text
BeforeItGoes/
  backend/
  frontend/
    projects/
      front/
      admin/
```

### Angular workspace commands
```bash
npx -y @angular/cli@latest new frontend --create-application=false --routing --style=scss --skip-git
cd frontend
npx ng g application front --routing --style=scss
npx ng g application admin --routing --style=scss
```

### Where to put template files
- Keep Angular code in `projects/<app>/src/app`
- Put static files (images, js plugins, fonts) in `projects/<app>/public` (or `src/assets`)
- Reference global CSS/JS from `angular.json`

### Backend API base URL
Backend currently runs on:
- `http://localhost:8089/backend`

User endpoints:
- `GET /backend/user/getUsers`
- `POST /backend/user/addUser`
- `PUT /backend/user/updateUser/{id}`
- `DELETE /backend/user/deleteUser/{id}`

### CORS
CORS is enabled in backend for Angular dev servers:
- `http://localhost:4200`
- `http://localhost:4201`
- `http://127.0.0.1:4200`
- `http://127.0.0.1:4201`

## Gmail SMTP configuration
Email delivery is configured for Gmail SMTP only.

Create a local `.env` file from `.env.example` and set:
- `MAIL_HOST=smtp.gmail.com`
- `MAIL_PORT=587`
- `MAIL_USERNAME=yourgmail@gmail.com`
- `MAIL_PASSWORD=your_app_password`
- `MAIL_FROM=yourgmail@gmail.com`
- `FRONT_APP_URL=http://localhost:4200`
- `EMAIL_CONFIRMATION_PATH=/auth/verify-email`
- `EMAIL_CONFIRMATION_EXPIRATION_HOURS=24`

For Gmail SMTP in this Spring Boot setup:
- Use a Gmail account as sender
- Use a Google app password for `MAIL_PASSWORD`
- Keep port `587` with STARTTLS enabled

## reCAPTCHA configuration
Signup uses Google reCAPTCHA v2 checkbox.

Set these variables in your local `.env`:
- `RECAPTCHA_SITE_KEY=your_recaptcha_site_key`
- `RECAPTCHA_SECRET=your_recaptcha_secret`

### Local email confirmation test
1. Start the backend with the Gmail SMTP environment variables loaded.
2. Start the frontend on `http://localhost:4200`.
3. Create an account from the signup page and complete the reCAPTCHA checkbox.
4. Check the Gmail inbox of the destination account and open the confirmation email.
5. Click the confirmation link, then sign in after the account becomes active.
