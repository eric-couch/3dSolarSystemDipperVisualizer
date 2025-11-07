import * as THREE from 'three';

/**
 * HorizonGrid component - renders local horizon plane with cardinal directions
 */
export class HorizonGrid {
  private _group: THREE.Group;
  private _horizon: THREE.Mesh;
  private _gridHelper: THREE.GridHelper;
  private _cardinalLabels: THREE.Sprite[] = [];
  private _meridian: THREE.Line;
  
  constructor(radius: number = 100) {
    this._group = new THREE.Group();
    
    // Create horizon plane
    this._horizon = this._createHorizonPlane(radius);
    this._group.add(this._horizon);
    
    // Create grid
    this._gridHelper = new THREE.GridHelper(radius * 2, 36, 0x444444, 0x222222);
    this._group.add(this._gridHelper);
    
    // Create meridian line (North-South through zenith)
    this._meridian = this._createMeridian(radius);
    this._group.add(this._meridian);
    
    // Create cardinal direction labels
    this._createCardinalLabels(radius);
  }
  
  private _createHorizonPlane(radius: number): THREE.Mesh {
    const geometry = new THREE.CircleGeometry(radius, 64);
    const material = new THREE.MeshBasicMaterial({ 
      color: 0x1a1a1a,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    });
    const plane = new THREE.Mesh(geometry, material);
    plane.rotation.x = -Math.PI / 2;
    return plane;
  }
  
  private _createMeridian(radius: number): THREE.Line {
    const points = [
      new THREE.Vector3(0, 0, -radius),  // North on horizon
      new THREE.Vector3(0, radius, 0),   // Zenith
      new THREE.Vector3(0, 0, radius)    // South on horizon
    ];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ 
      color: 0x00ff00,
      transparent: true,
      opacity: 0.5
    });
    return new THREE.Line(geometry, material);
  }
  
  private _createCardinalLabels(radius: number): void {
    const cardinals = [
      { text: 'N', x: 0, z: -radius * 1.1 },
      { text: 'E', x: radius * 1.1, z: 0 },
      { text: 'S', x: 0, z: radius * 1.1 },
      { text: 'W', x: -radius * 1.1, z: 0 }
    ];
    
    cardinals.forEach(cardinal => {
      const sprite = this._createTextSprite(cardinal.text, 0xffffff, 32);
      sprite.position.set(cardinal.x, 2, cardinal.z);
      this._cardinalLabels.push(sprite);
      this._group.add(sprite);
    });
  }
  
  private _createTextSprite(text: string, color: number, size: number): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext('2d')!;
    
    context.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    context.font = `bold ${size}px Arial`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 64, 64);
    
    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(10, 10, 1);
    
    return sprite;
  }
  
  public get group(): THREE.Group {
    return this._group;
  }
  
  public setVisible(visible: boolean): void {
    this._group.visible = visible;
  }
  
  public showMeridian(visible: boolean): void {
    this._meridian.visible = visible;
  }
}
