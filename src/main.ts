import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import GUI from 'lil-gui';
import { SolarSystem } from './components/SolarSystem';
import { SkyDome } from './components/SkyDome';
import { HorizonGrid } from './components/HorizonGrid';
import { Labels } from './components/Labels';
import { loadStarCatalog, loadConstellationLines } from './utils/loaders';
import { 
  calculateLST, 
  KANSAS_CITY, 
  isCircumpolar,
  getCircumpolarThreshold 
} from './utils/astro';
import './styles.css';

/**
 * Main application class
 */
class KansasCitySkyApp {
  private _scene: THREE.Scene;
  private _camera: THREE.PerspectiveCamera;
  private _renderer: THREE.WebGLRenderer;
  private _controls: OrbitControls;
  private _gui: GUI;
  
  // Components
  private _solarSystem: SolarSystem;
  private _skyDome: SkyDome;
  private _horizonGrid: HorizonGrid;
  private _labels: Labels;
  
  // State
  private _currentDate: Date = new Date();
  private _timeSpeed = 0; // seconds per frame
  private _isPlaying = false;
  private _showLabels = true;
  
  // Data
  private _stars: any[] = [];
  private _constellations: any[] = [];
  
  constructor() {
    // Initialize Three.js
    this._scene = new THREE.Scene();
    this._scene.background = new THREE.Color(0x000510);
    
    const canvas = document.getElementById('canvas') as HTMLCanvasElement;
    this._renderer = new THREE.WebGLRenderer({ 
      canvas, 
      antialias: true 
    });
    this._renderer.setSize(window.innerWidth, window.innerHeight);
    this._renderer.setPixelRatio(window.devicePixelRatio);
    
    this._camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this._camera.position.set(0, 30, 80);
    
    this._controls = new OrbitControls(this._camera, this._renderer.domElement);
    this._controls.enableDamping = true;
    this._controls.dampingFactor = 0.05;
    
    // Create components
    this._solarSystem = new SolarSystem();
    this._solarSystem.setScale(0.3);
    this._scene.add(this._solarSystem.group);
    
    this._skyDome = new SkyDome();
    this._scene.add(this._skyDome.group);
    
    this._horizonGrid = new HorizonGrid(100);
    this._scene.add(this._horizonGrid.group);
    
    this._labels = new Labels(100);
    this._scene.add(this._labels.group);
    
    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this._scene.add(ambientLight);
    
    const sunLight = new THREE.PointLight(0xffffff, 1, 300);
    this._scene.add(sunLight);
    
    // GUI
    this._gui = new GUI();
    this._setupGUI();
    
    // Event listeners
    window.addEventListener('resize', () => this._onWindowResize());
    
    // Initial view mode
    this._setViewMode('observer');
    
    // Load data and start
    this._loadData();
  }
  
