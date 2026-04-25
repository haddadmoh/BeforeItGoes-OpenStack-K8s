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
