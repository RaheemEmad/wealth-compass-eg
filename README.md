# 💰 Wealth Compass EG

A modern, full-stack financial management application built with cutting-edge technologies for Egyptian users.

---

## 📋 Overview

**Wealth Compass EG** is a comprehensive wealth and financial management platform designed to help users track, analyze, and optimize their financial portfolio. Built with a modern tech stack, it offers an intuitive interface for managing investments, monitoring wealth growth, and making informed financial decisions.

---

## ✨ Features

### 💼 Portfolio Management
- **Investment Tracking** - Monitor your investments across multiple asset classes
- **Asset Allocation** - Visualize and manage your portfolio distribution
- **Performance Analytics** - Real-time performance metrics and historical analysis
- **Diversification Tools** - Optimize your portfolio allocation

### 📊 Financial Analytics
- **Interactive Charts & Graphs** - Powered by Recharts for beautiful data visualization
- **Financial Metrics** - Key performance indicators and financial health score
- **Trend Analysis** - Historical data trends and forecasting
- **Report Generation** - Exportable financial reports

### 👤 User Management
- **Secure Authentication** - Built-in user authentication via Supabase
- **Profile Management** - Personalized user profiles and preferences
- **Account Settings** - Granular control over account configurations
- **Multi-device Sync** - Seamless experience across devices

### 🎨 User Experience
- **Modern UI/UX** - Beautiful, responsive design using Tailwind CSS
- **Accessible Components** - Full Radix UI component library for accessibility
- **Dark Mode Support** - Eye-friendly dark theme option
- **Command Palette** - Quick access to features via keyboard shortcuts
- **Real-time Updates** - Instant data synchronization with React Query

---

## 🚀 Technology Stack

### Frontend
- **React 19.2** - Latest React with improved performance
- **TypeScript** - Full type safety across the codebase
- **TanStack Router** - Modern, type-safe routing
- **TanStack Start** - Full-stack framework for seamless SSR
- **Tailwind CSS 4.2** - Utility-first styling
- **Radix UI** - Comprehensive accessible component library
  - Dialog, Accordion, Tabs, Select, Dropdown Menu, and 20+ more components
- **Recharts** - Composable charting library for financial data visualization
- **React Hook Form** - Efficient form handling with validation
- **Zod** - TypeScript-first schema validation

### Backend & Database
- **Supabase** - Open-source Firebase alternative with PostgreSQL
- **PostgreSQL** - Robust relational database (1.7% of codebase)
- **Server-Side Rendering** - Full SSR support via TanStack Start

### Development Tools
- **Vite** - Lightning-fast build tool
- **ESLint** - Code quality enforcement
- **Prettier** - Automatic code formatting
- **TypeScript** - Static type checking

---

## 📦 Installation

### Prerequisites
- **Node.js** 18.0 or higher
- **npm** or **yarn**
- **Supabase** account (for backend services)

### Setup

```bash
# Clone the repository
git clone https://github.com/RaheemEmad/wealth-compass-eg.git
cd wealth-compass-eg

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env.local
# Update .env.local with your Supabase credentials

# Start development server
npm run dev
```

---

## 🛠️ Development

### Available Scripts

```bash
# Start development server (includes hot reload)
npm run dev

# Build for production
npm run build

# Build in development mode
npm run build:dev

# Preview production build locally
npm run preview

# Lint code
npm run lint

# Format code with Prettier
npm run format
```

## 🚀 Production deployment

This full-stack app uses TanStack Start server functions and deploys to Cloudflare Workers; GitHub Pages cannot run those server functions.

The `Deploy to Cloudflare Workers` GitHub Actions workflow deploys on pushes to `main` or when manually triggered. Add these repository Actions secrets before running it:

- `CLOUDFLARE_API_TOKEN` — a Cloudflare API token with permission to deploy Workers
- `CLOUDFLARE_ACCOUNT_ID` — the Cloudflare account ID

After the first deployment, configure these Worker runtime variables in Cloudflare's dashboard under **Workers & Pages → Settings → Variables and Secrets**:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

The browser-side `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` values are read at build time from the environment. Never expose a Supabase service-role key through a `VITE_` variable or client-side code.

---

## 📁 Project Structure

```
wealth-compass-eg/
├── src/
│   ├── routes/              # TanStack Router page components
│   ├── components/          # Reusable React components
│   ├── lib/                 # Utility functions and helpers
│   ├── server.ts            # SSR entry point
│   └── root.tsx             # Root layout component
├── package.json             # Dependencies and scripts
├── vite.config.ts          # Vite configuration
├── tsconfig.json           # TypeScript configuration
└── README.md               # This file
```

---

## 🎯 Key Components

### UI Components
- Form inputs with React Hook Form integration
- Accessible modals and dialogs
- Data tables and sorting
- Navigation menus and dropdowns
- Progress indicators and sliders
- Toast notifications (via Sonner)

### Data Management
- **React Query** - Server state management with caching
- **Zod** - Runtime schema validation
- **React Hook Form** - Client-side form state

### Styling
- **Tailwind CSS** - Utility-first CSS framework
- **Tailwind Merge** - Smart class merging
- **Class Variance Authority** - Component variant management
- **Custom animations** - Smooth transitions and effects

---

## 🔒 Security

- Type-safe database queries with TypeScript
- Input validation via Zod schemas
- Secure authentication with Supabase
- Server-side rendering for enhanced security
- CORS configuration and API protection

---

## 📊 Code Quality Metrics

- **Language Composition:**
  - TypeScript: 96.9%
  - PLpgSQL: 1.7%
  - CSS: 1.1%
  - JavaScript: 0.3%

---

## 🌐 Browser Support

- Chrome/Edge (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)
- Mobile browsers (iOS Safari, Chrome Mobile)

---

## 📝 Environment Variables

Create a `.env.local` file with the following:

```env
# Supabase
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# API Configuration
VITE_API_BASE_URL=http://localhost:3000
```

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Create a feature branch (`git checkout -b feature/amazing-feature`)
2. Commit changes with clear messages (`git commit -m 'Add amazing feature'`)
3. Push to branch (`git push origin feature/amazing-feature`)
4. Open a Pull Request

---

## 📄 License

This project is open source and available under the MIT License.

---

## 💬 Support

For questions, issues, or suggestions, please open an issue on GitHub or contact the maintainer.

---

## 🎉 Acknowledgments

- Built with [TanStack](https://tanstack.com) ecosystem
- UI components from [Radix UI](https://www.radix-ui.com)
- Styling with [Tailwind CSS](https://tailwindcss.com)
- Backend services by [Supabase](https://supabase.com)
- Lovable AI-assisted development

---

**Last Updated:** July 2026

Made with ❤️ by [RaheemEmad](https://github.com/RaheemEmad)
