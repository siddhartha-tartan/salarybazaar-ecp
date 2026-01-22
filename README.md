# SalaryBazaar – Employee Connect Pro (ECP)

A corporate-branded, unified digital hub where employees can access **salary accounts**, **mutual funds**, **NPS**, and **insurance** seamlessly within their work ecosystem.

## Overview

This platform provides:
- **AI-Centric Experience**: FinAgent (AI Financial Agent) for guided journeys
- **Employee Portal**: Dashboard, Orders, and FinAgent
- **HR Portal**: Overview, Employees, Benefits (with a gated onboarding flow for “New corporate HR”)
- **Product focus**: Salary Account, Mutual Funds, NPS, Insurance (no loans/credit cards)

## Getting Started

```bash
npm install
npm run dev
```

The app will start on `http://localhost:5173` by default.

## URLs

- **Employee portal login**: `/employee/login`
- **Employee dashboard**: `/employee/dashboard`
- **HR portal login**: `/hr/login`
- **HR portal overview**: `/hr/overview`

## Pages & Navigation

### Employee
- **Login**: Mobile OTP authentication
- **Dashboard**: Financial health, recommended offers, journeys, marketplace
- **Orders**: Active products and request tracking (Salary Account / SIP / NPS / Insurance)
- **FinAgent**: Guided journeys (Salary Account, SIP, NPS, Insurance)

### HR
- **Existing corporate HR**: Access Overview, Employees, Benefits
- **New corporate HR**: Must complete onboarding (re-uses corporate onboarding agent flow) before other tabs unlock

## Design System

- **Framework**: React + TypeScript + Vite
- **Styling**: Tailwind CSS + shadcn/ui
- **Font**: Plus Jakarta Sans
- **Theme**: SalaryBazaar branding
- **Components**: shadcn/ui (Button, Card, Badge, Input, etc.)

## 📂 Project Structure

```
src/
├── components/
│   ├── Login.tsx                 # Login page
│   ├── Dashboard.tsx             # Employee dashboard
│   ├── Orders.tsx                # My Orders page
│   ├── HR.tsx                    # HR Portal
│   ├── ui/                       # shadcn/ui components
│   └── dashboard/                # Dashboard components
├── App.tsx                       # Main app router
├── index.css                     # Global styles + HDFC theme
└── main.tsx                      # Entry point
```

## Documentation

See `PROJECT_DIRECTIONS.md` for comprehensive documentation including:
- Architecture and design philosophy
- Component structure
- User flows
- Mock data
- Development guidelines

## Tech Stack

- **React 18** with TypeScript
- **Vite** for fast development
- **Tailwind CSS** for styling
- **shadcn/ui** for UI components
- **React Hooks** for state management

## Key Features

### FinAgent (AI Agent)
- Smart pre-configured actions
- Step-by-step thinking visualization
- Personalized responses based on employee profile
- Natural language interface

### Product Focus
- Salary account onboarding and upgrade
- Mutual fund SIP journeys
- NPS enrollment flows
- Insurance checkups and enrollment

### HR Management
- Employee directory
- Benefits administration
- Corporate onboarding gate for new HR

## Future Enhancements

- Real API integration
- Document upload & verification
- Real HRMS sync
- Mobile app

---
**Powered by SalaryBazaar**
