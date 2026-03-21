//* Libraries imports
import { Suspense, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { DoubleSide } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

//* Components imports
// import { OrbitControls } from '@react-three/drei';
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier';
import { Dice } from './dice';


export default function Scene() {
    const orbitControlsRef = useRef<OrbitControlsImpl | null>(null);

    return (
        <Canvas
            dpr={[0.5, 1]}
            shadows
            camera={{
                position: [0, 80, 100],
                fov: 45,
                near: 0.1,
                far: 1000,
                rotation: [-0.75, 0, 0]
            }}
        >
            <Suspense fallback={null}>
                <Physics gravity={[0, -300, 0]}>
                    {/* <OrbitControls ref={orbitControlsRef} /> */}
                    <Dice orbitControlsRef={orbitControlsRef} />
                    <Dice orbitControlsRef={orbitControlsRef} />
                    <Dice orbitControlsRef={orbitControlsRef} />

                    <Wall position={[0, 35, -50]} rotation={[0, 0, 0]} />
                    <Wall position={[-50, 35, 0]} rotation={[0, Math.PI / 2, 0]} />
                    <Wall position={[50, 35, 0]} rotation={[0, Math.PI / 2, 0]} />
                    <Wall position={[0, 35, 50]} rotation={[0, 0, 0]} />

                    <ambientLight intensity={1} />
                    <directionalLight
                        position={[55, 95, 35]}
                        intensity={1.15}
                        castShadow
                        shadow-mapSize-width={2048}
                        shadow-mapSize-height={2048}
                        shadow-camera-near={1}
                        shadow-camera-far={320}
                        shadow-camera-left={-70}
                        shadow-camera-right={70}
                        shadow-camera-top={70}
                        shadow-camera-bottom={-70}
                    />

                    <RigidBody type="fixed" position={[0, -10, 0]}>
                        <CuboidCollider
                            args={[5000, 0.5, 5000]}
                            restitution={0.82}
                            friction={0.35}
                        />
                        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow scale={1}>
                            <planeGeometry args={[100, 100]} />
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
                <planeGeometry args={[100, 100]} />
                <meshStandardMaterial
                    color="white"
                    opacity={0}
                    transparent
                // color="orange"
                // wireframe
                // wireframeLinewidth={2}
                />
            </mesh>
        </RigidBody>
    );
}