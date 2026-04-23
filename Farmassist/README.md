## Farmassist — local-first demo app

This repository is a Vite + React frontend with an optional Node/Express demo backend (JSON-file database). The backend is intentionally simple and intended for local development and testing; replace with a real DB in production.

## Environment Configuration

### Setting Up Your `.env` File

Before running the application, you must configure environment variables:

1. **Copy `.env.example` to `.env` if not already present:**
   ```bash
   cp .env.example .env
   ```

2. **Obtain API Keys**

   **OpenWeather API (Required for Weather Features):**
   - Visit [https://openweathermap.org/api](https://openweathermap.org/api)
   - Sign up for a free account
   - Go to "API keys" section and copy your API key
   - Paste into `.env` as `VITE_OPENWEATHER_API_KEY=your_api_key_here`
   - The app has a fallback key for development, but you should obtain your own for production

   **Gemini API (Optional, Required for AI Features):**
   - Visit [https://ai.google.dev/](https://ai.google.dev/)
   - Sign up and create an API key
   - Paste into `.env` as `VITE_GEMINI_API_KEY=your_api_key_here`
   - **Free tier limits**: 10 requests per minute (RPM), 250 requests per day (RPD)
   - If omitted, AI features will be disabled in the UI

3. **Environment Variables Reference**

   | Variable | Purpose | Example |
   |----------|---------|---------|
   | `VITE_API_BASE_URL` | Backend API endpoint for frontend | `http://localhost:3001/api` |
   | `VITE_OPENWEATHER_API_KEY` | OpenWeather API key for weather data | Get from openweathermap.org |
   | `VITE_GEMINI_API_KEY` | Google Gemini API key for AI features | Get from ai.google.dev |
   | `VITE_APP_URL` | Production PWA URL | `http://localhost:5173` (dev) or your domain |
   | `VITE_PWA_ENABLED` | Enable/disable PWA features | `true` or `false` |
   | `JWT_SECRET` | Backend JWT signing secret | Generate strong random string (32+ chars) |
   | `PORT` | Backend server port | `3001` |

4. **Generate JWT Secret (Production Only)**

   For production deployments, generate a cryptographically secure random secret:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

### Validating API Configuration

After setting up your `.env` file, validate your API keys:

**Run all API tests:**
```bash
npm run test:apis
```

**Test individual APIs:**
```bash
npm run test:openweather      # Validate OpenWeather API
npm run test:gemini            # Validate Gemini API
npm run validate:env           # Show loaded environment variables
```

**Expected Output (Success):**
```
✅ OpenWeather API is working!
   📊 Current weather in London: 15°C
   🌤️  Conditions: Partly cloudy

✅ Gemini API is working!
   🤖 Response: "Hello"
   📊 Model: gemini-1.5-flash
```

**Troubleshooting API Errors:**

| Error | Cause | Solution |
|-------|-------|----------|
| `❌ Invalid API key (401)` | Wrong or expired key | Verify key in `.env` file and at provider's website |
| `⚠️ Rate limit exceeded (429)` | Too many requests | Wait a minute before retrying (free tier limited) |
| `❌ Network error` | Connection issue | Check internet connection and firewall |
| `❌ Request timed out (5s)` | Slow network or service down | Retry or check service status page |
| `VITE_OPENWEATHER_API_KEY is not set` | Missing in `.env` | Add key to `.env` file with valid value |

### Application Startup

After configuration, start the application:

**Development with PWA features:**
```bash
npm install
npm run dev
```

**Start both frontend and backend together:**
```bash
npm run dev:full
```

**Backend only:**
```bash
npm run server
```

The app will log API validation results to the console at startup, indicating which APIs are properly configured and available.

Backend setup

1. Copy `.env.example` to `.env` and edit values (especially `JWT_SECRET` and `VITE_OPENWEATHER_API_KEY`).
2. Install dependencies: `npm install`
3. Run backend only: `npm run server`
4. Run both frontend and backend in parallel: `npm run dev:full` (requires `concurrently` which is included in devDependencies)

Frontend

- The frontend reads `VITE_API_BASE_URL` (default `http://localhost:3001/api`) to call the backend.
- During development a Vite proxy is configured so requests to `/api/*` are forwarded to the backend.

What changed

- A minimal Express backend was added under `server/` with JWT auth, basic user/farm/expenses endpoints and a JSON-file database under `server/data/`.
- A frontend service layer was added under `src/services/` (`apiClient`, `storageService`, `syncService`) that implements token management, localStorage fallback, and pending sync queue.
- Two React hooks were added under `src/hooks/`: `useAuth` and `useFarmData`. `App.jsx` was refactored to use them and initialize the sync service.

Security note

Do not commit a real `.env` to source control. The `.env.example` file documents required variables.

---

## PWA and Android APK Build Instructions

FarmAssist is a Progressive Web App (PWA) that can be installed on mobile devices and works offline. It can also be packaged as an Android APK using Bubblewrap CLI for distribution on the Google Play Store.

### PWA Development

The app uses `vite-plugin-pwa` for automatic service worker generation with Workbox v7.x. To test PWA features locally:

1. **Local Development with PWA Features Enabled:**
   ```bash
   npm run dev
   ```
   The dev server automatically enables PWA features (`devOptions.enabled: true` in `vite.config.js`). Open the app in your browser and you should see service worker registration in the console.

2. **Build PWA for Production:**
   ```bash
   npm run build:pwa
   ```
   This generates an optimized build in `dist/` with the service worker and manifest. The build output includes:
   - `dist/sw.js` - Generated service worker
   - `dist/manifest.json` - Web app manifest
   - Workbox cache strategies configured in service worker

3. **Preview Built PWA Locally:**
   ```bash
   npm run preview:pwa
   ```
   This serves the production build locally so you can test PWA features before deployment. Navigate to `http://localhost:4173/` and test:
   - Service worker installation (check DevTools > Application > Service Workers)
   - Offline functionality (enable offline mode in DevTools)
   - Install prompt (should appear on supported browsers/devices)

### Icon Generation

The app requires four PWA icon variants in `public/icons/`:
- `icon-192.png` - 192×192 standard icon
- `icon-512.png` - 512×512 standard icon  
- `icon-192-maskable.png` - 192×192 maskable/adaptive icon
- `icon-512-maskable.png` - 512×512 maskable/adaptive icon

Maskable icons are used by Android devices with adaptive icon shapes. The critical artwork must stay within the central circle (40% radius) to prevent cropping.

**Icon Generation Options:**

1. **Using pwa-asset-generator (recommended):**
   ```bash
   npm install -g pwa-asset-generator
   pwa-asset-generator icon-source.png public/icons/icon
   ```
   Replace `icon-source.png` with your source image. The tool generates all required variants automatically.

2. **Manual Creation:**
   Use Figma, Photoshop, or online tools to create:
   - Green square (192×192, 512×512) with wheat/plant symbol for standard icons
   - Same design with extra padding for maskable variants (ensure design fits in central 40% circle)

3. **Using command line (ImageMagick):**
   ```bash
   convert source.png -resize 192x192 public/icons/icon-192.png
   convert source.png -resize 512x512 public/icons/icon-512.png
   ```

Also include:
- `public/icons/favicon.ico` - Favicon for browser tab
- `public/icons/apple-touch-icon.png` - iOS home screen icon (180×180)

### Bubblewrap Setup

Bubblewrap CLI is used to create Android TWA (Trusted Web Activity) packages. Follow these steps:

1. **Install Bubblewrap CLI globally:**
   ```bash
   npm install -g @bubblewrap/cli
   ```

2. **One-time TWA Project Initialization:**
   ```bash
   npm run init:twa
   ```
   This runs: `bubblewrap init --manifest public/manifest.json`
   
   During initialization, Bubblewrap will prompt you for:
   - Package name (e.g., `com.farmassist.twa`)
   - App name (`FarmAssist`)
   - Host domain (your PWA URL, e.g., `farmassist.com`)
   - Signing key creation (choose to generate a new keystore or use existing one)

3. **Configure Signing Key:**
   When prompted during `init:twa`, you can:
   - **Create new keystore** (for local testing/sideloading): Let Bubblewrap generate one
   - **Use existing keystore** (for Play Store): Provide path to your signing key
   
   The keystore file will be created in your project directory (typically `android-signing-key.jks`). **Keep this file secure and backed up separately.**

### Building APK/AAB

After initializing the TWA project, build APK and AAB packages:

```bash
npm run build:apk
```

This runs: `bubblewrap build`

**Build Outputs:**
- `app-release.apk` - Sideloadable APK for direct installation on devices (local testing)
- `app-release-bundle.aab` - Android App Bundle for Google Play Store distribution

**Output Location:**
Build artifacts are typically generated in:
- `./app/build/outputs/apk/release/` (APK)
- `./app/build/outputs/bundle/release/` (AAB)

### Digital Asset Links Configuration

For TWA to work correctly, you must host a Digital Asset Links file on your production domain.

1. **Generate SHA-256 Fingerprint:**
   ```bash
   keytool -list -v -keystore android-signing-key.jks -alias android
   ```
   Replace `android-signing-key.jks` with your actual keystore file. Look for the `SHA256` line in the output.

2. **Update `.well-known/assetlinks.json`:**
   Edit `.well-known/assetlinks.json` in your production web server to replace `PLACEHOLDER_SHA256_FINGERPRINT` with the actual fingerprint from step 1.

3. **Host the File:**
   The file must be accessible at: `https://yourdomain.com/.well-known/assetlinks.json`

4. **Verify Setup:**
   Use Google's Digital Asset Links Checker:
   https://developers.google.com/digital-asset-links/tools/generator

**Example assetlinks.json:**
```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.farmassist.twa",
      "sha256_cert_fingerprints": ["AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88"]
    }
  }
]
```

### Testing on Device

**Sideload APK for Testing:**
```bash
adb install app-release.apk
```

**Prerequisites:**
- Android device with USB debugging enabled
- Android SDK Platform Tools installed (provides `adb` command)

**Steps:**
1. Connect Android device via USB
2. Run the command above
3. App will install and appear on device home screen
4. Open and test all features
5. Test offline mode: Settings > Developer options > Toggle "Offline mode" or disable network

**Play Store Submission:**
1. Generate release-signed AAB using Play Console signing or your own key
2. Upload AAB to Google Play Console
3. Ensure Digital Asset Links is correctly configured
4. Submit app for review

### Service Worker Generation Strategy

FarmAssist uses the **injectManifest strategy** with a custom service worker (`src/sw.js`) instead of auto-generating it. This approach provides:

- **Fine-grained control** over caching strategies and runtime behavior
- **Background sync support** with message handling for pending operations
- **Offline-first navigation** with SPA fallback to `/index.html`
- **Custom runtime caching** rules for API calls and external resources
- **Service worker messaging** coordination between app and SW

The service worker is automatically injected and built into `dist/sw.js` during the production build. Development mode has PWA features enabled for testing locally.

## AI Features

FarmAssist includes optional AI-powered helpers (powered by Google Gemini) used for:

- Crop recommendations based on farm conditions
- Pest/disease identification from uploaded photos
- An interactive AI chat assistant for farming questions

Setup notes:

- Provide a Gemini API key in your environment as `VITE_GEMINI_API_KEY`
- The client enforces local rate limits (10 requests/minute, 250 requests/day) and will return a `rateLimited` flag and `waitSeconds` value when limits are reached so the UI can show a countdown
- Responses are best-effort and should be verified against local agronomic guidance; the app surfaces the raw AI output and attempts light parsing for convenience

Privacy and safety:

- Images sent to the AI service are uploaded only when the user explicitly triggers analysis and are not stored long-term by the app
- Safety and permission errors from the AI service are surfaced to the user with friendly messages

If you don't plan to use AI features, omit the `VITE_GEMINI_API_KEY` and the UI will gracefully disable AI controls.

**Why custom SW?** The Workbox-generated SWs (from `generateSW` strategy) are optimized for simple cases but lack support for:
- Coordinating with app-level sync services (`syncService.js`)
- Custom message handling for cache invalidation
- Offline UI state management  
- Tailored runtime caching based on app context

To disable PWA in certain environments (e.g., CI/CD non-browser testing), set `VITE_PWA_ENABLED=false` in `.env`. This completely skips PWA initialization in both Vite config and main.jsx.

---

## Daily Weather Agent & Push Notifications

FarmAssist includes an intelligent weather monitoring system that provides real-time daily alerts for crop-specific weather risks and generates preventive recommendations.

### Features Overview

**Automated Daily Weather Monitoring:**
- Automatic weather checks every 12 hours for current farm location and crop
- Real-time risk analysis for frost, heavy rain, extreme heat, and storms
- Growth stage-specific severity assessment (seedling vs. flowering vs. fruiting)
- Smart recommendations based on detected risks and crop requirements
- Offline-capable with cached alerts and background sync support

**Smart Alert System:**
- **Color-coded severity levels**: HIGH (red), MEDIUM (yellow), LOW (green)
- **Expandable alert details** with recommended actions
- **Time-ago formatting** showing when alerts were last updated
- **Multiple alert types**: 
  - Frost risk (<5°C with <40% humidity)
  - Heavy rainfall (>5mm precipitation)
  - Extreme heat (>35°C with <40% humidity)
  - Severe storms (wind speed >15 m/s)

**Push Notifications:**
- Browser push notifications for HIGH severity alerts
- Background periodic sync for continuous monitoring even when app is closed
- Privacy-first with optional permission request on first launch
- Works offline with local notification queue
- Graceful fallback for unsupported browsers

### How It Works

**Architecture:**

1. **weatherAgent.js** - Core weather service
   - Fetches weather data from OpenWeather API
   - Analyzes current and forecasted conditions
   - Maps risks to crop-specific recommendations
   - Manages 24-hour alert cache

2. **Service Worker (sw.js)** - Background sync
   - Registers periodic sync task (12-hour interval)
   - Performs lightweight weather analysis in background
   - Queues push notifications for high-risk events
   - Syncs notifications when user opens app

3. **UI Components**
   - `DailyAlertsWidget.jsx` - Displays alerts and recommendations in Dashboard
   - `NotificationPermissionPrompt.jsx` - Permission request modal on first launch

4. **Storage Layer** (storageService.js)
   - Caches daily alerts with 24-hour expiration
   - Stores notification preferences
   - Tracks permission request history

### Risk Analysis Details

**Risk Calculation:**

The system analyzes weather data against crop-specific thresholds and current growth stage:

- **Frost Risk**: Triggered when temp < 5°C and humidity < 40%
  - HIGH severity for seedling and flowering stages
  - MEDIUM severity for vegetative stage
  - LOW severity for fruiting stage

- **Heavy Rain Risk**: Triggered when rainfall > 5mm or precipitation > 20mm
  - HIGH severity for flowering stages (risk of flower drop)
  - MEDIUM severity for fruiting (risk of disease)
  - LOW severity for vegetative stage

- **Extreme Heat**: Triggered when temp > 35°C and humidity < 40%
  - HIGH severity for seedling stage (wilting risk)
  - MEDIUM severity for flowering (pollination issues)
  - LOW severity for fruiting stage

- **Severe Storms**: Triggered when wind speed > 15 m/s
  - HIGH severity for flowering and fruiting (damage risk)
  - MEDIUM severity for vegetative stage
  - LOW severity for seedling stage

**Preventive Measures:**

Based on detected risks, the system generates stage-specific recommendations:

```
Frost Risk Examples:
- Seedling: "Use frost cloth or row covers to protect young plants"
- Flowering: "Deploy overhead irrigation to protect buds"
- Fruiting: "No immediate action needed; mature plants are frost-tolerant"

Heat Stress Examples:
- Seedling: "Increase irrigation frequency to prevent wilting"
- Vegetative: "Reduce nitrogen fertilizer to minimize stress"
- Fruiting: "Apply mulch to maintain soil moisture"
```

### Setup and Configuration

**1. Enable Notifications (Optional):**

The app shows a notification permission prompt on first launch. Users can:
- **Enable Notifications** - Receive push alerts for HIGH severity risks
- **Maybe Later** - Skip for now; prompt appears again in future sessions
- **Denied** - Opt out completely from notifications

To re-enable: Open browser settings > Site settings > Notifications > FarmAssist > Allow

**2. Verify Weather API Key:**

Ensure `VITE_OPENWEATHER_API_KEY` is set in `.env`:
```
VITE_OPENWEATHER_API_KEY=your_openweather_api_key_here
```

Get a free API key from [OpenWeather](https://openweathermap.org/api).

**3. Service Worker Setup:**

The weather agent automatically registers periodic background sync when:
- App has been loaded at least once
- Service worker is installed and active
- User's browser supports Periodic Background Sync API

For browsers without Periodic Background Sync support, alerts are checked when the app is opened or manually refreshed.

### Using the Daily Alerts Widget

**On the Dashboard:**

1. **View Alerts** - The Daily Alerts Widget appears at the top of the Dashboard
   - Shows all active alerts color-coded by severity
   - Displays time since last update
   - Shows location and crop context

2. **Expand Alert Details**
   - Click any alert card to see full details and recommendations
   - View suggested actions and timing
   - See risk factors and affected growth stages

3. **Manual Refresh**
   - Click the "Refresh" button to manually check for new weather data
   - Useful after checking weather forecast online
   - Shows loading state while fetching data

4. **Offline Mode**
   - If offline, widget displays cached alerts from last 24 hours
   - Shows "offline" indicator with last sync timestamp
   - Alerts automatically sync when connectivity is restored

### Browser Compatibility

**Feature Support Matrix:**

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Push Notifications | ✅ (desktop/mobile) | ✅ (desktop only) | ❌ | ✅ |
| Background Sync | ✅ | ✅ (flag) | ❌ | ✅ |
| Service Workers | ✅ | ✅ | ✅ | ✅ |
| Daily Alerts (cached) | ✅ | ✅ | ✅ | ✅ |

**Best Experience On:**
- Android Chrome: Full background sync + push notifications
- Windows/Mac Chrome: Background sync + push notifications
- Desktop Firefox: Daily alerts (background sync limited)
- iOS Safari: Daily alerts with manual refresh (notifications not supported)

### Troubleshooting

**Alerts Not Showing:**

1. **Check crop and location setup:**
   - Navigate to Dashboard
   - Verify crop is selected and coordinates show a valid region
   - Save if needed, then return to Dashboard

2. **Check notification permission:**
   - Open browser settings > Site settings > Notifications
   - Ensure FarmAssist is set to "Allow"
   - If "Block" is selected, click "Clear" and reload the app

3. **Check API key:**
   - Ensure `VITE_OPENWEATHER_API_KEY` is set in `.env`
   - Verify key is valid and has API calls remaining
   - Check browser console for API error messages

4. **Force sync in DevTools:**
   - Open DevTools > Application > Service Workers
   - Find the registered service worker
   - Manually trigger periodic sync or check for errors

**Notifications Not Appearing:**

1. **Verify browser support:**
   - Chrome/Edge support push notifications
   - Firefox on Windows/Linux supports push
   - Safari (iOS/Mac) does not support web push

2. **Check notification settings:**
   - System notifications may be muted
   - Check OS notification settings (Windows: Settings > Notifications)
   - Ensure browser notification permission is granted

3. **Background sync not working:**
   - Feature requires HTTPS (not available on localhost in some browsers)
   - Check if service worker is active (DevTools > Application)
   - Try opening the app within 12 hours to trigger sync

4. **Offline scenarios:**
   - Alerts are queued locally when offline
   - They sync when connection is restored or app is reopened
   - Check Dashboard > Daily Alerts Widget for status

**High False Alarm Rate:**

The system sometimes shows alerts based on forecast data:

1. **Adjust viewing area:**
   - Weather data is location-specific
   - If in a region with microclimates, thresholds may vary
   - Consider local forecasts in decision-making

2. **Cross-check with local weather:**
   - Compare alerts with local weather apps
   - Use personal observation (e.g., soil moisture sensor) to validate
   - Adjust irrigation/protection based on field conditions

3. **Refine crop data:**
   - Ensure crop type is correctly set
   - Verify growth stage is accurately marked
   - Update soil type and irrigation method for better recommendations

### Data Privacy

**What Data Is Collected:**
- Farm location (coordinates used only for weather API calls)
- Crop type and growth stage (for risk analysis)
- Notification preference (stored locally only)

**What Data Is Not Collected:**
- Personal identity information
- Yield or financial data
- User behavior or app usage statistics
- Device identifiers

**Where Data Is Stored:**
- Alerts are cached in browser's localStorage (24-hour expiration)
- Notification preferences stored in browser
- No data sent to external servers except weather API
- Service worker operates entirely offline-capable

**Third-party Services:**
- Weather data from OpenWeather API (public API, no auth token shared)
- No tracking, analytics, or external services used
- Browser handles all data encryption (localStorage is encrypted when device is locked)

### Advanced Configuration

**Adjust Check Interval (for development):**

Edit `src/services/weatherAgent.js`, find `shouldRunDailyCheck()`:
```javascript
const CHECK_INTERVAL = 12 * 60 * 60 * 1000; // Change to 1 * 60 * 1000 for 1-minute testing
```

**Modify Risk Thresholds:**

Edit `src/services/weatherAgent.js`, function `analyzeWeatherRisks()`:
```javascript
// Change frost threshold from 5°C to 3°C
if (currentWeather.temp < 3 && currentWeather.humidity < 40) { }
```

**Customize Preventive Measures:**

Edit `src/services/weatherAgent.js`, function `generatePreventiveMeasures()`:
Add or modify measures in the `recommendations` arrays for each risk type and stage.

### Future Enhancements

Planned improvements for the weather monitoring system:

1. **Multi-location support** - Monitor multiple fields simultaneously
2. **Historical trend analysis** - Show weather patterns over crop cycle
3. **AI-powered recommendations** - Learn from past alerts and outcomes
4. **Weather API comparison** - Use multiple sources for accuracy
5. **Custom threshold tuning** - User-defined risk levels per crop
6. **Regional alerts** - Community-based pest and disease tracking
7. **Scheduled actions** - Auto-trigger irrigation or protection measures

### Troubleshooting

**Common Issues:**

1. **Service Worker Not Installing:**
   - Check DevTools > Application > Service Workers for errors
   - Ensure service worker file is being served (check Network tab for `sw.js`)
   - Try clearing cache and reinstalling: `Clear site data` in DevTools
   - Verify `VITE_PWA_ENABLED` is not set to `'false'` if you want PWA enabled

2. **Offline Mode Not Working:**
   - Verify runtimeCaching rules in `vite.config.js` and `src/sw.js`
   - Check that API endpoints match the patterns in cache rules
   - Test with DevTools offline mode enabled
   - Ensure `navigateFallback: '/index.html'` is configured for SPA deep-link fallback

3. **Bubblewrap SDK Errors:**
   - Ensure Java 11+ is installed: `java -version`
   - Update Android SDK: `sdkmanager --update`
   - Set ANDROID_HOME environment variable if needed

4. **TWA Won't Launch on Device:**
   - Verify Digital Asset Links file is accessible at `/.well-known/assetlinks.json` (use Google's checker)
   - Check SHA-256 fingerprint matches the one in assetlinks.json
   - Ensure domain in manifest matches the Digital Asset Links domain
   - Confirm `public/.well-known/assetlinks.json` is being copied to `dist/` during build

5. **APK Size Too Large:**
   - Run `npm run build:pwa` with production optimizations
   - Remove unused dependencies
   - Consider using Play Store distribution (AAB) instead (more efficient compression)

6. **Custom Service Worker Not Updating:**
   - Clear browser cache and reinstall the app
   - Ensure `registerType: 'autoUpdate'` is set in Vite config
   - Check that Workbox is correctly injecting the manifest

---

## React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Mobile Device Testing

### Prerequisites
- Capacitor CLI installed: `npm install -g @capacitor/cli`
- Android Studio configured (for Android testing)
- Xcode configured (for iOS testing)
- Physical device or emulator connected

### Step 1: Find Your Computer's Local IP Address

**Windows:**
```bash
ipconfig
```
Look for "IPv4 Address" (typically `192.168.x.x`)

**Mac/Linux:**
```bash
ifconfig
# or
ip addr
```
Look for "inet" address (typically `192.168.x.x` or `10.x.x.x`)

### Step 2: Update .env File

Edit `.env` and replace localhost with your local IP:

```env
# Old (desktop only):
VITE_API_BASE_URL=http://localhost:3001/api

# New (for mobile testing):
VITE_API_BASE_URL=http://192.168.1.100:3001/api
```

Replace `192.168.1.100` with your actual local IP address.

### Step 3: Update capacitor.config.json

Update the server configuration with your local IP:

```json
"server": {
  "url": "http://192.168.1.100:5173",
  "cleartext": true,
  "androidScheme": "http"
}
```

Ensure `cleartext` is `true` for HTTP connections in development.

### Step 4: Start Development Servers

Terminal 1 - Backend:
```bash
npm run server
```

Terminal 2 - Frontend:
```bash
npm run dev
```

### Step 5: Sync Capacitor

```bash
npx cap sync
```

### Step 6: Run on Device

**Android:**
```bash
npx cap run android
```

**iOS:**
```bash
npx cap run ios
```

### Troubleshooting

**Login fails with network error:**
- Check browser console (F12) for CORS errors
- Ensure mobile device is on same WiFi as development computer
- Verify backend allows your IP in `server/index.js` CORS configuration

**Cannot reach development server:**
- Verify firewall allows connections on ports 3001 (backend) and 5173 (frontend)
- Check that you're using the correct local IP address
- Ensure device and computer are on same network

**Still getting timeout errors:**
- Mobile networks may need longer timeout (increased to 15s in .env)
- Check backend server logs for any errors
- Verify API response time is acceptable

## Geolocation Permissions

FarmAssist uses `@capacitor/geolocation` to provide native location access on Android and iOS devices while maintaining web browser compatibility. The app automatically detects the platform and uses the appropriate API:

- **Native Platforms (Android/iOS):** Uses Capacitor Geolocation plugin with native permission prompts
- **Web Browsers:** Uses browser's native `navigator.geolocation` API

### Android Permissions

When you run `npx cap sync android` after installing the plugin, the following permissions are automatically added to `AndroidManifest.xml`:

- `ACCESS_FINE_LOCATION` - Precise GPS location (required for accurate farm location)
- `ACCESS_COARSE_LOCATION` - Network-based location as fallback

Permissions are requested at runtime when the user clicks the "Use Location" button in the Onboarding screen.

### Setup Instructions

After installing dependencies, sync the native projects:

```bash
npm install
npx cap sync android
```

For iOS development, Capacitor automatically adds required `NSLocationWhenInUseUsageDescription` entries to `Info.plist`.

### Troubleshooting

#### Permission denied on Android
If the location permission is denied:
1. Open device **Settings** > **Apps** > **FarmAssist** > **Permissions**
2. Enable **Location** permission
3. Return to the app and try "Use Location" again

#### Location not working on device
- Ensure **Location Services** are enabled in device settings
- Check that the device has GPS signal or network connectivity
- Verify that `npx cap sync android` was run after installing the plugin

#### Web version works but APK doesn't
- Run `npx cap sync android` to apply plugin configuration and permissions
- Check Android device settings to ensure location permission is granted for the app
- Verify the Geolocation plugin is properly configured in `capacitor.config.json`

#### Permission prompt not appearing
- Verify that the Geolocation plugin is configured in `capacitor.config.json`
- Clear app data and reinstall: **Settings** > **Apps** > **FarmAssist** > **Storage** > **Clear Data**
- Rebuild and redeploy the APK

### Development vs Production

- **Development (Web - localhost):** Location works on browsers without HTTPS
- **Production (Web):** HTTPS is required for geolocation API (browser security requirement)
- **Native APK:** Works with both HTTP and HTTPS, uses native permission system

For more information, see the [Capacitor Geolocation documentation](https://capacitorjs.com/docs/apis/geolocation).

