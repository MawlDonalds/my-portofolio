import { useGLTF, ContactShadows, useScroll } from '@react-three/drei';
import { useThree, useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState, useEffect } from 'react';
import { Box3, Vector3, Group, Plane, Raycaster, MathUtils } from 'three';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import gsap from 'gsap';

export default function ProfileSection({ scrollStateRef }) {
    const { scene } = useGLTF('/models/alphabet-boxes.glb');
    const scroll = useScroll();
    const { camera, pointer, viewport } = useThree();

    const isMobile = viewport.width < 5.5;
    const offsetX = isMobile ? 0 : 1.8;
    const offsetY = isMobile ? -2.3 : -1.2;

    const sectionGroupRef = useRef();
    const shadowGroupRef = useRef();
    const rbRefs = useRef({});
    const boxRefs = useRef([]);
    const materialsRef = useRef([]);

    const [draggingId, setDraggingId] = useState(null);
    const [hoveredId, setHoveredId] = useState(null);
    const [isIntro, setIsIntro] = useState(true);

    const dragOffset = useRef(new Vector3());
    const dragPlane = useRef(new Plane(new Vector3(0, 0, 1), 0));
    const raycaster = useRef(new Raycaster());
    const targetPoint = useRef(new Vector3());
    const currentOpacity = useRef(1);

    const { boxes, materials } = useMemo(() => {
        const names = ['M', 'A', 'W', 'L'];
        const targetHeight = isMobile ? 0.6 : 1.0;
        const collectedMaterials = [];

        const result = names
            .map((name) => {
                const source = scene.getObjectByName(name);
                if (!source) return null;

                const object = source.clone(true);
                const wrapper = new Group();
                wrapper.add(object);
                wrapper.updateMatrixWorld(true);

                const bounds = new Box3().setFromObject(wrapper);
                const center = new Vector3();
                const size = new Vector3();
                bounds.getCenter(center);
                bounds.getSize(size);

                object.position.sub(center);

                const scale = targetHeight / size.y;
                wrapper.scale.setScalar(scale);

                wrapper.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                        if (child.material) {
                            const mat = child.material.clone();
                            mat.transparent = true;
                            mat.opacity = 1;
                            mat.depthWrite = true; // Mencegah bagian dalam kotak tembus pandang saat fade out
                            child.material = mat;
                            collectedMaterials.push(mat);
                        }
                    }
                });

                return {
                    name,
                    object: wrapper,
                    width: size.x * scale,
                    height: size.y * scale,
                    depth: size.z * scale,
                };
            })
            .filter(Boolean);

        return { boxes: result, materials: collectedMaterials };
    }, [scene, isMobile]);

    useEffect(() => {
        materialsRef.current = materials;
    }, [materials]);

    const layout = useMemo(() => {
        const find = (name) => boxes.find((b) => b.name === name);

        const M = find('M');
        const A = find('A');
        const W = find('W');
        const L = find('L');

        if (!M || !A || !W || !L) return [];

        const gap = 0.04;
        const bottomY = M.height / 2;

        return [
            {
                box: M,
                position: [-(M.width / 2 + gap / 2), bottomY, 0],
            },
            {
                box: A,
                position: [A.width / 2 + gap / 2, bottomY, 0],
            },
            {
                box: W,
                position: [0, M.height + W.height / 2, 0.05],
            },
            {
                box: L,
                position: [0, M.height + W.height + L.height / 2, 0.1],
            },
        ];
    }, [boxes]);

    useEffect(() => {
        const groups = boxRefs.current.filter(Boolean);
        if (!groups.length) return;

        const positions = groups.map((obj) => obj.position);
        positions.forEach((pos) => {
            pos.y = 5;
        });

        const tween = gsap.to(positions, {
            y: 0,
            duration: 0.8,
            stagger: 0.25,
            ease: 'bounce.out',
            delay: 0.05,
            onStart: () => {
                setIsIntro(true);
            },
            onComplete: () => {
                setIsIntro(false);
            },
        });

        return () => {
            tween.kill();
        };
    }, [layout]);

    useEffect(() => {
        if (draggingId) {
            document.body.style.cursor = 'grabbing';
        } else if (hoveredId) {
            document.body.style.cursor = 'grab';
        } else {
            document.body.style.cursor = 'auto';
        }
        return () => {
            document.body.style.cursor = 'auto';
        };
    }, [draggingId, hoveredId]);

    useEffect(() => {
        const handleMouseUp = () => setDraggingId(null);
        window.addEventListener('pointerup', handleMouseUp);
        window.addEventListener('mouseup', handleMouseUp);
        window.addEventListener('touchend', handleMouseUp);
        return () => {
            window.removeEventListener('pointerup', handleMouseUp);
            window.removeEventListener('mouseup', handleMouseUp);
            window.removeEventListener('touchend', handleMouseUp);
        };
    }, []);

    useFrame((_, delta) => {
        let offset = 0;
        if (scrollStateRef) {
            offset = scrollStateRef.current;
        } else if (scroll?.el) {
            const maxScroll = scroll.el.scrollHeight - scroll.el.clientHeight;
            offset =
                maxScroll > 0
                    ? MathUtils.clamp(scroll.el.scrollTop / maxScroll, 0, 1)
                    : 0;
        }

        // Tetap solid (opacity 1) saat awal menjauh (0 -> 0.42),
        // lalu fade-out halus ketika sudah jauh di belakang (0.42 -> 0.75)
        const fadeOutProgress = MathUtils.clamp((offset - 0.42) / 0.33, 0, 1);
        const targetOpacity = 1 - fadeOutProgress;

        currentOpacity.current = MathUtils.damp(
            currentOpacity.current,
            targetOpacity,
            8,
            delta
        );

        for (let i = 0; i < materialsRef.current.length; i++) {
            const mat = materialsRef.current[i];
            if (mat) {
                mat.opacity = currentOpacity.current;
            }
        }

        if (shadowGroupRef.current) {
            shadowGroupRef.current.visible = currentOpacity.current > 0.15;
        }

        if (sectionGroupRef.current) {
            sectionGroupRef.current.visible = currentOpacity.current > 0.01;
        }

        if (!draggingId || !rbRefs.current[draggingId]) return;
        if (offset > 0.25) {
            setDraggingId(null);
            return;
        }

        const rb = rbRefs.current[draggingId];
        rb.wakeUp();

        raycaster.current.setFromCamera(pointer, camera);
        const hit = raycaster.current.ray.intersectPlane(
            dragPlane.current,
            targetPoint.current
        );

        if (hit) {
            const currentPos = rb.translation();
            const desiredX = targetPoint.current.x + dragOffset.current.x;
            const minWorldY = offsetY + 0.45;
            const desiredY = Math.max(
                minWorldY,
                targetPoint.current.y + dragOffset.current.y
            );

            rb.setLinvel(
                {
                    x: (desiredX - currentPos.x) * 18,
                    y: (desiredY - currentPos.y) * 18,
                    z: 0,
                },
                true
            );

            const angVel = rb.angvel();
            rb.setAngvel({ x: 0, y: 0, z: angVel.z * 0.8 }, true);
        }
    });

    const leftWallX = -viewport.width / 2 - offsetX - 0.3;
    const rightWallX = viewport.width / 2 - offsetX + 0.3;

    return (
        <group ref={sectionGroupRef} position={[offsetX, offsetY, 0]}>
            <RigidBody type="fixed" position={[0, -0.1, 0]} friction={1}>
                <CuboidCollider args={[50, 0.1, 2]} />
            </RigidBody>

            <RigidBody type="fixed" position={[leftWallX, 0, 0]}>
                <CuboidCollider args={[0.2, 15, 2]} />
            </RigidBody>
            <RigidBody type="fixed" position={[rightWallX, 0, 0]}>
                <CuboidCollider args={[0.2, 15, 2]} />
            </RigidBody>

            {layout.map(({ box, position }, index) => (
                <RigidBody
                    key={`${box.name}-${isMobile ? 'm' : 'd'}`}
                    ref={(el) => (rbRefs.current[box.name] = el)}
                    type={isIntro ? 'fixed' : 'dynamic'}
                    colliders={false}
                    position={[position[0], position[1], 0]}
                    restitution={0.15}
                    friction={0.9}
                    linearDamping={1.5}
                    angularDamping={2.5}
                    enabledTranslations={[true, true, false]}
                    enabledRotations={[false, false, true]}
                    ccd={true}
                    onPointerOver={(e) => {
                        if ((scrollStateRef?.current ?? 0) > 0.25) return;
                        e.stopPropagation();
                        setHoveredId(box.name);
                    }}
                    onPointerOut={() => {
                        setHoveredId((prev) =>
                            prev === box.name ? null : prev
                        );
                    }}
                    onPointerDown={(e) => {
                        if ((scrollStateRef?.current ?? 0) > 0.25) return;
                        e.stopPropagation();
                        if (isIntro) return;
                        const rb = rbRefs.current[box.name];
                        if (rb) {
                            raycaster.current.setFromCamera(pointer, camera);
                            if (
                                raycaster.current.ray.intersectPlane(
                                    dragPlane.current,
                                    targetPoint.current
                                )
                            ) {
                                const pos = rb.translation();
                                dragOffset.current.set(
                                    pos.x - targetPoint.current.x,
                                    pos.y - targetPoint.current.y,
                                    0
                                );
                            }
                        }
                        setDraggingId(box.name);
                    }}
                >
                    <CuboidCollider
                        args={[box.width / 2, box.height / 2, box.depth / 2]}
                    />
                    <group
                        ref={(el) => (boxRefs.current[index] = el)}
                        position={[0, 5, position[2]]}
                    >
                        <primitive object={box.object} />
                    </group>
                </RigidBody>
            ))}

            <group ref={shadowGroupRef}>
                <ContactShadows
                    position={[-offsetX, -0.01, 0]}
                    opacity={0.85}
                    scale={28}
                    blur={2.2}
                    far={5}
                />
            </group>
        </group>
    );
}

useGLTF.preload('/models/alphabet-boxes.glb');