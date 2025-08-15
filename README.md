# 🚛 TrackWise - Smart Delivery & Logistics Dashboard

**Smarter Routes, On-Time Deliveries, Better Decisions**

A comprehensive fleet management and delivery optimization platform for Green Wells Energies, providing real-time GPS tracking, route optimization, predictive maintenance, and advanced analytics.

## 🌟 **Recent Updates & Improvements**

### ✅ **Enhanced User Interface**
- **Dark Mode Support**: Full dark/light theme toggle with proper color adaptation
- **Responsive Design**: Mobile-first approach with custom breakpoints (xs: 475px)
- **Improved Typography**: Theme-aware text colors that adapt to dark/light modes
- **Enhanced Navigation**: Collapsible sidebar with role-based access control

### ✅ **Notification System**
- **Real-time Notifications**: Interactive dropdown with unread count badges
- **Multiple Notification Types**: Success, warning, error, and info notifications
- **Smart Management**: Mark as read, delete, and mark all as read functionality
- **Time-based Display**: "Time ago" formatting for better UX

### ✅ **Rich Dashboard Content**
- **Fleet Overview**: Interactive fleet map preview, recent activities, and performance metrics
- **Analytics Dashboard**: Performance metrics, top performers, and AI-powered insights
- **Reports Center**: Report generator preview, recent reports, and available templates
- **Settings Hub**: System status, quick settings, and maintenance tasks

### ✅ **Traccar Data Expansion**
- **Enhanced Vehicle Data**: Real-time telemetry (speed, fuel, battery, engine status)
- **Driver Behavior Analysis**: Harsh braking, acceleration, and cornering detection
- **Trip Information**: Distance tracking, idle time, and zone-based monitoring
- **Advanced Map Visualization**: Dynamic vehicle icons with status indicators

## 🎯 **Problem Statement**

Green Wells Energies' delivery network for LPG and other energy products faces key challenges:
- **Inefficient routing** causing delays and higher fuel costs
- **No real-time visibility** of fleet and cylinder locations
- **Reactive maintenance** instead of predictive care for delivery vehicles
- **Limited operational insights** for data-driven decision-making

## 🚀 **Solution Overview**

TrackWise is a web-based smart logistics dashboard that provides:
- **Real-time fleet and cylinder tracking** for full visibility
- **Route optimization** for faster and more cost-efficient deliveries
- **Predictive maintenance alerts** powered by machine learning
- **Actionable analytics** to improve performance and service quality

## ✨ **Key Features**

### 🗺️ **Real-Time GPS Tracking**
- Interactive map showing all delivery vehicles and LPG cylinders
- Status indicators: En Route, Delivered, Idle, Under Maintenance
- Powered by Traccar GPS tracking API
- Real-time location updates with 5-second refresh intervals

### 🛣️ **Route Optimization & Efficiency**
- AI-powered route suggestions considering traffic and delivery priorities
- Compares planned vs. actual routes for accountability
- Calculates fuel usage and estimated savings
- Driver behavior scoring and safety monitoring

### 🔧 **Predictive Maintenance Alerts**
- ML model trained on historical trip data, mileage logs, and fuel consumption
- Early maintenance scheduling alerts to prevent costly delays
- Vehicle health monitoring with real-time status updates
- Maintenance history tracking and scheduling

### 📊 **Delivery Performance Analytics**
- KPIs dashboard: deliveries per day, on-time percentage, late deliveries
- Heatmaps of high-demand zones
- Exportable reports for management review
- Real-time performance metrics and trends

### 👥 **Role-Based Access Control**
- **Admin**: Manage fleets, drivers, delivery assignments, system settings
- **Manager**: Access summarized analytics and fleet performance
- **Driver**: View assigned deliveries, update delivery status, report issues

## 🛠️ **Tech Stack**

### **Frontend**
- **React.js** + **TypeScript** for type-safe development
- **Vite** for fast development and building
- **TailwindCSS** for utility-first styling
- **shadcn/ui** for beautiful, accessible components
- **Leaflet.js** for interactive maps
- **React Router DOM** for navigation
- **React Query** for server state management
- **Context API** for global state (Auth, Notifications)
- **Axios** for HTTP requests
- **Lucide React** for consistent icons
- **Recharts** for data visualization

### **Backend**
- **Node.js** + **Express.js** + **TypeScript**
- **MySQL 8.0+** for relational data storage
- **JWT** (jsonwebtoken) for authentication
- **bcrypt** for password hashing
- **Socket.io** for real-time communication
- **Winston** for comprehensive logging
- **Nodemailer** for email notifications
- **Joi** for request validation
- **Express-rate-limit** for API protection
- **Helmet** for security headers
- **Traccar GPS tracking API** integration

### **Deployment**
- **Frontend**: Netlify/Vercel
- **Backend**: Render/Heroku
- **Database**: MySQL cloud hosting

## 📁 **Project Structure**

