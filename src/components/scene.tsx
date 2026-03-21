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
        <Canvas camera={{ position: [0, 75, 100], fov: 45, near: 0.1, far: 1000, rotation: [-0.5, 0, 0] }}>
            <Suspense fallback={null}>
                <Physics gravity={[0, -300, 0]} debug>
                    <OrbitControls />
                    <Dice />

                    <Wall position={[0, 15, -25]} rotation={[0, 0, 0]} />
                    <Wall position={[-25, 15, 0]} rotation={[0, Math.PI / 2, 0]} />
                    <Wall position={[25, 15, 0]} rotation={[0, Math.PI / 2, 0]} />
                    <Wall position={[0, 15, 25]} rotation={[0, 0, 0]} />

                    <ambientLight intensity={1} />
                    <directionalLight position={[1, 1, 1]} intensity={1} />

                    <RigidBody type="fixed" position={[0, -10, 0]}>
                        <CuboidCollider
                            args={[5000, 0.5, 5000]}
                            restitution={0.5}
                            friction={0.45}
                        />
                        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow scale={1}>
                            <planeGeometry args={[50, 50]} />
                            <meshStandardMaterial color="white" side={DoubleSide} />
                        </mesh>
                    </RigidBody>
                </Physics>
            </Suspense>
        </Canvas>
    );
}

type WallProps = {
    position: [number, number, number];
    rotation: [number, number, number];
}

function Wall(props: WallProps) {
    return (
        <RigidBody type="fixed" position={props.position} restitution={1} friction={0.45}>
            <mesh rotation={props.rotation} scale={1}>
                <planeGeometry args={[50, 50]} />
                <meshStandardMaterial color="orange" wireframe wireframeLinewidth={2} />
            </mesh>
        </RigidBody>
    );
}