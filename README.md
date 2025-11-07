# Kansas City Sky Visualizer

A Three.js-based web application that demonstrates why some constellations are seasonal while others are circumpolar, from the perspective of Kansas City, USA.

**[🚀 Live Demo](https://YOUR_USERNAME.github.io/3dSolarSystemDipperVisualizer/)** *(Update after deployment)*

## Features

- **Dual View Modes:**
  - **Observer Mode**: View the local sky from Kansas City with a horizon grid and celestial dome
  - **Orrery Mode**: See the Solar System from above with Earth's axial tilt visualized

- **Real-Time Sky Simulation:**
  - Accurate star positions based on Right Ascension and Declination
  - Conversion to Altitude/Azimuth coordinates for observer location
  - Local Sidereal Time (LST) calculations

- **Constellation Highlighting:**
  - Big Dipper (Ursa Major asterism) with labeled stars
  - Little Dipper (Ursa Minor) with labeled stars including Polaris
  - Visual distinction between circumpolar and seasonal constellations

- **Interactive Controls:**
  - Date and time picker
  - Time speed control (animate the sky)
  - Quick jump to equinoxes and solstices
  - Toggle various visual elements

- **Educational Info Panel:**
  - Explains the circumpolar criterion: `Dec > 90° - Latitude`
  - Shows current LST and constellation status
  - Color-coded legend for star visibility

## Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/3dSolarSystemDipperVisualizer.git
cd 3dSolarSystemDipperVisualizer

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Deployment

This project is configured for automatic deployment to GitHub Pages.

See **[PUBLISH.md](./PUBLISH.md)** for step-by-step publishing instructions.

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for detailed deployment options and troubleshooting.

## Usage

1. **Observer Mode** (default): View the sky as seen from Kansas City
   - Stars above the horizon are shown in cyan
   - Circumpolar stars are shown in gold
   - Below-horizon stars are dimmed

2. **Change Date/Time**: Use the GUI controls to see how the sky changes
   - Try different seasons to see seasonal constellations
   - Speed up time to watch the sky rotate

3. **Orrery Mode**: Switch to see Earth's orbit and axial tilt
   - Visualize why Earth's orientation affects which stars are visible
   - Toggle ecliptic and equatorial planes

## Astronomical Concepts

### Circumpolar Stars
For Kansas City (latitude 39.1°N), a star is **circumpolar** if:
- Declination > 50.9° (i.e., 90° - 39.1°)

Ursa Minor (Little Dipper) is entirely circumpolar at this latitude, meaning it never sets below the horizon.

### Seasonal Constellations
Constellations like Orion, Scorpius, etc., rise and set throughout the night and change with seasons because:
1. Earth orbits the Sun, changing our nighttime view
2. Local Sidereal Time shifts ~4 minutes per day
3. Stars with lower declinations dip below the horizon

### Coordinate Systems
- **Equatorial**: Right Ascension (RA) and Declination (Dec) - fixed to celestial sphere
- **Horizontal**: Altitude (Alt) and Azimuth (Az) - relative to observer's horizon
- **LST**: Local Sidereal Time links these systems for accurate star positioning

## Technical Details

### Tech Stack
- **Three.js**: 3D rendering
- **lil-gui**: UI controls
- **astronomy-engine**: Not directly used, but astronomical math is implemented in `astro.ts`
- **Vite**: Build tool and dev server
- **TypeScript**: Type-safe development

### Project Structure
```
/src
  /components
    SolarSystem.ts      - Sun, Earth, Moon with orbital mechanics
    SkyDome.ts          - Celestial sphere with star rendering
    HorizonGrid.ts      - Local horizon plane with cardinal directions
    Labels.ts           - 3D text labels for stars and constellations
  /utils
    astro.ts            - Astronomical calculations (LST, RA/Dec→Alt/Az)
    loaders.ts          - JSON data loading utilities
  /sky
    starCatalog.json    - Bright stars with RA/Dec/magnitude
    constellationLines.json - Line segments for asterisms
  main.ts               - Application entry point
  styles.css            - UI styling
```

## Star Data

The included star catalog features:
- Big Dipper stars: Dubhe, Merak, Phecda, Megrez, Alioth, Mizar, Alkaid
- Little Dipper stars: Polaris, Kochab, Pherkad, and others
- Additional bright stars: Sirius, Vega, Arcturus, Capella, etc.

## Future Enhancements

Possible additions:
- More constellations and deep sky objects
- Milky Way texture on sky dome
- Planet positions using astronomy-engine
- Atmospheric effects (twilight, light pollution)
- Mobile touch controls
- VR support

## License

MIT

## Credits

Star positions based on standard astronomical catalogs.
Astronomical formulae from IAU standards.
