# ClassTrack - Student Homework & Progress Tracker

## Overview

ClassTrack is a web application for teachers to organize and track student homework assignments and progress. It provides a dashboard with statistics, student management, assignment tracking, and individual student progress views. The app uses a modern React frontend with an Express backend, designed for educational use cases.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **Build Tool**: Vite with HMR support

The frontend follows a page-based structure with reusable components. Key pages include Dashboard, Students list, Student detail view, and Assignments management.

### Backend Architecture
- **Framework**: Express.js 5 on Node.js
- **Language**: TypeScript with ES Modules
- **API Pattern**: RESTful JSON APIs under `/api/*` prefix
- **Storage**: Abstracted storage interface (`IStorage`) with in-memory implementation (`MemStorage`)

The server uses a clean separation between routes, storage logic, and static file serving. In development, Vite middleware handles the frontend; in production, built static files are served.

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` (shared between client and server)
- **Validation**: Zod schemas generated from Drizzle schemas via drizzle-zod
- **Database Migrations**: Drizzle Kit with migrations output to `./migrations`

The schema defines four main entities:
- `users` - Authentication (not fully implemented yet)
- `students` - Student records with name, email, grade, notes
- `assignments` - Homework assignments with title, subject, due date, max points
- `studentAssignments` - Junction table tracking student progress on assignments (status, grade)

### Build System
- **Development**: `tsx` for TypeScript execution with Vite dev server
- **Production Build**: Custom build script using esbuild for server bundling and Vite for client
- **Output**: Server bundles to `dist/index.cjs`, client to `dist/public`

## External Dependencies

### Storage
- **In-Memory Storage**: Currently using in-memory storage (MemStorage class) for development
- **PostgreSQL Ready**: Schema defined with Drizzle ORM, can be migrated to PostgreSQL when needed

### Key Runtime Dependencies
- **drizzle-orm / drizzle-kit**: Database ORM and migrations
- **express**: Web server framework
- **@tanstack/react-query**: Data fetching and caching
- **zod**: Schema validation
- **date-fns**: Date manipulation utilities
- **react-hook-form**: Form state management

### UI Framework
- **Radix UI**: Accessible component primitives (dialogs, dropdowns, forms, etc.)
- **Tailwind CSS**: Utility-first styling
- **class-variance-authority**: Component variant management
- **lucide-react**: Icon library

### Development Tools
- **Vite**: Frontend bundler with React plugin
- **esbuild**: Server bundling for production
- **TypeScript**: Type checking across the stack