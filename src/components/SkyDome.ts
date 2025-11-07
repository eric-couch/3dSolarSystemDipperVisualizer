import * as THREE from 'three';
import { StarData } from '../utils/loaders';
import { 
  equatorialToHorizontal, 
  horizontalToCartesian, 
  isCircumpolar,
  KANSAS_CITY,
  getSunPosition
} from '../utils/astro';

/**
 * SkyDome component - renders the celestial sphere with stars
 */
export class SkyDome {
  private _group: THREE.Group;
  private _stars: THREE.Points;
  private _starData: StarData[] = [];
  private _radius = 100;
  private _currentDate: Date = new Date();
  private _currentLST = 0;
  
  // Sun indicator
  private _sunSphere: THREE.Mesh;
  private _sunGlow: THREE.Mesh;
  
  // Materials for different star states
  private _starPositions: Float32Array;
  private _starColors: Float32Array;
  private _starSizes: Float32Array;
  
  constructor() {
    this._group = new THREE.Group();
    this._starPositions = new Float32Array(0);
    this._starColors = new Float32Array(0);
    this._starSizes = new Float32Array(0);
    this._stars = this._createStarField();
    this._group.add(this._stars);
    
    // Create Sun indicator
    const { sunSphere, sunGlow } = this._createSunIndicator();
    this._sunSphere = sunSphere;
    this._sunGlow = sunGlow;
    this._group.add(this._sunSphere);
    this._group.add(this._sunGlow);
  }
  
  private _createSunIndicator(): { sunSphere: THREE.Mesh; sunGlow: THREE.Mesh } {
    // Sun sphere
    const sunGeometry = new THREE.SphereGeometry(3, 32, 32);
    const sunMaterial = new THREE.MeshBasicMaterial({ 
      color: 0xffff00
    });
    const sunSphere = new THREE.Mesh(sunGeometry, sunMaterial);
    
    // Sun glow/corona
    const glowGeometry = new THREE.SphereGeometry(8, 32, 32);
    const glowMaterial = new THREE.MeshBasicMaterial({ 
      color: 0xffaa00,
      transparent: true,
      opacity: 0.3
    });
    const sunGlow = new THREE.Mesh(glowGeometry, glowMaterial);
    
    return { sunSphere, sunGlow };
  }
  
  private _createStarField(): THREE.Points {
    const geometry = new THREE.BufferGeometry();
    const material = new THREE.PointsMaterial({
      size: 2,
      vertexColors: true,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.9
    });
    
    return new THREE.Points(geometry, material);
  }
  
  /**
   * Load and initialize star data
   */
  public setStarData(stars: StarData[]): void {
    this._starData = stars;
    const count = stars.length;
    
    this._starPositions = new Float32Array(count * 3);
    this._starColors = new Float32Array(count * 3);
    this._starSizes = new Float32Array(count);
    
    // Initialize colors and sizes based on magnitude
    stars.forEach((star, i) => {
      // Size based on magnitude (brighter = larger)
      const size = Math.max(1, 5 - star.mag);
      this._starSizes[i] = size;
      
      // Default white color
      this._starColors[i * 3] = 1;
      this._starColors[i * 3 + 1] = 1;
      this._starColors[i * 3 + 2] = 1;
    });
    
    const geometry = this._stars.geometry;
    geometry.setAttribute('position', new THREE.BufferAttribute(this._starPositions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this._starColors, 3));
    
    this.updateStarPositions(this._currentDate, this._currentLST);
  }
  
