# Solopreneur CRM

A full-stack CRM application built for solopreneurs to manage clients, deals, tasks, and activities.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Zustand, React Query
- **Backend**: Node.js, Express, SQLite (better-sqlite3), JWT Authentication
- **Database**: SQLite

## Prerequisites

- Node.js 18+ and npm
- Git

## Setup Instructions

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file (copy from env.example)
# On Windows PowerShell:
Copy-Item env.example .env

# On Linux/Mac:
cp env.example .env

# Edit .env and update JWT_SECRET with a secure random string
# For production, use a strong random secret

# Start the backend server
npm run dev
```

The backend will run on `http://localhost:4000`

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The frontend will run on `http://localhost:5173`

### 3. First Time Setup

1. Open the application in your browser at `http://localhost:5173`
2. You'll be redirected to the login page
3. Click "Register" to create your account (first-time setup)
4. Fill in your name, email, and password
5. You'll be automatically logged in after registration

## Project Structure

```
solopreneur-crm/
├── backend/
│   ├── src/
│   │   ├── config/       # Configuration files (logger, etc.)
│   │   ├── db/           # Database initialization
│   │   ├── middleware/   # Express middleware (auth, error handling)
│   │   └── routes/       # API routes
│   ├── data/             # SQLite database files
│   ├── logs/             # Application logs
│   ├── server.js         # Main server file
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/   # Reusable React components
    │   ├── pages/        # Page components
    │   ├── store/        # Zustand state management
    │   ├── lib/          # API client and utilities
    │   ├── types/        # TypeScript type definitions
    │   └── App.tsx       # Main app component
    └── package.json
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user (protected)
- `POST /api/auth/change-password` - Change password (protected)

### Clients
- `GET /api/clients` - List clients (protected)
- `GET /api/clients/:id` - Get client details (protected)
- `POST /api/clients` - Create client (protected)
- `PUT /api/clients/:id` - Update client (protected)
- `DELETE /api/clients/:id` - Delete client (protected)

### Deals
- `GET /api/deals` - List deals (protected)
- `GET /api/deals/:id` - Get deal details (protected)
- `POST /api/deals` - Create deal (protected)
- `PUT /api/deals/:id` - Update deal (protected)
- `PATCH /api/deals/:id/stage` - Update deal stage (protected)
- `DELETE /api/deals/:id` - Delete deal (protected)

### Tasks
- `GET /api/tasks` - List tasks (protected)
- `POST /api/tasks` - Create task (protected)
- `PUT /api/tasks/:id` - Update task (protected)
- `PATCH /api/tasks/:id/complete` - Complete task (protected)
- `DELETE /api/tasks/:id` - Delete task (protected)

### Notes
- `GET /api/notes` - List notes (protected)
- `GET /api/notes/:id` - Get note details (protected)
- `POST /api/notes` - Create note (protected)
- `PUT /api/notes/:id` - Update note (protected)
- `DELETE /api/notes/:id` - Delete note (protected)

### Activities
- `GET /api/activities` - List activities (protected)
- `POST /api/activities` - Create activity (protected)
- `DELETE /api/activities/:id` - Delete activity (protected)

### Reports
- `GET /api/reports/pipeline-summary` - Get pipeline summary (protected)
- `GET /api/reports/activity-heatmap` - Get activity heatmap (protected)
- `GET /api/reports/client-stats` - Get client statistics (protected)
- `GET /api/reports/task-stats` - Get task statistics (protected)

## Environment Variables

### Backend (.env)

```env
PORT=4000
NODE_ENV=development
DB_FILE=./data/crm.sqlite
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
```

### Frontend

The frontend uses Vite environment variables. Create a `.env` file in the frontend directory if you need to override defaults:

```env
VITE_API_URL=http://localhost:4000/api
```

## Development

### Backend
```bash
cd backend
npm run dev    # Start with nodemon (auto-reload)
npm start      # Start production server
```

### Frontend
```bash
cd frontend
npm run dev    # Start development server
npm run build  # Build for production
npm run preview # Preview production build
```

## Features

- ✅ User authentication (JWT)
- ✅ Client management
- ✅ Deal pipeline management
- ✅ Task management
- ✅ Notes and activities tracking
- ✅ Dashboard with statistics
- ✅ Responsive design
- ✅ Dark mode support

## Troubleshooting

### Backend won't start
- Check if port 4000 is available
- Ensure `.env` file exists in the backend directory
- Verify database directory exists: `backend/data/`

### Frontend can't connect to backend
- Ensure backend is running on port 4000
- Check CORS_ORIGIN in backend `.env` matches frontend URL
- Verify `VITE_API_URL` in frontend if using custom configuration

### Database issues
- Delete `backend/data/crm.sqlite` and restart the server to reinitialize
- Check file permissions on the data directory

## License

ISC