  private async _loadData(): Promise<void> {
    try {
      this._stars = await loadStarCatalog();
      this._constellations = await loadConstellationLines();
      
      this._skyDome.setStarData(this._stars);
      
      // Calculate current LST
      const lst = calculateLST(this._currentDate, KANSAS_CITY.longitude);
      
      // Create labels for Big/Little Dipper stars
      const dipperStarIds = [1, 2, 3, 11, 12, 13, 14, 15, 16, 17]; // Polaris + Big/Little Dipper
      this._labels.createStarLabels(this._stars, dipperStarIds);
      
      // Create constellation lines
      this._labels.createConstellationLines(this._constellations, this._stars, lst);
      
      // Update display
      this._updateTime();
      this._updateConstellationStatus();
      
      console.log('Data loaded successfully');
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  }
  
  private _setupGUI(): void {
    // Time controls
    const timeFolder = this._gui.addFolder('Time');
    
    const timeParams = {
      'Use Now': () => {
        this._currentDate = new Date();
        this._updateTime();
      },
      'Date': this._formatDate(this._currentDate),
      'Time': this._formatTime(this._currentDate),
      'Speed (hrs/sec)': 0,
      'Play': false
    };
    
    timeFolder.add(timeParams, 'Use Now');
    
    timeFolder.add(timeParams, 'Date').onChange((value: string) => {
      const [year, month, day] = value.split('-').map(Number);
      this._currentDate.setFullYear(year, month - 1, day);
      this._updateTime();
    });
    
    timeFolder.add(timeParams, 'Time').onChange((value: string) => {
      const [hours, minutes] = value.split(':').map(Number);
      this._currentDate.setHours(hours, minutes, 0, 0);
      this._updateTime();
    });
    
    timeFolder.add(timeParams, 'Speed (hrs/sec)', 0, 24, 0.1).onChange((value: number) => {
      this._timeSpeed = value * 3600; // Convert hours to seconds
    });
    
    timeFolder.add(timeParams, 'Play').onChange((value: boolean) => {
      this._isPlaying = value;
    });
    
    // Quick jumps
    const quickJumps = {
      'Summer Solstice': () => this._jumpToDate(new Date(2025, 5, 21, 22, 0)),
      'Fall Equinox': () => this._jumpToDate(new Date(2025, 8, 22, 22, 0)),
      'Winter Solstice': () => this._jumpToDate(new Date(2025, 11, 21, 22, 0)),
      'Spring Equinox': () => this._jumpToDate(new Date(2025, 2, 20, 22, 0))
    };
    
    timeFolder.add(quickJumps, 'Summer Solstice');
    timeFolder.add(quickJumps, 'Fall Equinox');
    timeFolder.add(quickJumps, 'Winter Solstice');
    timeFolder.add(quickJumps, 'Spring Equinox');
    
    timeFolder.open();
    
    // View controls
    const viewFolder = this._gui.addFolder('View');
    
    const viewParams = {
      'Mode': 'observer',
      'Show Horizon Grid': true,
      'Show Meridian': true,
      'Show Ecliptic Plane': false,
      'Show Equatorial Plane': false
    };
    
    viewFolder.add(viewParams, 'Mode', ['observer', 'orrery']).onChange((value: string) => {
      this._setViewMode(value as 'observer' | 'orrery');
    });
    
    viewFolder.add(viewParams, 'Show Horizon Grid').onChange((value: boolean) => {
      this._horizonGrid.setVisible(value);
    });
    
    viewFolder.add(viewParams, 'Show Meridian').onChange((value: boolean) => {
      this._horizonGrid.showMeridian(value);
    });
    
    viewFolder.add(viewParams, 'Show Ecliptic Plane').onChange((value: boolean) => {
      this._solarSystem.showEclipticPlane(value);
    });
    
    viewFolder.add(viewParams, 'Show Equatorial Plane').onChange((value: boolean) => {
      this._solarSystem.showEquatorialPlane(value);
    });
    
    const sunParams = {
      'Show Sun Position': true
    };
    
    viewFolder.add(sunParams, 'Show Sun Position').onChange(() => {
      // Sun visibility is controlled in SkyDome based on time
      // This could be extended to force hide if needed
    });
    
    viewFolder.open();
    
    // Constellation controls
    const constellationFolder = this._gui.addFolder('Constellations');
    
    const constellationParams = {
      'Show Labels': true,
      'Show Ursa Major': true,
      'Show Ursa Minor': true
    };
    
    constellationFolder.add(constellationParams, 'Show Labels').onChange((value: boolean) => {
      this._showLabels = value;
      this._labels.setVisible(value);
    });
    
    constellationFolder.add(constellationParams, 'Show Ursa Major').onChange((value: boolean) => {
      this._labels.setConstellationVisible('Ursa Major', value);
    });
    
    constellationFolder.add(constellationParams, 'Show Ursa Minor').onChange((value: boolean) => {
      this._labels.setConstellationVisible('Ursa Minor', value);
    });
    
    constellationFolder.open();
  }
  
  private _setViewMode(mode: 'orrery' | 'observer'): void {
    if (mode === 'orrery') {
      // Orrery view: show solar system, hide horizon grid
      this._solarSystem.group.visible = true;
      this._skyDome.setVisible(false);
      this._horizonGrid.setVisible(false);
      this._labels.setVisible(false);
      
      this._camera.position.set(0, 80, 150);
      this._controls.target.set(0, 0, 0);
      
    } else {
      // Observer view: show sky dome and horizon
      this._solarSystem.group.visible = false;
      this._skyDome.setVisible(true);
      this._horizonGrid.setVisible(true);
      this._labels.setVisible(this._showLabels);
      
      this._camera.position.set(0, 30, 80);
      this._controls.target.set(0, 20, 0);
    }
    
    this._controls.update();
  }
  
  private _updateTime(): void {
    const lst = calculateLST(this._currentDate, KANSAS_CITY.longitude);
    
    // Update sky dome
    this._skyDome.updateStarPositions(this._currentDate, lst);
    
    // Update labels
    if (this._stars.length > 0 && this._constellations.length > 0) {
      this._labels.rebuildConstellationLines(this._constellations, this._stars, lst);
    }
    
    // Update solar system
    const dayOfYear = this._getDayOfYear(this._currentDate);
    this._solarSystem.updateEarthPosition(dayOfYear);
    
    // Update status panel
    this._updateConstellationStatus();
  }
  
  private _updateConstellationStatus(): void {
    const statusContent = document.getElementById('status-content');
    if (!statusContent) return;
    
    const threshold = getCircumpolarThreshold(KANSAS_CITY.latitude);
    const lst = calculateLST(this._currentDate, KANSAS_CITY.longitude);
    
    // Import getSunPosition dynamically
    import('./utils/astro').then(({ getSunPosition }) => {
      const sunPos = getSunPosition(this._currentDate, KANSAS_CITY.latitude, KANSAS_CITY.longitude);
      const isDaytime = sunPos.altitude > -6;
      const isDayBright = sunPos.altitude > 0;
      
      let html = `<p><strong>Location:</strong> Kansas City, MO (${KANSAS_CITY.latitude.toFixed(2)}°N)</p>`;
      html += `<p><strong>Date/Time:</strong> ${this._currentDate.toLocaleString()}</p>`;
      html += `<p><strong>LST:</strong> ${lst.toFixed(2)} hours</p>`;
      html += `<p><strong>Sun Altitude:</strong> ${sunPos.altitude.toFixed(1)}° ${isDayBright ? '☀️ (Daytime)' : isDaytime ? '🌅 (Twilight)' : '🌙 (Night)'}</p>`;
      html += `<p><strong>Circumpolar threshold:</strong> Dec &gt; ${threshold.toFixed(1)}°</p>`;
      html += '<hr>';
      
      if (isDayBright) {
        html += `<p class="warning">⚠️ <strong>Sun Effect:</strong> During daytime, the Sun's brightness washes out most stars. However, circumpolar stars remain visible in the sky!</p>`;
        html += '<hr>';
      }
      
      // Check Ursa Minor
      const ursaMinorStars = this._stars.filter(s => s.constellation === 'Ursa Minor');
      if (ursaMinorStars.length > 0) {
        const avgDec = ursaMinorStars.reduce((sum, s) => sum + s.dec, 0) / ursaMinorStars.length;
        const isCirc = isCircumpolar(avgDec, KANSAS_CITY.latitude);
        html += `<p><strong>Ursa Minor (Little Dipper):</strong> ${isCirc ? '⭐ CIRCUMPOLAR' : 'Not circumpolar'}</p>`;
        html += `<p class="small">Average Dec: ${avgDec.toFixed(1)}°</p>`;
        if (isDayBright) {
          html += `<p class="small">⭐ Always above horizon, even during day!</p>`;
        }
      }
      
      // Check Ursa Major
      const ursaMajorStars = this._stars.filter(s => s.constellation === 'Ursa Major');
      if (ursaMajorStars.length > 0) {
        const avgDec = ursaMajorStars.reduce((sum, s) => sum + s.dec, 0) / ursaMajorStars.length;
        const isCirc = isCircumpolar(avgDec, KANSAS_CITY.latitude);
        html += `<p><strong>Ursa Major (Big Dipper):</strong> ${isCirc ? '⭐ CIRCUMPOLAR' : 'Partially circumpolar'}</p>`;
        html += `<p class="small">Average Dec: ${avgDec.toFixed(1)}°</p>`;
        html += `<p class="small">Note: Some stars dip near horizon</p>`;
        if (isDayBright) {
          html += `<p class="small">⭐ Mostly above horizon during day!</p>`;
        }
      }
      
      statusContent.innerHTML = html;
    });
  }
  
  private _jumpToDate(date: Date): void {
    this._currentDate = date;
    this._updateTime();
  }
  
  private _getDayOfYear(date: Date): number {
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date.getTime() - start.getTime();
    const oneDay = 1000 * 60 * 60 * 24;
    return Math.floor(diff / oneDay);
  }
  
  private _formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  
  private _formatTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }
  
  private _onWindowResize(): void {
    this._camera.aspect = window.innerWidth / window.innerHeight;
    this._camera.updateProjectionMatrix();
    this._renderer.setSize(window.innerWidth, window.innerHeight);
  }
  
  private _animate = (): void => {
    requestAnimationFrame(this._animate);
    
    // Update time if playing
    if (this._isPlaying && this._timeSpeed !== 0) {
      this._currentDate = new Date(this._currentDate.getTime() + this._timeSpeed * 16.67); // ~60fps
      this._updateTime();
    }
    
    // Update moon position for animation
    this._solarSystem.updateMoonPosition(Date.now());
    
    this._controls.update();
    this._renderer.render(this._scene, this._camera);
  };
  
  public start(): void {
    this._animate();
  }
}

// Initialize app
const app = new KansasCitySkyApp();
app.start();
