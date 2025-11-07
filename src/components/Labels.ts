import * as THREE from 'three';
import { StarData, ConstellationData } from '../utils/loaders';
import { 
  equatorialToHorizontal, 
  horizontalToCartesian,
  KANSAS_CITY 
} from '../utils/astro';

/**
 * Labels component - manages 3D labels for stars and constellations
 */
export class Labels {
  private _group: THREE.Group;
  private _labels: Map<string, THREE.Sprite> = new Map();
  private _constellationLabels: Map<string, THREE.Sprite> = new Map();
  private _lines: Map<string, THREE.LineSegments> = new Map();
  private _radius: number;
  
  constructor(radius: number = 100) {
    this._group = new THREE.Group();
    this._radius = radius;
  }
  
  /**
   * Create labels for specific stars
   */
  public createStarLabels(stars: StarData[], starIds: number[]): void {
    starIds.forEach(id => {
      const star = stars.find(s => s.id === id);
      if (star) {
        const sprite = this._createTextSprite(
          star.name, 
          0xffffff, 
          20
        );
        this._labels.set(`star_${id}`, sprite);
        this._group.add(sprite);
      }
    });
  }
  
  /**
   * Create constellation labels and lines
   */
  public createConstellationLines(
    constellations: ConstellationData[],
    stars: StarData[],
    lst: number
  ): void {
    constellations.forEach(constellation => {
      // Create lines
      const points: THREE.Vector3[] = [];
      
      constellation.lines.forEach(([startId, endId]) => {
        const startStar = stars.find(s => s.id === startId);
        const endStar = stars.find(s => s.id === endId);
        
        if (startStar && endStar) {
          const start = this._getStarPosition(startStar, lst);
          const end = this._getStarPosition(endStar, lst);
          points.push(start, end);
        }
      });
      
      if (points.length > 0) {
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ 
          color: 0xffaa00,
          transparent: true,
          opacity: 0.7,
          linewidth: 2
        });
        const lines = new THREE.LineSegments(geometry, material);
        this._lines.set(constellation.name, lines);
        this._group.add(lines);
      }
      
      // Create constellation label at the center of its stars
      const constellationStars = stars.filter(s => s.constellation === constellation.name);
      if (constellationStars.length > 0) {
        const centerPos = this._calculateCenter(constellationStars, lst);
        const label = this._createTextSprite(
          `${constellation.name}\n(${constellation.commonName})`,
          0xffaa00,
          18
        );
        label.position.copy(centerPos);
        this._constellationLabels.set(constellation.name, label);
        this._group.add(label);
      }
    });
  }
  
  /**
   * Update positions of all labels based on current LST
   */
  public updatePositions(stars: StarData[], lst: number): void {
    // Update star labels
    this._labels.forEach((sprite, key) => {
      if (key.startsWith('star_')) {
        const id = parseInt(key.replace('star_', ''));
        const star = stars.find(s => s.id === id);
        if (star) {
          const pos = this._getStarPosition(star, lst);
          sprite.position.copy(pos);
          sprite.position.multiplyScalar(1.05); // Offset slightly from star
        }
      }
    });
    
    // Update constellation lines
    this._lines.forEach((lineSegments, name) => {
      const geometry = lineSegments.geometry;
      const positions = geometry.attributes.position.array as Float32Array;
      
      // Find constellation data
      let idx = 0;
      stars.forEach(star => {
        if (star.constellation === name) {
          const pos = this._getStarPosition(star, lst);
          if (idx < positions.length) {
            positions[idx++] = pos.x;
            positions[idx++] = pos.y;
            positions[idx++] = pos.z;
          }
        }
      });
      
      geometry.attributes.position.needsUpdate = true;
    });
    
    // Update constellation labels
    this._constellationLabels.forEach((sprite, name) => {
      const constellationStars = stars.filter(s => s.constellation === name);
      if (constellationStars.length > 0) {
        const centerPos = this._calculateCenter(constellationStars, lst);
        sprite.position.copy(centerPos);
      }
    });
  }
  
  /**
   * Rebuild constellation lines (called when LST changes significantly)
   */
  public rebuildConstellationLines(
    constellations: ConstellationData[],
    stars: StarData[],
    lst: number
  ): void {
    // Remove old lines
    this._lines.forEach(line => {
      this._group.remove(line);
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    });
    this._lines.clear();
    
    // Recreate lines
    constellations.forEach(constellation => {
      const points: THREE.Vector3[] = [];
      
      constellation.lines.forEach(([startId, endId]) => {
        const startStar = stars.find(s => s.id === startId);
        const endStar = stars.find(s => s.id === endId);
        
        if (startStar && endStar) {
          const start = this._getStarPosition(startStar, lst);
          const end = this._getStarPosition(endStar, lst);
          points.push(start, end);
        }
      });
      
      if (points.length > 0) {
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ 
          color: 0xffaa00,
          transparent: true,
          opacity: 0.7,
          linewidth: 2
        });
        const lines = new THREE.LineSegments(geometry, material);
        this._lines.set(constellation.name, lines);
        this._group.add(lines);
      }
    });
  }
  
  private _getStarPosition(star: StarData, lst: number): THREE.Vector3 {
    const horizontal = equatorialToHorizontal(
      star.ra,
      star.dec,
      lst,
      KANSAS_CITY.latitude
    );
    const { x, y, z } = horizontalToCartesian(
      horizontal.altitude,
      horizontal.azimuth,
      this._radius
    );
    return new THREE.Vector3(x, y, z);
  }
  
  private _calculateCenter(stars: StarData[], lst: number): THREE.Vector3 {
    const center = new THREE.Vector3();
    stars.forEach(star => {
      const pos = this._getStarPosition(star, lst);
      center.add(pos);
    });
    center.divideScalar(stars.length);
    center.normalize().multiplyScalar(this._radius * 1.1);
    return center;
  }
  
  private _createTextSprite(text: string, color: number, fontSize: number): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const context = canvas.getContext('2d')!;
    
    // Background
    context.fillStyle = 'rgba(0, 0, 0, 0.6)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    
    // Text
    context.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    context.font = `bold ${fontSize}px Arial`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    
    // Handle multi-line text
    const lines = text.split('\n');
    const lineHeight = fontSize * 1.2;
    const startY = canvas.height / 2 - ((lines.length - 1) * lineHeight) / 2;
    
    lines.forEach((line, i) => {
      context.fillText(line, canvas.width / 2, startY + i * lineHeight);
    });
    
    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ 
      map: texture,
      transparent: true
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(20, 10, 1);
    
    return sprite;
  }
  
  public get group(): THREE.Group {
    return this._group;
  }
  
  public setVisible(visible: boolean): void {
    this._group.visible = visible;
  }
  
  public setConstellationVisible(name: string, visible: boolean): void {
    const line = this._lines.get(name);
    if (line) line.visible = visible;
    
    const label = this._constellationLabels.get(name);
    if (label) label.visible = visible;
  }
}
