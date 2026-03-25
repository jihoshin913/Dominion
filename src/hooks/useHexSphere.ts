import { useMemo } from 'react';
import * as THREE from 'three';

export function useHexSphere(subdivisions: number = 3, radius: number = 1.5) {
  return useMemo(() => {
    const geometry = new THREE.IcosahedronGeometry(radius, subdivisions);
    return geometry;
  }, [subdivisions, radius]);
}
