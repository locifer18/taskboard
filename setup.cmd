@echo off
REM Taskboard Setup Script for Windows
REM This script sets up the development environment

echo.
echo 🚀 Setting up Taskboard...
echo.

REM Check Node.js
where node >nul 2>nul
if errorlevel 1 (
    echo ❌ Node.js is required
    exit /b 1
)

REM Check pnpm
where pnpm >nul 2>nul
if errorlevel 1 (
    echo ❌ pnpm is required
    exit /b 1
)

REM Check PostgreSQL
where psql >nul 2>nul
if errorlevel 1 (
    echo ⚠️  PostgreSQL psql command not found. Make sure it's in PATH.
)

REM Install dependencies
echo.
echo 📦 Installing dependencies...
call pnpm install
if errorlevel 1 exit /b 1

REM Create .env.local
if not exist .env.local (
    echo.
    echo 📝 Creating .env.local...
    copy .env.example .env.local
    echo ⚠️  Please edit .env.local with your database URL and JWT secret
    pause
)

REM Build packages
echo.
echo 🔨 Building packages...
call pnpm run build
if errorlevel 1 exit /b 1

echo.
echo ✨ Setup complete!
echo.
echo 📖 Next steps:
echo    1. Edit .env.local with your database credentials
echo    2. Create PostgreSQL database: createdb taskboard
echo    3. Run migrations: psql taskboard -f apps/api/src/database/migrations/001_init.sql
echo    4. Start development: pnpm run dev
echo.
pause
