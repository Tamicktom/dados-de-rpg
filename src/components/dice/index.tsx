//* Libraries imports
import { useGLTF } from "@react-three/drei";

//* Assets imports
const DICE_URL = "/dice.glb";

export function Dice() {
    const { scene } = useGLTF(DICE_URL);

    return (
        <primitive object={scene} castShadow receiveShadow />
    );
}