//* Libraries imports
import { useEffect, useMemo, useRef, useCallback } from "react";
import type { RefObject } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { RigidBodyType } from "@dimforge/rapier3d-compat";
import { Mesh, Plane, Raycaster, Vector2, Vector3 } from "three";
import type { Camera } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

//* Constants imports
import { clampPlayAreaPosition } from "../../constants/playArea";

//* Assets imports
const DICE_URL = "/dice.glb";
/** Model scale in world units (tweak if the die looks too large/small). */
const DICE_SCALE = 0.1;

/** Max world speed (units/s) applied when releasing a drag (3D cap). */
const DRAG_RELEASE_MAX_SPEED = 200;
/** Min pointer delta time (s) to trust for velocity; max to avoid huge spikes after pauses. */
const DRAG_VELOCITY_DT_MIN = 0.001;
const DRAG_VELOCITY_DT_MAX = 0.08;
/** Scales angular impulse from swipe direction (axis perpendicular to motion on XZ). */
const DRAG_RELEASE_SPIN_SCALE = 2.8;

/** Collider restitution while the die is fresh (matches initial RigidBody prop). */
const DICE_RESTITUTION_MAX = 0.88;
/** Restitution after full decay (still slightly soft; tune for “dead” bounce). */
const DICE_RESTITUTION_MIN = 0.14;
/** Accumulated seconds of bounce-like motion before decay begins. */
const BOUNCE_QUIC_ACTIVITY_GRACE_SEC = 1;
/** Seconds to lerp from max to min restitution after the grace period. */
const BOUNCE_RESTITUTION_DECAY_SEC = 1.5;
/** Below this world Y we treat motion as bounce session (upper arena excluded). */
const BOUNCE_ACTIVITY_MAX_Y = 26;
const BOUNCE_ACTIVITY_MIN_ABS_VY = 14;
const BOUNCE_ACTIVITY_MIN_HORIZONTAL_SPEED = 28;

/** Extra tumble torque (impulse scale per second) while restitution decay has not started yet. */
const PRE_DECAY_RANDOM_TORQUE_SCALE = 95;
/** Min linear speed (world units/s) to qualify for chaos spin when not in the low “bounce band”. */
const PRE_DECAY_CHAOS_MIN_SPEED = 14;

function applyRestitutionToDiceColliders(body: RapierRigidBody, restitution: number) {
    const n = body.numColliders();
    for (let i = 0; i < n; i++) {
        const c = body.collider(i);
        if (c.isValid()) {
            c.setRestitution(restitution);
        }
    }
}

const raycaster = new Raycaster();
const ndc = new Vector2();
const hit = new Vector3();
const viewPlaneNormal = new Vector3();
const viewPlaneAnchor = new Vector3();

/**
 * Ray vs plane through `anchor` with normal = camera forward (screen-facing plane at drag start).
 * Moving the pointer up/down on screen maps to world motion along the camera’s local up on that plane.
 */
function clientToWorldOnCameraViewPlane(
    clientX: number,
    clientY: number,
    camera: Camera,
    domElement: HTMLElement,
    plane: Plane,
    target: Vector3,
) {
    const rect = domElement.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    return raycaster.ray.intersectPlane(plane, target) !== null;
}

type DiceProps = {
    orbitControlsRef: RefObject<OrbitControlsImpl | null>;
};

type DragSample = {
    x: number;
    y: number;
    z: number;
    tSec: number;
};

