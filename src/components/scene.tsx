//* Libraries imports
import { Canvas } from '@react-three/fiber';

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
        </Canvas>
    );
}