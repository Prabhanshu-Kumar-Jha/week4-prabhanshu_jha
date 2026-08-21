# Issue Tracking System — Angular frontend

Angular 22 (module-based, not standalone) client for the Spring Boot Issue Tracking
System. Every call goes through the API Gateway on port 8085; no microservice is
contacted directly.

## Running it

Start the backend first, from the repository root:

```powershell
$env:MYSQL_HOST='localhost'
$env:MYSQL_PORT='3306'
$env:MYSQL_USER='root'
$env:MYSQL_PASSWORD='your-local-password'
$env:JWT_SECRET='replace-with-a-long-random-secret-32chars'
.\run-all.ps1
```

Then the frontend:

```powershell
cd frontend
npm install
npm start          # http://localhost:4200
```

`npm start` runs `ng serve --proxy-config proxy.conf.json`, which forwards
`/api/**` to `http://localhost:8085/api/**`. Components and services never
hardcode that host — they build URLs from `environment.apiUrl`, which is `/api`.

| Command | What it does |
|---|---|
| `npm start` | Dev server on 4200 with the gateway proxy |
| `npm run build` | Production bundle into `dist/frontend` |
| `npm test` | Unit and component tests (Vitest via `@angular/build:unit-test`) |
| `npm run format` | Prettier over `src/**/*.{ts,html,css}` |

## Roles

| Role | Can |
|---|---|
| `PROJECT_OWNER` | Create projects and issues, edit and delete issues, switch between owned projects, comment |
| `ASSIGNEE` | See issues assigned to them, change issue status, comment |

Route guards mirror those rules for navigation only. The gateway remains the
security authority: it requires `PROJECT_OWNER` for every non-GET on
`/api/projects` and for `POST`/`DELETE` on `/api/issues`, and comment-service
independently rejects any comment author who is neither the issue's assignee nor
the owner of its project.

## Where things live

```
src/app/
├── app-module.ts                 NgModule: declarations, HttpClient + interceptor
├── app-routing-module.ts         Routes, guards, role data, root redirect
├── core/
│   ├── constants/app.constants   Roles, statuses, priorities, labels, route names
│   ├── guards/                   authGuard, guestGuard, roleGuard
│   ├── interceptors/             Bearer token attachment, 401 sign-out
│   └── utils/                    error messages, validators, issue filtering
├── models/                       TypeScript mirrors of the Java DTOs
├── pipes/                        appDate, statusLabel, priorityLabel, roleLabel
├── services/                     auth, user, project, issue, comment, toast, directory
└── components/
    ├── auth/                     login (template-driven), signup (reactive)
    ├── layout/                   app-shell, header, sidebar
    ├── project-owner/            dashboard, no-projects
    ├── projects/                 create-project
    ├── issues/                   create-issue, issue-detail, edit-issue
    ├── assignee/                 dashboard, issue detail with status update
    └── shared/                   board, card, filter bar, comments, dialogs, UI primitives
```

## Backend contract notes

The Java sources are the source of truth. Two things worth knowing:

- **Statuses.** `IssueStatus` is `OPEN, IN_PROGRESS, BLOCKED, RESOLVED, CLOSED`.
  The board shows one column per value, labelled "To Do / In Progress / Blocked /
  Resolved / Closed". No status value is invented.
- **`PUT /api/issues/{id}` replaces the whole record.** Every update — including a
  status-only change from the assignee screen — sends a complete `IssueRequest`
  built from the issue as the server last returned it, so nothing is blanked.

`LoginResponse` carries only `token`, `tokenType`, `userId` and `role`, so
`AuthService.login` follows it with `GET /api/users/{userId}` to complete the
session. The session lives in `sessionStorage`, survives a refresh, and is
discarded when the token's `exp` has passed.
