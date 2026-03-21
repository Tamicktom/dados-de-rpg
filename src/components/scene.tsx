//* Libraries imports
import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { DoubleSide } from 'three';

//* Components imports
import { OrbitControls } from '@react-three/drei';
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier';
import { Dice } from './dice';


export default function Scene() {
    return (
        <Canvas camera={{ position: [0, 0, 100] }}>
            <Suspense fallback={null}>
                <Physics gravity={[0, -100, 0]}>
                    <OrbitControls />
                    <Dice />

                    <ambientLight intensity={1} />
                    <directionalLight position={[1, 1, 1]} intensity={1} />

                    <RigidBody type="fixed" position={[0, -10, 0]}>
                        <CuboidCollider
                            args={[5000, 0.5, 5000]}
                            restitution={0.85}
                            friction={0.45}
                        />
                        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow scale={100}>
                            <planeGeometry args={[100, 100]} />
                            <meshStandardMaterial color="white" side={DoubleSide} />
                        </mesh>
                    </RigidBody>
                </Physics>
            </Suspense>
        </Canvas>
    );
}
