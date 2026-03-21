//* Libraries imports
import { Canvas } from '@react-three/fiber';

//* Components imports
import { OrbitControls } from '@react-three/drei';
import { Dice } from './dice';


export default function Scene() {
    return (
        <Canvas>
            <OrbitControls />
            <Dice />
        </Canvas>
    );
}