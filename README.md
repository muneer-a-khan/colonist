# Catan Clone - 6-8 Player Support

A browser-based Catan game that supports 6-8 players (unlike colonist.io which only supports 4).

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database**: PostgreSQL (Supabase)
- **ORM**: Prisma
- **Styling**: Tailwind CSS 4

## Getting Started

### 1. Clone and Install

```bash
npm install
```

### 2. Set Up Database

1. Create a free Supabase project at [supabase.com](https://supabase.com)
2. Go to Project Settings → Database → Connection string
3. Copy the connection string and create a `.env` file:

```env
DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres"
```

### 3. Initialize Database

```bash
# Push schema to database
npm run db:push

# Generate Prisma client
npm run db:generate
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run db:push` | Push schema changes to database |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:migrate` | Run database migrations |
| `npm run db:studio` | Open Prisma Studio (database GUI) |

## Project Structure

```
src/
├── app/
│   ├── lobby/          # Game lobby page
│   ├── profile/        # User profile page
│   ├── layout.tsx      # Root layout with sidebar
│   └── page.tsx        # Redirects to /lobby
├── components/
│   ├── Header.tsx      # Page header component
│   └── Sidebar.tsx     # Navigation sidebar
└── lib/
    └── prisma.ts       # Prisma client singleton
```

## Color Scheme

The app uses a dark strategy theme optimized for long gaming sessions:

- **Background**: Deep Slate (#1F2933)
- **Cards**: Dark Gray (#374151)
- **Primary**: Sky Blue (#38BDF8)
- **Success**: Green (#22C55E)

### Player Colors (6-8 Players)

| Player | Color | Hex |
|--------|-------|-----|
| 1 | Red | #E11D48 |
| 2 | Blue | #2563EB |
| 3 | Green | #16A34A |
| 4 | Yellow | #F59E0B |
| 5 | Purple | #7C3AED |
| 6 | Cyan | #06B6D4 |
| 7 | Orange | #EA580C |
| 8 | Pink | #EC4899 |

## Features

- ✅ Profile page with stats
- ✅ Lobby with room list
- ✅ 6-8 player support
- ✅ Dark theme UI
- 🔜 Real-time multiplayer
- 🔜 Game board
- 🔜 Trading system
- 🔜 Development cards
