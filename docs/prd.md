# Smart Waste Management System Requirements Document\n
## 1. Application Overview

### 1.1 Application Name
Smart Waste Management System
\n### 1.2 Application Description
A Flutter-based mobile application designed to improve urban waste collection and disposal efficiency. The app connects citizens with nearby waste disposal facilities and collection vehicles through GPS tracking, real-time notifications, and an intelligent chatbot assistant. Features include user authentication as the first page, personalized dashboard, and comprehensive issue reporting with image uploads for roadside garbage documentation.

### 1.3 Target Users
Primary users: Urban citizens who need waste disposal services

## 2. Core Features

### 2.1 User Authentication System (First Page)
- Login page as the application's entry point
- User registration with email and password
- Secure login functionality
- Password recovery option\n- User profile management
- Session management and auto-login
- Access to main features only after successful authentication

### 2.2 User Dashboard
- Personalized home screen displaying:
  * User profile summary
  * Recent activity history
  * Submitted reports status
  * Nearby collection schedule
  * Quick access buttons to main features
  * Statistics: number of reports submitted, bins used, eco-points earned\n
### 2.3 Map-Based Interface
- Display user's current location on an interactive map with a distinct marker
- Show nearby waste bins with differentiated icons:
  * Full bins: Display with red/filled icon to indicate capacity reached
  * Empty bins: Display with green/outlined icon to indicate availability
- Show disposal facilities with markers
- Provide visual representation of waste collection infrastructure
- Integrate Leaflet with Google Maps for map rendering and interaction

### 2.4 Real-Time Tracking and Notifications
- Track garbage truck locations in real-time
- Send push notifications when collection vehicles are approaching user's area\n- Alert users about nearby truck arrivals

### 2.5 Enhanced Issue Reporting System with Roadside Garbage Documentation
- Enable users to report garbage-related issues including:
  * Full waste bins\n  * Damaged or malfunctioning bins
  * Illegal dumping
  * Overflowing garbage
  * Roadside garbage (new)\n  * Other waste management problems
- Image upload functionality:
  * Allow users to capture photos of roadside garbage using device camera
  * Support selecting photos from gallery
  * Support multiple image uploads per report (up to 5 images)
  * Image preview before submission
- Report form includes:
  * Issue type selection
  * Photo capture/upload for roadside garbage
  * GPS location (auto-captured when photo is taken)
  * Address field (auto-filled from GPS or manually entered)
  * Description text field for image details
  * Urgency level selection
- Data storage:\n  * Save all report details (photo, location, address, description) to database
  * Store image files with associated metadata
  * Link reports to user accounts\n- Submit reports directly to relevant authorities
- Track report status (submitted, in progress, resolved)
- View report history in user dashboard

### 2.6 Intelligent Chatbot Assistant
The chatbot provides conversational support for:
- Location queries: Answer questions like 'Where is the nearest bin?'\n- Schedule inquiries: Respond to 'When will the truck arrive?'
- Issue reporting: Allow users to report problems through chat interface\n- Educational content: Share eco-friendly practices including recycling tips and composting guidance

## 3. Technical Requirements

### 3.1 Platform\n- Development framework: Flutter
- Target platforms: iOS and Android mobile devices

### 3.2 Key Technologies\n- User authentication and authorization system with login as first page
- Secure data storage for user credentials
- Database integration for storing report data (images, locations, addresses, descriptions)
- GPS tracking for location services and automatic location capture during photo taking
- Real-time notification system
- Interactive chatbot integration\n- Map visualization: Leaflet integration with Google Maps API for interactive map display and navigation
- Map library: Use flutter_map package with Leaflet and Google Maps tile layers\n- Dynamic icon rendering based on bin status (full/empty)
- Image upload and storage functionality with database persistence
- Camera and gallery access permissions
- Image compression and optimization for storage efficiency
- Geocoding service for converting GPS coordinates to readable addresses

## 4. Design Style

- Color scheme: Fresh green as primary color (#4CAF50) paired with clean white background, reflecting environmental and sustainability themes
- Layout: Map-centric design with bottom navigation bar for quick access to dashboard, chat, reports, and settings
- Visual elements: Rounded corners (8px radius) for cards and buttons, flat design icons for waste bins (red for full, green for empty) and trucks, smooth transitions between screens
- Login screen (First Page): Centered form with app logo at top, input fields with green underline focus state, prominent login button
- Dashboard cards: White cards with subtle shadows (2px offset, 4px blur) displaying key information in grid layout
- Report form: Step-by-step layout with camera button for instant photo capture, image upload area showing thumbnail previews in horizontal scroll, address and description fields below images
- Chat interface: Bubble-style messages with bot responses in light gray and user messages in green, floating action button for quick chat access
- Location marker: Blue pulsing dot for user's current position with accuracy circle