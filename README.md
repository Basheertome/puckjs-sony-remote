# Alpha Remote for Puck.js

A simple Bluetooth remote shutter for Sony Alpha cameras using [Puck.js](https://www.puck-js.com/).

Press the button, take a photo. That's it.

## Features

- 📷 Trigger shutter with button press
- 🔍 Auto-detects Sony cameras (or set a specific device name)
- 💾 Remembers pairing after first connection
- 🔋 Low power Bluetooth LE
- 🔌 Optional hardware power switch for ultra-low power off state (~2-3µA)

## Getting Started

### 1. Upload to Puck.js

1. Go to [espruino.com/ide](https://www.espruino.com/ide/) in Chrome or Edge
2. Click the connect icon (top left) and select your Puck.js
3. Paste the code from `alpha-remote.js` into the editor
4. Click **Upload**
5. To save permanently, type `save()` in the console

### 2. Enable Bluetooth Remote on Camera

On your Sony Alpha camera:

1. **Menu** → **Network** → **Bluetooth** → **Bluetooth Function** → **On**
2. **Menu** → **Network** → **Bluetooth** → **Bluetooth Remote Ctrl** → **On**

### 3. Pair (first time only)

1. **Menu** → **Network** → **Bluetooth** → **Pairing**
2. Camera will show "Pairing..." on screen
3. Press the Puck.js button to scan and connect
4. Wait for pairing to complete

### 4. Use

- **Press button** → triggers shutter
- If disconnected, press button to reconnect

## LED Colors

| LED | Meaning |
|-----|---------|
| 🔴 Red | Scanning for camera |
| 🔵 Blue | Connecting / Pairing |
| 🟢 Green | Connected & ready |
| 🟢 Green flash | Shutter triggered |
| 🔴 Red flashing | Error (check camera is in pairing mode) |

## Configuration

At the top of `alpha-remote.js`:

```javascript
var DEVICE_NAME = null;  // Auto-detect any Sony camera
```

Set to your camera's Bluetooth name if you have multiple cameras:

```javascript
var DEVICE_NAME = "ILCE-7CM2";  // Connect to specific camera
```

## Power Switch (Optional)

You can add a physical SPDT power switch for an ultra-low power "off" state:

### Wiring

| Switch Position | Connection |
|-----------------|------------|
| **Off** | GND → D28 |
| **On** | VCC → D28 |

### Behavior

- **Switch to "off"**: Device reboots and enters deep sleep (~2-3µA). BLE radio turns off completely.
- **Switch to "on"**: Device wakes up, BLE re-enables, ready to connect.
- **No switch connected**: Device works normally (internal pull-up keeps D28 high).

This is completely optional — the code works fine without the switch.

If you do decide to use this, my own enclosure design is online at [Makerworld](https://makerworld.com/en/models/2259273-puck-js-sony-camera-remote).

## Compatibility

Should work with any Sony camera that supports Bluetooth remote control, including:

- **Alpha**: A7 series, A9 series, A6000 series, A1
- **ZV**: ZV-1, ZV-E10, ZV-E1
- **RX**: RX100 VII, RX10 IV

The camera name can be default (e.g., `ILCE-7CM2`) or custom (e.g., `MY-A7C`). The script matches common patterns anywhere in the name.

## Troubleshooting

**Shutter doesn't fire in autofocus mode**
The code includes a 500ms delay for autofocus. If your camera needs more time (low light), increase the delay in `triggerShutter()`.

**Puck.js not showing up in Web IDE**
While connected to a camera, the Puck may not advertise for programming. Turn off the camera to disconnect, then the Puck should appear.

**Device stuck in deep sleep (won't appear at all)**
Use safe mode: Hold the Puck button, remove and reinsert the battery while holding, keep holding for 3 seconds until LED flashes. Then reprogram.

## Credits

Based on the Bluetooth protocol documented in [alpharemote](https://github.com/Staacks/alpharemote) by Staacks.

## License

MIT License - do whatever you want with it.
