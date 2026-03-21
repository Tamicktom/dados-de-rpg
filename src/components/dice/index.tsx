//* Libraries imports
import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";

//* Assets imports
const DICE_URL = "/dice.glb";
/** Escala do modelo GLB em relação à cena (ajuste se ainda parecer grande/pequeno). */
const DICE_SCALE = 0.1;

export function Dice() {
    const gltf = useGLTF(DICE_URL);
    const clonedScene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

    const handleClick = () => {
        console.log("dice clicked");
    }

    return (
        <RigidBody
            colliders="hull"
            position={[0, 75, 0]}
            restitution={0.3}
            friction={0.8}
            linearDamping={0.04}
            angularDamping={0.5}
        >
            <group scale={DICE_SCALE} onClick={handleClick}>
                <primitive object={clonedScene} castShadow receiveShadow />
            </group>
        </RigidBody>
    );
}
