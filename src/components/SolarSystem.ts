import * as THREE from 'three';

/**
 * SolarSystem component - renders Sun, Earth orbit with axial tilt, and optional Moon
 */
export class SolarSystem {
  private _group: THREE.Group;
  private _sun: THREE.Mesh;
  private _earth: THREE.Mesh;
  private _moon: THREE.Mesh | null = null;
  private _earthOrbit: THREE.Line;
  private _eclipticPlane: THREE.Mesh;
  private _equatorialPlane: THREE.Mesh;
  private _earthTilt = 23.44; // degrees
  
  // Scale factors (exaggerated for visibility)
  private _sunRadius = 5;
  private _earthRadius = 1;
  private _moonRadius = 0.27;
  private _orbitRadius = 50;
  private _moonOrbitRadius = 3;
  
  constructor() {
    this._group = new THREE.Group();
    
    // Create Sun
    this._sun = this._createSun();
    this._group.add(this._sun);
    
    // Create Earth orbit path
    this._earthOrbit = this._createOrbitPath();
    this._group.add(this._earthOrbit);
    
    // Create Earth
    this._earth = this._createEarth();
    this._group.add(this._earth);
    
    // Create Moon
    this._moon = this._createMoon();
    this._earth.add(this._moon);
    
    // Create reference planes
    this._eclipticPlane = this._createEclipticPlane();
    this._group.add(this._eclipticPlane);
    
    this._equatorialPlane = this._createEquatorialPlane();
    this._group.add(this._equatorialPlane);
    
    // Position Earth initially
    this._earth.position.x = this._orbitRadius;
  }
  
  private _createSun(): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(this._sunRadius, 32, 32);
    const material = new THREE.MeshBasicMaterial({ 
      color: 0xffff00
    });
    return new THREE.Mesh(geometry, material);
  }
  
  private _createEarth(): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(this._earthRadius, 32, 32);
    const material = new THREE.MeshStandardMaterial({ 
      color: 0x2233ff,
      roughness: 0.7,
      metalness: 0.3
    });
    const earth = new THREE.Mesh(geometry, material);
    
    // Apply axial tilt (tilt towards +Z initially)
    earth.rotation.z = (this._earthTilt * Math.PI) / 180;
    
    // Add axis indicator
    const axisGeometry = new THREE.CylinderGeometry(0.05, 0.05, this._earthRadius * 3, 8);
    const axisMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const axis = new THREE.Mesh(axisGeometry, axisMaterial);
    axis.rotation.x = Math.PI / 2;
    earth.add(axis);
    
    return earth;
  }
  
  private _createMoon(): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(this._moonRadius, 16, 16);
    const material = new THREE.MeshStandardMaterial({ 
      color: 0xaaaaaa,
      roughness: 0.9
    });
    const moon = new THREE.Mesh(geometry, material);
    moon.position.x = this._moonOrbitRadius;
    return moon;
  }
  
  private _createOrbitPath(): THREE.Line {
    const points = [];
    const segments = 128;
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      points.push(new THREE.Vector3(
        Math.cos(angle) * this._orbitRadius,
        0,
        Math.sin(angle) * this._orbitRadius
      ));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ 
      color: 0x888888,
      transparent: true,
      opacity: 0.5
    });
    return new THREE.Line(geometry, material);
  }
  
  private _createEclipticPlane(): THREE.Mesh {
    const size = this._orbitRadius * 2;
    const geometry = new THREE.PlaneGeometry(size, size);
    const material = new THREE.MeshBasicMaterial({ 
      color: 0xffff00,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide
    });
    const plane = new THREE.Mesh(geometry, material);
    plane.rotation.x = Math.PI / 2;
    plane.visible = false;
    return plane;
  }
  
  private _createEquatorialPlane(): THREE.Mesh {
    const size = this._orbitRadius * 2;
    const geometry = new THREE.PlaneGeometry(size, size);
    const material = new THREE.MeshBasicMaterial({ 
      color: 0x00ffff,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide
    });
    const plane = new THREE.Mesh(geometry, material);
    plane.rotation.x = Math.PI / 2;
    plane.rotation.z = (this._earthTilt * Math.PI) / 180;
    plane.visible = false;
    return plane;
  }
  
  /**
   * Update Earth's position based on day of year (0-365)
   */
  public updateEarthPosition(dayOfYear: number): void {
    const angle = (dayOfYear / 365.25) * Math.PI * 2;
    this._earth.position.x = Math.cos(angle) * this._orbitRadius;
    this._earth.position.z = Math.sin(angle) * this._orbitRadius;
    
    // Keep Earth's rotation axis pointing in same direction (axial tilt)
    // The rotation.z we set maintains the tilt
  }
  
  /**
   * Update Moon's position around Earth
   */
  public updateMoonPosition(time: number): void {
    if (this._moon) {
      const angle = time * 0.001; // Simple animation
      this._moon.position.x = Math.cos(angle) * this._moonOrbitRadius;
      this._moon.position.z = Math.sin(angle) * this._moonOrbitRadius;
    }
  }
  
  public showEclipticPlane(visible: boolean): void {
    this._eclipticPlane.visible = visible;
  }
  
  public showEquatorialPlane(visible: boolean): void {
    this._equatorialPlane.visible = visible;
  }
  
  public get group(): THREE.Group {
    return this._group;
  }
  
  public setScale(scale: number): void {
    this._group.scale.set(scale, scale, scale);
  }
}
