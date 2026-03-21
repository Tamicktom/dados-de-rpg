//* Libraries imports
import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";

//* Assets imports
const DICE_URL = "/dice.glb";
/** Escala do modelo GLB em relação à cena (ajuste se ainda parecer grande/pequeno). */
const DICE_SCALE = 0.15;

export function Dice() {
    const gltf = useGLTF(DICE_URL);
    const clonedScene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

    return (
        <RigidBody
            colliders="hull"
            position={[0, 50, 0]}
            restitution={0.85}
            friction={0.45}
            linearDamping={0.04}
            angularDamping={0.2}
        >
            <group scale={DICE_SCALE}>
                <primitive object={clonedScene} castShadow receiveShadow />
            </group>
        </RigidBody>
    );
}
