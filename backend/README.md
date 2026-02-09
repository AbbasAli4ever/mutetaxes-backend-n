# MuteTaxes Backend

A Node.js/Express backend application with PostgreSQL database using Prisma ORM.

## Prerequisites

- Node.js (v18 or higher)
- Docker and Docker Compose
- npm

## Quick Start

### 1. Install Dependencies

```bash
cd backend

npm install
```

### 2. Start the Database

```bash
docker-compose up -d
```

This will start a PostgreSQL database on port `6543`.

### 3. Set Up Database Schema

```bash
# Generate Prisma client
npm run prisma:generate

# Push schema to database
npm run prisma:push

# Seed the database with initial data
npm run prisma:seed
```

### 4. Start the Development Server

```bash
npm run dev
```

The API server will start on `http://localhost:3000`

## Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build the TypeScript code
- `npm start` - Start the production server
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:push` - Push schema changes to database
- `npm run prisma:seed` - Seed database with initial data
- `npm run studio` - Open Prisma Studio to manage database

## API Endpoints

- `GET /` - Health check endpoint
- `GET /permissions` - Get all permissions (for testing)

## Database Management

### Prisma Studio

To open a visual database manager:

```bash
cd backend
npx prisma studio
```

This will open Prisma Studio at `http://localhost:5555`

### Environment Variables

The application uses these environment variables (defined in `.env`):

- `DATABASE_URL` - PostgreSQL connection string
- `PORT` - Server port (default: 3000)

## Project Structure

```
backend/
├── src/
│   └── server.ts          # Main Express server
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.ts           # Database seeding script
├── docker-compose.yml     # Database container setup
├── Dockerfile             # Application container
└── package.json          # Dependencies and scripts
```

## Development Workflow

1. Make changes to your code
2. The development server will automatically restart
3. Use Prisma Studio to inspect database changes
4. Run tests and verify functionality

## Troubleshooting

### Port Conflicts

If you get "EADDRINUSE" errors:

```bash
# Check what's running on port 3000
netstat -ano | findstr :3000

# Kill the process (replace PID with actual process ID)
Stop-Process -Id <PID> -Force
```

### Database Connection Issues

Make sure Docker containers are running:

```bash
docker-compose ps
```

If containers aren't running:

```bash
docker-compose down
docker-compose up -d
```