  /**
   * Update star positions and colors based on current time
   */
  public updateStarPositions(date: Date, lst: number): void {
    this._currentDate = date;
    this._currentLST = lst;
    
    if (this._starData.length === 0) return;
    
    // Get Sun position
    const sunPos = getSunPosition(date, KANSAS_CITY.latitude, KANSAS_CITY.longitude);
    
    // Update Sun indicator position
    const sunCart = horizontalToCartesian(sunPos.altitude, sunPos.azimuth, this._radius * 0.95);
    this._sunSphere.position.set(sunCart.x, sunCart.y, sunCart.z);
    this._sunGlow.position.set(sunCart.x, sunCart.y, sunCart.z);
    
    // Show/hide sun based on whether it's above horizon
    const isDaytime = sunPos.altitude > -6; // Include twilight
    this._sunSphere.visible = isDaytime;
    this._sunGlow.visible = isDaytime;
    
    this._starData.forEach((star, i) => {
      // Convert RA/Dec to Alt/Az
      const horizontal = equatorialToHorizontal(
        star.ra,
        star.dec,
        lst,
        KANSAS_CITY.latitude
      );
      
      // Convert to Cartesian coordinates
      const { x, y, z } = horizontalToCartesian(
        horizontal.altitude,
        horizontal.azimuth,
        this._radius
      );
      
      this._starPositions[i * 3] = x;
      this._starPositions[i * 3 + 1] = y;
      this._starPositions[i * 3 + 2] = z;
      
      // Calculate angular distance from Sun
      const angularDistance = this._calculateAngularDistance(
        horizontal.altitude, horizontal.azimuth,
        sunPos.altitude, sunPos.azimuth
      );
      
      // Color based on visibility and Sun position
      const isCirc = isCircumpolar(star.dec, KANSAS_CITY.latitude);
      const isNearSun = angularDistance < 30; // Within 30 degrees of Sun
      const sunWashout = sunPos.altitude > 0 ? Math.max(0, 1 - angularDistance / 60) : 0;
      
      if (horizontal.isAboveHorizon) {
        if (isCirc) {
          // Circumpolar - gold/yellow (less affected by Sun washout)
          const brightness = 1.0 - (sunWashout * 0.7);
          this._starColors[i * 3] = brightness;
          this._starColors[i * 3 + 1] = brightness * 0.84;
          this._starColors[i * 3 + 2] = 0.0;
        } else {
          // Above horizon - cyan (more affected by Sun)
          const brightness = 1.0 - sunWashout;
          if (isNearSun && sunPos.altitude > 0) {
            // Very washed out near Sun during day
            this._starColors[i * 3] = 0.2 * brightness;
            this._starColors[i * 3 + 1] = 0.2 * brightness;
            this._starColors[i * 3 + 2] = 0.2 * brightness;
          } else {
            this._starColors[i * 3] = 0.5 * brightness;
            this._starColors[i * 3 + 1] = 1.0 * brightness;
            this._starColors[i * 3 + 2] = 1.0 * brightness;
          }
        }
      } else {
        // Below horizon - dim gray
        this._starColors[i * 3] = 0.3;
        this._starColors[i * 3 + 1] = 0.3;
        this._starColors[i * 3 + 2] = 0.3;
      }
    });
    
    const geometry = this._stars.geometry;
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
  }
  
  /**
   * Calculate angular distance between two points in the sky
   */
  private _calculateAngularDistance(
    alt1: number, az1: number,
    alt2: number, az2: number
  ): number {
    // Convert to radians
    const alt1Rad = alt1 * Math.PI / 180;
    const az1Rad = az1 * Math.PI / 180;
    const alt2Rad = alt2 * Math.PI / 180;
    const az2Rad = az2 * Math.PI / 180;
    
    // Haversine formula for angular distance
    const dAz = az2Rad - az1Rad;
    const cosDistance = Math.sin(alt1Rad) * Math.sin(alt2Rad) +
                       Math.cos(alt1Rad) * Math.cos(alt2Rad) * Math.cos(dAz);
    
    return Math.acos(Math.max(-1, Math.min(1, cosDistance))) * 180 / Math.PI;
  }
  
  /**
   * Get star data by ID
   */
  public getStarById(id: number): StarData | undefined {
    return this._starData.find(s => s.id === id);
  }
  
  /**
   * Get all stars in a constellation
   */
  public getStarsByConstellation(constellation: string): StarData[] {
    return this._starData.filter(s => s.constellation === constellation);
  }
  
  public get group(): THREE.Group {
    return this._group;
  }
  
  public get radius(): number {
    return this._radius;
  }
  
  public setVisible(visible: boolean): void {
    this._stars.visible = visible;
  }
}
