
# SchoolBus Pro - School Bus Management System.

A comprehensive, modern school bus management system built with React, TypeScript, and TailwindCSS. This application provides a complete solution for managing students, routes, buses, payments, and generating detailed reports.

## 🌟 Features

### Core Modules
- **Dashboard** - Overview with key statistics and recent activities
- **Student Management** - Add, edit, and manage student profiles with route assignments
- **Route Management** - Configure bus routes with pricing and stops
- **Bus Management** - Track buses, drivers, and maintenance schedules
- **Payment Tracking** - Record and monitor payment transactions
- **Reports** - Generate comprehensive reports and export data

### Key Capabilities
- **Automatic Fee Calculation** - Route fees automatically populated when assigned
- **Real-time Balance Updates** - Payment processing updates student balances instantly
- **Role-based Access** - Different views for admins, parents, and students
- **Advanced Filtering** - Search and filter across all data tables
- **Export Functionality** - Download CSV reports for students, payments, and financial summaries
- **Responsive Design** - Works seamlessly on desktop, tablet, and mobile devices

## 🎨 Design System

Built with a Claude-inspired color palette featuring:
- **Primary Colors**: Soft blues and professional grays
- **Accent Colors**: Muted purples and clean whites
- **Status Colors**: Success greens, warning ambers, and danger reds
- **Typography**: Clean, readable fonts with proper hierarchy
- **Components**: Modern, accessible UI components with subtle animations

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd schoolbus-pro
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:8080`

## 📱 Usage Guide

### Admin Dashboard
- View key statistics and recent activities
- Quick access to all management modules
- Monitor pending payments and overdue accounts

### Student Management
1. Click "Add Student" to create new student profiles
2. Assign routes to automatically calculate monthly fees
3. Edit student information and route assignments
4. View payment history and outstanding balances

### Route Management
1. Create new routes with start/end points
2. Set monthly fees and add intermediate stops
3. Manage route status (active/inactive)
4. Track distance and capacity

### Bus Management
1. Add buses with driver information
2. Assign routes to buses
3. Track maintenance schedules and status
4. Monitor bus capacity and utilization

### Payment Processing
1. Record new payments for students
2. View payment history and transaction details
3. Filter payments by date, method, or status
4. Automatic balance updates

### Reports & Analytics
1. Generate student reports with route and payment details
2. Export payment transaction reports
3. View financial summaries and collection rates
4. Download data in CSV format

## 🛠️ Technical Architecture

### Frontend Stack
- **React 18** - Modern functional components with hooks
- **TypeScript** - Type-safe development
- **TailwindCSS** - Utility-first styling
- **React Router** - Client-side routing
- **Lucide React** - Icon library
- **React Context** - State management

### Project Structure
```
src/
├── components/          # Reusable UI components
│   ├── Forms/          # Form components
│   ├── Layout/         # Layout components
│   └── UI/             # Base UI components
├── context/            # React Context providers
├── data/               # Mock data and types
├── pages/              # Page components
├── types/              # TypeScript definitions
└── lib/                # Utility functions
```

### State Management
- **AppContext** - Global application state
- **Mock Data** - Development data for students, routes, buses, and payments
- **Local Storage** - Persistent data storage (can be replaced with API calls)

## 🔧 Customization

### Adding New Features
1. Define new types in `src/types/index.ts`
2. Add mock data in `src/data/mockData.ts`
3. Create new pages in `src/pages/`
4. Add routing in `src/App.tsx`
5. Update navigation in `src/components/Layout/Sidebar.tsx`

### Styling Customization
- Modify colors in `tailwind.config.ts`
- Update design tokens in `src/index.css`
- Create new component styles in respective component files

### Backend Integration
Replace mock data with API calls:
1. Create API service functions
2. Update Context providers to use API calls
3. Add loading states and error handling
4. Implement authentication if needed

## 📊 Sample Data

The application comes with comprehensive sample data:
- **3 Routes** with different pricing and stops
- **4 Students** with various payment statuses
- **3 Buses** with different maintenance states
- **6 Payment Transactions** across different methods
- **Admin User** with full access permissions

## 🌐 Deployment

### Development
```bash
npm run dev
```

### Production Build
```bash
npm run build
```

### Deployment Options
- **Vercel** - Recommended for React applications
- **Netlify** - Great for static site deployment
- **AWS S3** - For custom hosting solutions

## 🔒 Security Considerations

### Current Implementation
- Client-side routing and state management
- Mock data for development purposes
- Basic role-based UI restrictions

### Production Recommendations
- Implement proper authentication (JWT, OAuth)
- Add API security with rate limiting
- Encrypt sensitive data
- Add HTTPS and security headers
- Implement proper session management

## 🧪 Testing

### Running Tests
```bash
npm run test
```

### Test Coverage
- Component unit tests
- Integration tests for forms
- E2E tests for critical user flows

## 📈 Performance Optimization

- **Code Splitting** - Lazy loading for routes
- **Memoization** - React.memo for expensive components
- **Virtual Scrolling** - For large data tables
- **Image Optimization** - Compressed assets
- **Bundle Analysis** - Monitor bundle size

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the code comments for implementation details

## 🎯 Roadmap

### Phase 1 (Current)
- ✅ Core CRUD operations
- ✅ Payment tracking
- ✅ Report generation
- ✅ Responsive design

### Phase 2 (Future)
- 🔄 Backend API integration
- 🔄 Real-time notifications
- 🔄 Mobile app development
- 🔄 Advanced analytics

### Phase 3 (Long-term)
- 🔄 GPS tracking integration
- 🔄 Parent mobile app
- 🔄 Automated billing
- 🔄 Multi-school support

---

Built with ❤️ using modern web technologies. Ready for production deployment and easy to customize for specific requirements.
