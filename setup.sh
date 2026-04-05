#!/bin/bash

# Taskboard Setup Script
# This script sets up the development environment

set -e

echo "🚀 Setting up Taskboard..."

# Check prerequisites
echo "✓ Checking prerequisites..."
command -v node >/dev/null 2>&1 || { echo "Node.js is required"; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "pnpm is required"; exit 1; }
command -v psql >/dev/null 2>&1 || { echo "PostgreSQL is required"; exit 1; }

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Create .env.local if it doesn't exist
if [ ! -f .env.local ]; then
  echo "📝 Creating .env.local..."
  cp .env.example .env.local
  echo "⚠️  Please edit .env.local with your database URL and JWT secret"
  read -p "Press enter to continue after editing .env.local..."
fi

# Build packages
echo "🔨 Building packages..."
pnpm run build

# Database setup
read -p "Do you want to set up the database now? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  read -p "Enter database name (default: taskboard): " db_name
  db_name=${db_name:-taskboard}
  
  echo "Creating database: $db_name"
  createdb "$db_name" || echo "Database $db_name already exists"
  
  echo "Running migrations..."
  psql "$db_name" < apps/api/src/database/migrations/001_init.sql
  echo "✅ Database setup complete"
fi

echo ""
echo "✨ Setup complete! Run 'pnpm run dev' to start development."
