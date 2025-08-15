# 🛰️ Traccar GPS Server Setup Guide

## Overview

Traccar is an open-source GPS tracking system that will provide real-time vehicle location data to TrackWise. This guide will help you set up a local Traccar server for development and testing.

## 🚀 Quick Setup

### Step 1: Download Traccar

```bash
# Download Traccar (Windows)
curl -L -o traccar-windows-64-5.9.zip https://github.com/traccar/traccar/releases/download/v5.9/traccar-windows-64-5.9.zip

# Extract
unzip traccar-windows-64-5.9.zip
cd traccar
```

### Step 2: Start Traccar Server

```bash
# Windows
traccar.exe

# Or if you have Java installed
java -jar tracker-server.jar conf/traccar.xml
```

The server will start on:
- **Web Interface**: http://localhost:8082
- **API**: http://localhost:8082/api

### Step 3: Initial Setup

1. **Open web interface**: http://localhost:8082
2. **Default login**: 
   - Username: `admin`
   - Password: `admin`
3. **Change password** (recommended)

## 📱 GPS Device Simulation

Since we don't have physical GPS devices, we'll simulate them:

### Option 1: Traccar Client (Recommended)

```bash
# Download Traccar Client
curl -L -o traccar-client.jar https://github.com/traccar/traccar-client-java/releases/download/v3.17/traccar-client-all.jar

# Run simulator
java -jar traccar-client-all.jar
```

**Configuration:**
- Server URL: `http://localhost:8082`
- Device ID: `demo1` (or any unique ID)
- Update interval: 5 seconds

### Option 2: GPS Simulator Script

Create a simple Python script to simulate GPS data:

```python
# gps_simulator.py
import requests
import time
import random
import math

# Nairobi area coordinates
BASE_LAT = -1.2921
BASE_LNG = 36.8219
RADIUS = 0.05  # ~5km radius

def simulate_vehicle_movement(device_id, duration_minutes=60):
    """Simulate a vehicle moving around Nairobi"""
    
    # Starting position
    lat = BASE_LAT + random.uniform(-RADIUS, RADIUS)
    lng = BASE_LNG + random.uniform(-RADIUS, RADIUS)
    
    # Movement parameters
    speed = random.uniform(20, 60)  # km/h
    direction = random.uniform(0, 360)  # degrees
    
    for i in range(duration_minutes * 12):  # 5-second intervals
        # Update position (simple linear movement)
        lat += (speed / 3600) * (5 / 111000) * math.cos(math.radians(direction))
        lng += (speed / 3600) * (5 / 111000) * math.sin(math.radians(direction))
        
        # Occasionally change direction and speed
        if random.random() < 0.1:
            direction += random.uniform(-30, 30)
            speed = max(10, min(80, speed + random.uniform(-10, 10)))
        
        # Send position to Traccar
        try:
            response = requests.get(f'http://localhost:5055', params={
                'id': device_id,
                'lat': lat,
                'lon': lng,
                'speed': speed,
                'bearing': direction,
                'altitude': random.uniform(1500, 1700),
                'accuracy': random.uniform(5, 15),
                'batt': random.uniform(80, 100),
                'fuel': random.uniform(30, 90)
            })
            print(f"Device {device_id}: {lat:.6f}, {lng:.6f}, Speed: {speed:.1f} km/h")
        except Exception as e:
            print(f"Error sending data: {e}")
        
        time.sleep(5)

if __name__ == "__main__":
    # Simulate multiple vehicles
    import threading
    
    vehicles = ['TRK001', 'VAN002', 'TRK003', 'VAN004', 'TRK005']
    
    for vehicle in vehicles:
        thread = threading.Thread(target=simulate_vehicle_movement, args=(vehicle, 120))
        thread.daemon = True
        thread.start()
        time.sleep(2)  # Stagger start times
    
    # Keep main thread alive
    try:
        while True:
            time.sleep(60)
            print(f"Simulating {len(vehicles)} vehicles...")
    except KeyboardInterrupt:
        print("Simulation stopped")
```

