# HireGenie

> **Your AI-Powered Career Intelligence Platform**

HireGenie is a premium, production-grade career platform designed to provide data-backed intelligence for job seekers. From resume parsing to actionable growth roadmaps, HireGenie helps you navigate your career journey with confidence.

---

## ✨ Key Features

- **🚀 Career Dashboard**: A high-end, centralized overview of your hiring readiness and progress.
- **🧠 Intelligence Platform**: Deep-dive analysis of your profile against industry standards.
- **📊 Skill Gap Analysis**: Detailed breakdown of missing skills with personalized learning paths.
- **🏢 Company Intelligence**: Insights into target companies, their culture, and hiring patterns.
- **🤝 Referral Network**: Tools to manage and track professional referrals effectively.
- **🗺️ Growth Roadmap**: Step-by-step actionable plans to reach your next career milestone.
- **📝 JD Rewriter**: Optimize your resume for specific job descriptions using AI.
- **🎤 Mock Interviews**: Practice with AI-driven interview scenarios tailored to your target roles.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: [React](https://reactjs.org/) with [Vite](https://vitejs.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: Vanilla CSS (High-end, premium UI)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Icons**: [Lucide React](https://lucide.dev/)

### Backend
- **Runtime**: [Node.js](https://nodejs.org/)
- **Database ORM**: [Prisma](https://www.prisma.io/)
- **API**: Express / Node.js
- **Intelligence**: AI-driven analysis pipeline

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm or yarn
- A PostgreSQL database (for Prisma)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Soumyaaaaaaaaaaa/hiregenie.git
   cd hiregenie
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Environment Setup**
   Copy the example environment files and fill in your credentials:
   ```bash
   cp frontend/.env.example frontend/.env
   cp backend/.env.example backend/.env
   ```

4. **Database Migration**
   ```bash
   cd backend
   npx prisma migrate dev
   ```

5. **Run Development Server**
   ```bash
   npm run dev
   ```

---

## 📁 Project Structure

```text
hiregenie/
├── frontend/             # React + Vite application
│   ├── src/components/   # UI Components (Dashboard, Intelligence, etc.)
│   ├── src/pages/        # Application Pages
│   └── src/store/        # State management
├── backend/              # Node.js + Prisma backend
│   ├── prisma/           # Database schema and migrations
│   └── src/              # API and logic
├── scripts/              # Automation and utility scripts
└── package.json          # Monorepo configuration
```

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<p align="center">Made with ❤️ by the HireGenie Team</p>