export function Dice(props: DiceProps) {
    const orbitControlsRef = props.orbitControlsRef;

    const gltf = useGLTF(DICE_URL);
    const clonedScene = useMemo(() => {
        const root = gltf.scene.clone(true);
        root.traverse((child) => {
            if (child instanceof Mesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        return root;
    }, [gltf.scene]);

    const rigidBodyRef = useRef<RapierRigidBody | null>(null);
    const dragViewPlaneRef = useRef(new Plane());
    const activePointerIdRef = useRef<number | null>(null);
    const draggingRef = useRef(false);
    const detachWindowListenersRef = useRef<(() => void) | null>(null);
    const dragSampleRef = useRef<DragSample>({ x: 0, y: 0, z: 0, tSec: -1 });
    const dragVelocityRef = useRef({ x: 0, y: 0, z: 0 });
    const bounceActivityAccumSecRef = useRef(0);

    const camera = useThree((s) => s.camera);
    const gl = useThree((s) => s.gl);

    const endDrag = useCallback(() => {
        detachWindowListenersRef.current?.();
        detachWindowListenersRef.current = null;

        const pointerId = activePointerIdRef.current;
        if (pointerId !== null) {
            try {
                gl.domElement.releasePointerCapture(pointerId);
            } catch {
                // Pointer capture may already be released
            }
            activePointerIdRef.current = null;
        }

        if (!draggingRef.current) return;
        draggingRef.current = false;

        const body = rigidBodyRef.current;
        if (body) {
            body.setBodyType(RigidBodyType.Dynamic, true);
            const v = dragVelocityRef.current;
            const speed = Math.hypot(v.x, v.y, v.z);
            const scale =
                speed > DRAG_RELEASE_MAX_SPEED
                    ? DRAG_RELEASE_MAX_SPEED / speed
                    : 1;
            const vx = v.x * scale;
            const vy = v.y * scale;
            const vz = v.z * scale;
            body.setLinvel({ x: vx, y: vy, z: vz }, true);
            const scaledSpeed = Math.hypot(vx, vy, vz);
            if (scaledSpeed > 0.35) {
                const inv = 1 / scaledSpeed;
                const dx = vx * inv;
                const dy = vy * inv;
                const dz = vz * inv;
                const ax = -dz;
                const az = dx;
                const aLen = Math.hypot(ax, az) || 1;
                const spin = scaledSpeed * DRAG_RELEASE_SPIN_SCALE * 0.02;
                body.setAngvel(
                    {
                        x: (ax / aLen) * spin,
                        y: dy * spin * 0.45,
                        z: (az / aLen) * spin,
                    },
                    true,
                );
            } else {
                body.setAngvel({ x: 0, y: 0, z: 0 }, true);
            }
        }

        if (orbitControlsRef.current) {
            orbitControlsRef.current.enabled = true;
        }
    }, [gl.domElement, orbitControlsRef]);

    useFrame((_, delta) => {
        if (draggingRef.current) return;
        const body = rigidBodyRef.current;
        if (!body || !body.isValid() || !body.isDynamic()) return;

        const lv = body.linvel();
        const pos = body.translation();
        const horiz = Math.hypot(lv.x, lv.z);
        const bounceLike =
            pos.y < BOUNCE_ACTIVITY_MAX_Y &&
            (Math.abs(lv.y) > BOUNCE_ACTIVITY_MIN_ABS_VY ||
                horiz > BOUNCE_ACTIVITY_MIN_HORIZONTAL_SPEED);
        if (bounceLike) {
            bounceActivityAccumSecRef.current += delta;
        }

        const overGrace = Math.max(
            0,
            bounceActivityAccumSecRef.current - BOUNCE_QUIC_ACTIVITY_GRACE_SEC,
        );
        const t = Math.min(1, overGrace / BOUNCE_RESTITUTION_DECAY_SEC);
        const rest =
            DICE_RESTITUTION_MAX +
            (DICE_RESTITUTION_MIN - DICE_RESTITUTION_MAX) * t;
        applyRestitutionToDiceColliders(body, rest);

        const speed = Math.hypot(lv.x, lv.y, lv.z);
        const chaosMotion =
            bounceLike || speed > PRE_DECAY_CHAOS_MIN_SPEED;
        if (overGrace === 0 && chaosMotion) {
            const impulse = PRE_DECAY_RANDOM_TORQUE_SCALE * delta;
            body.applyTorqueImpulse(
                {
                    x: (Math.random() * 2 - 1) * impulse,
                    y: (Math.random() * 2 - 1) * impulse,
                    z: (Math.random() * 2 - 1) * impulse,
                },
                true,
            );
        }
    });

    useEffect(() => {
        return () => {
            endDrag();
        };
    }, [endDrag]);

    const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (draggingRef.current) return;
        const body = rigidBodyRef.current;
        if (!body) return;

        const t = body.translation();
        const start = clampPlayAreaPosition(t.x, t.y, t.z);
        viewPlaneAnchor.set(start.x, start.y, start.z);
        camera.getWorldDirection(viewPlaneNormal);
        dragViewPlaneRef.current.setFromNormalAndCoplanarPoint(
            viewPlaneNormal,
            viewPlaneAnchor,
        );

        bounceActivityAccumSecRef.current = 0;
        applyRestitutionToDiceColliders(body, DICE_RESTITUTION_MAX);

        body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        body.setBodyType(RigidBodyType.KinematicPositionBased, true);
        body.setNextKinematicTranslation({
            x: start.x,
            y: start.y,
            z: start.z,
        });

        const tSec = performance.now() / 1000;
        dragSampleRef.current = { x: start.x, y: start.y, z: start.z, tSec };
        dragVelocityRef.current = { x: 0, y: 0, z: 0 };

        if (orbitControlsRef.current) {
            orbitControlsRef.current.enabled = false;
        }

        activePointerIdRef.current = e.nativeEvent.pointerId;
        draggingRef.current = true;
        gl.domElement.setPointerCapture(e.nativeEvent.pointerId);

        const onWindowPointerMove = (ev: PointerEvent) => {
            if (ev.pointerId !== activePointerIdRef.current) return;
            const rb = rigidBodyRef.current;
            if (!rb) return;
            const ok = clientToWorldOnCameraViewPlane(
                ev.clientX,
                ev.clientY,
                camera,
                gl.domElement,
                dragViewPlaneRef.current,
                hit,
            );
            if (!ok) return;
            const p = clampPlayAreaPosition(hit.x, hit.y, hit.z);
            rb.setNextKinematicTranslation({
                x: p.x,
                y: p.y,
                z: p.z,
            });
            const nowSec = performance.now() / 1000;
            const prev = dragSampleRef.current;
            const dt = nowSec - prev.tSec;
            if (
                prev.tSec >= 0 &&
                dt >= DRAG_VELOCITY_DT_MIN &&
                dt <= DRAG_VELOCITY_DT_MAX
            ) {
                const invDt = 1 / dt;
                dragVelocityRef.current = {
                    x: (p.x - prev.x) * invDt,
                    y: (p.y - prev.y) * invDt,
                    z: (p.z - prev.z) * invDt,
                };
            }
            dragSampleRef.current = { x: p.x, y: p.y, z: p.z, tSec: nowSec };
        };

        const onWindowPointerUp = (ev: PointerEvent) => {
            if (ev.pointerId !== activePointerIdRef.current) return;
            endDrag();
        };

        window.addEventListener("pointermove", onWindowPointerMove);
        window.addEventListener("pointerup", onWindowPointerUp);
        window.addEventListener("pointercancel", onWindowPointerUp);

        detachWindowListenersRef.current = () => {
            window.removeEventListener("pointermove", onWindowPointerMove);
            window.removeEventListener("pointerup", onWindowPointerUp);
            window.removeEventListener("pointercancel", onWindowPointerUp);
        };

        onWindowPointerMove(e.nativeEvent);
    };

    return (
        <RigidBody
            ref={rigidBodyRef}
            colliders="hull"
            position={[0, 75, 0]}
            restitution={DICE_RESTITUTION_MAX}
            friction={0.45}
            linearDamping={0.02}
            angularDamping={0.28}
        >
            <group scale={DICE_SCALE} onPointerDown={handlePointerDown}>
                <primitive object={clonedScene} castShadow receiveShadow />
            </group>
        </RigidBody>
    );
}