Run the simulator:
```bash
pip install requests
python gps_simulator.py
```

## 🔧 Traccar Configuration

### Configure Device Protocols

Edit `conf/traccar.xml` to enable the protocols you need:

```xml
<entry key='osmand.port'>5055</entry>
<entry key='gps103.port'>5001</entry>
<entry key='tk103.port'>5002</entry>
```

### Database Configuration (Optional)

By default, Traccar uses H2 database. For production, configure MySQL:

```xml
<entry key='database.driver'>com.mysql.cj.jdbc.Driver</entry>
<entry key='database.url'>jdbc:mysql://localhost:3306/traccar?serverTimezone=UTC&amp;useSSL=false&amp;allowMultiQueries=true&amp;autoReconnect=true&amp;useUnicode=true&amp;characterEncoding=utf8</entry>
<entry key='database.user'>traccar</entry>
<entry key='database.password'>traccar</entry>
```

## 🔗 TrackWise Integration

### API Endpoints

TrackWise will use these Traccar API endpoints:

- **Get Devices**: `GET /api/devices`
- **Get Positions**: `GET /api/positions`
- **Get Events**: `GET /api/events`
- **Create Geofence**: `POST /api/geofences`

### Authentication

```javascript
// Example API call
const response = await fetch('http://localhost:8082/api/devices', {
  headers: {
    'Authorization': 'Basic ' + btoa('admin:admin')
  }
});
```

## 📊 Testing the Integration

### Step 1: Start Services

```bash
# Terminal 1: Start Traccar
cd traccar
traccar.exe

# Terminal 2: Start GPS Simulator
python gps_simulator.py

# Terminal 3: Start TrackWise Backend
cd backend
npm run dev

# Terminal 4: Start TrackWise Frontend
npm run dev
```

### Step 2: Verify Data Flow

1. **Check Traccar Web Interface**: http://localhost:8082
   - Should show devices and their positions
   
2. **Check TrackWise Dashboard**: http://localhost:5173
   - Login with demo account
   - Go to Live Tracking
   - Should show real vehicle movements

3. **Check Database**:
   ```sql
   SELECT COUNT(*) FROM gps_locations WHERE timestamp > NOW() - INTERVAL 5 MINUTE;
   ```

## 🚨 Troubleshooting

### Common Issues

**Traccar won't start:**
- Check if port 8082 is available
- Ensure Java is installed
- Check logs in `logs/tracker-server.log`

**No GPS data:**
- Verify simulator is sending to correct port (5055)
- Check Traccar device list for your devices
- Ensure device IDs match between simulator and Traccar

**TrackWise not receiving data:**
- Check backend logs for Traccar connection errors
- Verify TRACCAR_URL in backend/.env
- Test Traccar API manually: `curl http://localhost:8082/api/devices -u admin:admin`

### Debug Commands

```bash
# Test Traccar API
curl -u admin:admin http://localhost:8082/api/devices

# Check if devices are reporting
curl -u admin:admin http://localhost:8082/api/positions

# Test GPS simulator endpoint
curl "http://localhost:5055?id=test&lat=-1.2921&lon=36.8219&speed=50"
```

## 🎯 Next Steps

Once Traccar is running and sending data:

1. **Verify real-time updates** in TrackWise dashboard
2. **Test alert generation** (speed violations, geofences)
3. **Check analytics data** collection
4. **Set up ML data pipeline** for predictive features

Your TrackWise system will now have real GPS data flowing through it, ready for machine learning and advanced analytics! 🚀

## 📱 Mobile GPS Apps (Alternative)

For testing with real mobile devices, you can use:

- **Traccar Client** (Android/iOS)
- **GPS Logger** apps that support custom servers
- **OsmAnd** with live tracking plugin

Configure them to send data to: `http://your-ip:5055`