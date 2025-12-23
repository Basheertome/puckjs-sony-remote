// Sony Alpha Bluetooth Remote - Puck.js
// Based on https://github.com/Staacks/alpharemote
//
// ============== GETTING STARTED ==============
//
// 1. UPLOAD TO PUCK.JS:
//    - Go to https://www.espruino.com/ide/ in Chrome/Edge
//    - Click the connect icon (top left) and select your Puck.js
//    - Paste this code into the editor
//    - Click "Upload" (or Send to Espruino)
//    - To save permanently: type `save()` in the console
//
// 2. ENABLE BLUETOOTH REMOTE ON CAMERA (Sony Alpha):
//    - Menu → Network → Bluetooth → Bluetooth Function → On
//    - Menu → Network → Bluetooth → Bluetooth Remote Ctrl → On
//
// 3. PAIR (first time only):
//    - Menu → Network → Bluetooth → Pairing
//    - Camera will show "Pairing..." on screen
//    - Press the Puck.js button to scan and connect
//    - Wait for pairing to complete
//
// 4. USE:
//    - Press Puck.js button → triggers shutter
//    - If disconnected, press button to reconnect
//
// LED COLORS:
//    🔴 Red     = Scanning for camera
//    🔵 Blue    = Connecting / Pairing
//    🟢 Green   = Connected & ready (flashes on shutter)
//    🔴 Flashing = Error (check camera is in pairing mode)
//
// ==============================================

// Set to your camera's Bluetooth name, or leave null to scan for any Sony camera
var DEVICE_NAME = null;  // e.g. "ILCE-7CM2", "MY-A7C", etc.

var SERVICE_UUID = "8000ff00-ff00-ffff-ffff-ffffffffffff";
var CMD_CHAR_UUID = "0000ff01-0000-1000-8000-00805f9b34fb";

// Button codes
var SHUTTER_FULL_PRESS = 0x09;   // 0x08 | 0x01
var SHUTTER_FULL_RELEASE = 0x08;

var gatt;
var cmdChar;
var busy = false;

function triggerShutter() {
  if (busy || !cmdChar) return;
  busy = true;
  
  // Send press - camera triggers on this
  cmdChar.writeValue([0x01, SHUTTER_FULL_PRESS])
    .then(function() {
      busy = false;
      // Release after
      cmdChar.writeValue([0x01, SHUTTER_FULL_RELEASE]);
    })
    .catch(function(e) { busy = false; });
}

// Patterns to match in camera name (anywhere in name)
var CAMERA_PATTERNS = [
  "ILCE", "DSC", "ZV",                    // Default Sony model prefixes
  "A7C", "A7R", "A7S", "A7M", "A7IV",     // A7 variants
  "A7II", "A7III", "A7IV",                // A7 generations  
  "A9", "A6", "A1",                       // Other Alpha models
  "RX100", "RX10",                        // RX series
  "Sony", "Alpha"                         // Generic
];

function matchesCamera(name) {
  if (!name) return false;
  var upper = name.toUpperCase();
  for (var i = 0; i < CAMERA_PATTERNS.length; i++) {
    if (upper.indexOf(CAMERA_PATTERNS[i].toUpperCase()) >= 0) return true;
  }
  return false;
}

function connect() {
  if (gatt) {
    console.log("Already connected");
    return;
  }
  
  LED1.set(); // Red = scanning
  
  if (DEVICE_NAME) {
    // Scan for specific device
    console.log("Scanning for " + DEVICE_NAME + "...");
    NRF.requestDevice({
      filters: [{ name: DEVICE_NAME }],
      active: true,
      timeout: 30000
    }).then(onDeviceFound).catch(onScanError);
  } else {
    // Scan for any device, filter by name pattern
    console.log("Scanning for Sony cameras...");
    var found = false;
    NRF.setScan(function(dev) {
      if (!found && matchesCamera(dev.name)) {
        found = true;
        NRF.setScan(); // Stop scanning
        onDeviceFound(dev);
      }
    }, { active: true, timeout: 30000 });
    setTimeout(function() {
      if (!found) {
        NRF.setScan();
        onScanError("No Sony camera found");
      }
    }, 30000);
  }
}

function onScanError(err) {
  console.log("Error: " + err);
  LED1.reset();
  digitalPulse(LED1, 1, [100,100,100,100,100]);
}

function onDeviceFound(dev) {
  console.log("Found: " + dev.name + " [" + dev.id + "]");
  console.log("Connecting...");
  LED1.reset();
  LED3.set(); // Blue = connecting
  
  // Request fast connection parameters
  dev.gatt.connect({
    minInterval: 7.5,
    maxInterval: 30
  }).then(function(g) {
    gatt = g;
    console.log("Connected! Starting bonding...");
    
    // Handle disconnection
    gatt.on('disconnect', function() {
      console.log("Disconnected!");
      gatt = null;
      cmdChar = null;
      busy = false;
      LED2.reset();
    });
    
    // Start bonding process
    return gatt.startBonding();
  }).then(function() {
    console.log("Bonded! Requesting fast connection...");
    // Request faster connection interval from camera (7.5-30ms)
    if (gatt.setConnectionInterval) {
      return gatt.setConnectionInterval(7.5, 30);
    }
    return Promise.resolve();
  }).then(function() {
    console.log("Getting service...");
    return gatt.getPrimaryService(SERVICE_UUID);
  }).then(function(service) {
    console.log("Got service. Getting characteristic...");
    return service.getCharacteristic(CMD_CHAR_UUID);
  }).then(function(char) {
    cmdChar = char;
    LED3.reset();
    LED2.set(); // Green = connected
    console.log("Ready! Press button to trigger shutter.");
  }).catch(function(err) {
    console.log("Error: " + err);
    gatt = null;
    cmdChar = null;
    LED1.reset();
    LED3.reset();
    digitalPulse(LED1, 1, [100,100,100,100,100]);
  });
}

// Handle security/pairing requests from camera
NRF.on('security', function(status) {
  console.log("Security event: " + JSON.stringify(status));
  if (status.connected) {
    console.log("Pairing successful!");
  }
});

setWatch(function() {
  if (cmdChar && !busy) {
    triggerShutter();
    digitalPulse(LED2, 1, 100);
  } else if (!gatt) {
    connect();
  }
}, BTN, { repeat: true, edge: "falling", debounce: 50 });

console.log("Press button to connect");
console.log("Make sure camera is in Bluetooth Pairing mode");
