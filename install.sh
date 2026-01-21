#!/bin/bash

# ICICI Test Platform - Quick Start Installation Script

echo "🚀 ICICI Test Case Generation Platform - Installation"
echo "======================================================"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check prerequisites
echo "📋 Checking prerequisites..."

# Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js not found. Please install Node.js 18+${NC}"
    exit 1
else
    echo -e "${GREEN}✅ Node.js found: $(node --version)${NC}"
fi

# npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm not found${NC}"
    exit 1
else
    echo -e "${GREEN}✅ npm found: $(npm --version)${NC}"
fi

# PostgreSQL
if ! command -v psql &> /dev/null; then
    echo -e "${YELLOW}⚠️  PostgreSQL not found. Please install PostgreSQL 14+${NC}"
else
    echo -e "${GREEN}✅ PostgreSQL found${NC}"
fi

echo ""
echo "📦 Installing Backend Dependencies..."
cd backend
npm install

echo ""
echo "📝 Setting up Backend Environment..."
if [ ! -f .env ]; then
    cp .env.example .env
    echo -e "${YELLOW}⚠️  Please edit backend/.env with your credentials${NC}"
else
    echo -e "${GREEN}✅ .env already exists${NC}"
fi

echo ""
echo "📦 Installing Frontend Dependencies..."
cd ../frontend
npm install

echo ""
echo "📝 Setting up Frontend Environment..."
if [ ! -f .env ]; then
    cp .env.example .env
    echo -e "${GREEN}✅ Frontend .env created${NC}"
else
    echo -e "${GREEN}✅ .env already exists${NC}"
fi

cd ..

echo ""
echo "✅ Installation Complete!"
echo ""
echo "📋 Next Steps:"
echo "1. Edit backend/.env with your credentials:"
echo "   - DATABASE_URL (PostgreSQL connection)"
echo "   - JWT_SECRET (random secret key)"
echo "   - CLAUDE_API_KEY (from Anthropic)"
echo "   - PINECONE_API_KEY (from Pinecone)"
echo ""
echo "2. Create PostgreSQL database:"
echo "   createdb icici_test_platform"
echo ""
echo "3. Run database migrations:"
echo "   cd backend && npm run migrate"
echo ""
echo "4. Start the backend server:"
echo "   cd backend && npm run dev"
echo ""
echo "5. In a new terminal, start the frontend:"
echo "   cd frontend && npm start"
echo ""
echo "6. Login with: admin@uncia.ai / Admin@123"
echo ""
echo "📚 For detailed instructions, see:"
echo "   - README.md"
echo "   - COMPLETE_PROJECT_GUIDE.md"
echo "   - PROJECT_SETUP_GUIDE.md"
echo ""
echo "🎉 Happy Testing!"
