//* Libraries imports
import { Canvas } from '@react-three/fiber';
import { DoubleSide } from 'three';

//* Components imports
import { OrbitControls } from '@react-three/drei';
import { Dice } from './dice';


export default function Scene() {
    return (
        <Canvas camera={{ position: [0, 0, 100] }}>
            <OrbitControls />
            <Dice />

            <ambientLight intensity={1} />
            <directionalLight position={[1, 1, 1]} intensity={1} />

            {/* floor */}
            <mesh position={[0, -100, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow scale={100}>
                <planeGeometry args={[100, 100]} />
                <meshStandardMaterial color="white" side={DoubleSide}/>
            </mesh>
        </Canvas>
    );
}