```
TRACKWISE DASHBOARD/
├── src/                          # Frontend source code
│   ├── components/               # Reusable UI components
│   │   ├── auth/                # Authentication components
│   │   ├── dashboard/           # Dashboard-specific components
│   │   ├── map/                 # Map and tracking components
│   │   └── ui/                  # Base UI components (shadcn/ui)
│   ├── contexts/                # React contexts
│   │   ├── AuthContext.tsx      # Authentication state management
│   │   └── NotificationContext.tsx # Notification system
│   ├── pages/                   # Main application pages
│   ├── services/                # API service functions
│   └── lib/                     # Utility functions
├── backend/                      # Backend source code
│   ├── src/
│   │   ├── controllers/         # API route handlers
│   │   ├── middleware/          # Express middleware
│   │   ├── routes/              # API route definitions
│   │   ├── services/            # Business logic
│   │   ├── utils/               # Utility functions
│   │   ├── database/            # Database configuration
│   │   ├── types/               # TypeScript type definitions
│   │   └── config/              # Configuration files
│   └── database/                # SQL migrations and seed data
├── traccar/                     # Traccar GPS server setup
├── SETUP_GUIDE.md              # Comprehensive setup guide
├── TRACCAR_SETUP.md            # Traccar integration guide
├── MAPPING_SETUP.md            # Map configuration guide
└── TRACCAR_DATA_EXPANSION_GUIDE.md # Traccar data expansion guide
```

## 🚀 **Quick Start**

### **Prerequisites**
- Node.js 18+ and npm
- MySQL 8.0+
- Git

### **Frontend Setup**
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

### **Backend Setup**
```bash
cd backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your database and API credentials

# Run database migrations
npm run setup-db

# Start development server
npm run dev
```

### **Environment Variables**

#### **Frontend (.env)**
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_APP_NAME=TrackWise
```

#### **Backend (.env)**
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_username
DB_PASSWORD=your_password
DB_NAME=trackwise_db

# JWT Configuration
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=24h

# Traccar API Configuration
TRACCAR_API_URL=http://localhost:8082
TRACCAR_API_USERNAME=admin
TRACCAR_API_PASSWORD=admin

# Email Configuration (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

## 📊 **Features Overview**

### **Dashboard Enhancements**
- **Quick Stats Cards**: Active vehicles, total distance, average speed, issues
- **Interactive Tabs**: Fleet, Analytics, Reports, Settings with rich content
- **Real-time Updates**: Live data refresh every 5 seconds
- **Responsive Layout**: Optimized for desktop, tablet, and mobile

### **Fleet Management**
- **Vehicle Tracking**: Real-time GPS coordinates and status
- **Driver Information**: Driver assignment and contact details
- **Maintenance Alerts**: Predictive maintenance scheduling
- **Fuel Monitoring**: Real-time fuel level tracking
- **Performance Metrics**: Driver safety scores and efficiency ratings

### **Analytics & Reporting**
- **Performance Dashboards**: Revenue growth, cost reduction, customer satisfaction
- **Top Performers**: Best performing vehicles and drivers
- **AI Insights**: Route optimization success, fuel efficiency improvements
- **Custom Reports**: PDF, Excel, and CSV export options
- **Scheduled Reports**: Automated report generation

### **Notification System**
- **Real-time Alerts**: Vehicle maintenance, delivery completions, fuel alerts
- **Interactive Interface**: Click to mark as read, delete notifications
- **Type-based Icons**: Visual indicators for different notification types
- **Time Tracking**: "Time ago" display for better context

## 🔧 **Recent Technical Improvements**

### **Code Quality**
- **TypeScript Implementation**: Full type safety across the application
- **Error Handling**: Comprehensive error boundaries and user feedback
- **Performance Optimization**: Lazy loading, memoization, and efficient re-renders
- **Code Organization**: Modular architecture with clear separation of concerns

### **Security Enhancements**
- **JWT Authentication**: Secure token-based authentication
- **Role-based Access**: Granular permissions for different user roles
- **Input Validation**: Server-side validation using Joi
- **Rate Limiting**: API protection against abuse
- **Security Headers**: Helmet.js for enhanced security

### **User Experience**
- **Responsive Design**: Mobile-first approach with custom breakpoints
- **Dark Mode**: Full theme support with smooth transitions
- **Loading States**: Skeleton loaders and progress indicators
- **Error Boundaries**: Graceful error handling and recovery
- **Accessibility**: ARIA labels and keyboard navigation support

## 📈 **Performance Metrics**

- **Frontend Bundle Size**: Optimized with Vite and tree shaking
- **API Response Time**: Average < 200ms for most endpoints
- **Real-time Updates**: 5-second refresh intervals
- **Database Queries**: Optimized with proper indexing
- **Mobile Performance**: Lighthouse score > 90

## 🤝 **Contributing**

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 **Support**

For support and questions:
- Create an issue in the GitHub repository
- Check the documentation in the `/docs` folder
- Review the setup guides for detailed configuration

## 🎉 **Acknowledgments**

- **Green Wells Energies** for the business requirements and domain expertise
- **Traccar** for the GPS tracking platform
- **shadcn/ui** for the beautiful component library
- **TailwindCSS** for the utility-first CSS framework
- **React Community** for the excellent ecosystem

---

**Built with ❤️ for smarter fleet management and on-time deliveries**
