import React, { useRef, useState } from 'react';
import { Box, Cylinder, Sphere, Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';

const moistureColors = {
  dry: '#ef4444',
  medium: '#f59e0b',
  wet: '#3b82f6'
};

const statusColors = {
  healthy: '#22c55e',
  warning: '#eab308',
  critical: '#ef4444'
};

const CropZone3D = React.memo(({ zone, isSelected, onClick }) => {
  const groupRef = useRef();
  const alertSphereRef = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (zone.alerts?.length > 0 && alertSphereRef.current) {
      const scale = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.2;
      alertSphereRef.current.scale.set(scale, scale, scale);
    }
  });

  const cropHeight = (zone.growthPercent / 100) * 3;
  const leafRadius = 0.3 + (zone.growthPercent / 100) * 0.5;

  return (
    <group
      ref={groupRef}
      onClick={() => onClick(zone.id)}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Ground plot */}
      <Box
        position={[zone.position.x, 0.25, zone.position.z]}
        args={[zone.position.width, 0.5, zone.position.depth]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={statusColors[zone.status]}
          emissive={isSelected || hovered ? statusColors[zone.status] : '#000000'}
          emissiveIntensity={isSelected ? 0.5 : hovered ? 0.3 : 0}
          roughness={0.7}
          metalness={0.1}
        />
      </Box>

      {/* Crop stem */}
      {zone.growthPercent > 0 && (
        <Cylinder
          position={[zone.position.x, 0.5 + cropHeight / 2, zone.position.z]}
          args={[0.2, 0.2, cropHeight, 8]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#16a34a" roughness={0.6} />
        </Cylinder>
      )}

      {/* Crop leaves */}
      {zone.growthPercent > 0 && (
        <Sphere
          position={[zone.position.x, 0.5 + cropHeight, zone.position.z]}
          args={[leafRadius, 16, 16]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#22c55e" roughness={0.5} />
        </Sphere>
      )}

      {/* Moisture indicator */}
      <Sphere
        position={[
          zone.position.x + zone.position.width / 2 - 0.5,
          1,
          zone.position.z + zone.position.depth / 2 - 0.5
        ]}
        args={[0.3, 16, 16]}
        castShadow
      >
        <meshStandardMaterial color={moistureColors[zone.moistureLevel]} />
      </Sphere>

      {/* Alert badge */}
      {zone.alerts?.length > 0 && (
        <Sphere
          ref={alertSphereRef}
          position={[
            zone.position.x - zone.position.width / 2 + 0.5,
            1.5,
            zone.position.z - zone.position.depth / 2 + 0.5
          ]}
          args={[0.4, 16, 16]}
          castShadow
        >
          <meshStandardMaterial
            color="#ef4444"
            emissive="#ef4444"
            emissiveIntensity={0.6}
          />
        </Sphere>
      )}

      {/* Crop label */}
      <Html
        position={[zone.position.x, cropHeight + 1.5, zone.position.z]}
        center
        distanceFactor={1}
      >
        <div
          style={{
            color: 'white',
            textShadow: '0 0 8px rgba(0,0,0,0.8)',
            pointerEvents: 'none',
            fontSize: '16px',
            fontWeight: 'bold',
            whiteSpace: 'nowrap'
          }}
        >
          {zone.cropIcon} {zone.growthPercent}%
        </div>
      </Html>
    </group>
  );
});

CropZone3D.displayName = 'CropZone3D';

export default CropZone3D;
