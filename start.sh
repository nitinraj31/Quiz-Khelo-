#!/bin/bash

echo "========================================"
echo "   Khelo Quiz - Interactive Platform"
echo "========================================"
echo ""
echo "Starting Khelo Quiz..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed!"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "ERROR: npm is not installed!"
    echo "Please install npm with Node.js"
    exit 1
fi

echo "Installing dependencies..."
npm install

echo ""
echo "Starting the server..."
echo ""
echo "The application will be available at:"
echo "- Frontend: http://localhost:3000"
echo "- Backend API: http://localhost:5000"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Start the development server
npm run dev
