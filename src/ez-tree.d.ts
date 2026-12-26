declare module '@dgreenheck/ez-tree' {
  import * as THREE from 'three';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Opsi = any;
  export class Tree extends THREE.Group {
    options: Opsi;
    loadPreset(name: string): void;
    generate(): void;
    update(elapsedTime: number): void;
  }
}
