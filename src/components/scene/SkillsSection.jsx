import { useScroll } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Color,
    MathUtils,
    Mesh,
    MeshDepthMaterial,
    OrthographicCamera,
    Plane,
    PlaneGeometry,
    Raycaster,
    ShaderMaterial,
    Vector3,
    WebGLRenderTarget,
} from 'three';
import { HorizontalBlurShader, VerticalBlurShader } from 'three-stdlib';
import {
    SKILLS_SECTION_FINAL_Z,
    SKILLS_SECTION_START_Z,
} from './CameraRig';
import SkillLogo from './SkillLogo';

function SkillsFloorShadow({
    position,
    width = 24,
    height = 6,
    blur = 2.2,
    far = 5,
    opacity = 0.85,
    resolution = 256, // <-- Ubah dari 512 ke 256 (tampilan blur sama halusnya, beban GPU turun 75%)
    color = '#000000',
    visibleRef,
    isAnyHeld = false,
}) {
    const groupRef = useRef(null);
    const materialRef = useRef(null);
    const shadowCameraRef = useRef(null);
    const currentBlurRef = useRef(blur);
    const currentOpacityRef = useRef(opacity);
    const { scene, gl } = useThree();

    const [
        renderTarget,
        renderTargetBlur,
        planeGeometry,
        depthMaterial,
        blurPlane,
        horizontalBlurMaterial,
        verticalBlurMaterial,
        blurCamera,
    ] = useMemo(() => {
        const rt = new WebGLRenderTarget(resolution, resolution);
        const rtBlur = new WebGLRenderTarget(resolution, resolution);
        rt.texture.generateMipmaps = false;
        rtBlur.texture.generateMipmaps = false;

        const geom = new PlaneGeometry(width, height).rotateX(Math.PI / 2);
        const bPlane = new Mesh(geom);

        const bCam = new OrthographicCamera(
            -width / 2,
            width / 2,
            height / 2,
            -height / 2,
            -1,
            1
        );
        bCam.rotation.x = Math.PI / 2;
        bCam.updateProjectionMatrix();
        bCam.updateMatrixWorld();

        const dMat = new MeshDepthMaterial();
        dMat.depthTest = false;
        dMat.depthWrite = false;
        dMat.onBeforeCompile = (shader) => {
            shader.uniforms.ucolor = { value: new Color(color) };
            shader.fragmentShader = shader.fragmentShader.replace(
                'void main() {',
                'uniform vec3 ucolor;\nvoid main() {'
            );
            shader.fragmentShader = shader.fragmentShader.replace(
                'vec4( vec3( 1.0 - fragCoordZ ), opacity );',
                'vec4( ucolor * fragCoordZ * 2.0, ( 1.0 - fragCoordZ ) * 1.0 );'
            );
        };

        const hMat = new ShaderMaterial(HorizontalBlurShader);
        const vMat = new ShaderMaterial(VerticalBlurShader);
        hMat.depthTest = false;
        vMat.depthTest = false;

        return [rt, rtBlur, geom, dMat, bPlane, hMat, vMat, bCam];
    }, [resolution, width, height, color]);

    const blurShadows = useCallback(
        (blurAmount) => {
            blurPlane.visible = true;

            blurPlane.material = horizontalBlurMaterial;
            horizontalBlurMaterial.uniforms.tDiffuse.value =
                renderTarget.texture;
            horizontalBlurMaterial.uniforms.h.value = (blurAmount * 1) / 256;
            gl.setRenderTarget(renderTargetBlur);
            gl.render(blurPlane, blurCamera);

            blurPlane.material = verticalBlurMaterial;
            verticalBlurMaterial.uniforms.tDiffuse.value =
                renderTargetBlur.texture;
            verticalBlurMaterial.uniforms.v.value = (blurAmount * 1) / 256;
            gl.setRenderTarget(renderTarget);
            gl.render(blurPlane, blurCamera);

            blurPlane.visible = false;
        },
        [
            blurCamera,
            blurPlane,
            gl,
            horizontalBlurMaterial,
            renderTarget,
            renderTargetBlur,
            verticalBlurMaterial,
        ]
    );

    useFrame((_, delta) => {
        const isVisible = visibleRef ? visibleRef.current.visible : true;
        if (groupRef.current) {
            groupRef.current.visible = isVisible;
        }
        if (!isVisible || !shadowCameraRef.current || !groupRef.current) return;

        // Saat objek sedang di-hold, bayangan lantai menjadi lebih kuat & lebih lembut (softer)
        const targetBlur = isAnyHeld ? blur * 1.35 : blur;
        const targetOpacity = isAnyHeld ? Math.min(1, opacity + 0.12) : opacity;
        currentBlurRef.current = MathUtils.damp(
            currentBlurRef.current,
            targetBlur,
            8,
            delta
        );
        currentOpacityRef.current = MathUtils.damp(
            currentOpacityRef.current,
            targetOpacity,
            8,
            delta
        );

        if (materialRef.current) {
            materialRef.current.opacity = currentOpacityRef.current;
        }

        const initialBackground = scene.background;
        const initialOverrideMaterial = scene.overrideMaterial;

        groupRef.current.visible = false;
        scene.background = null;
        scene.overrideMaterial = depthMaterial;

        gl.setRenderTarget(renderTarget);
        gl.render(scene, shadowCameraRef.current);

        blurShadows(currentBlurRef.current);
        blurShadows(currentBlurRef.current * 0.4);

        gl.setRenderTarget(null);
        groupRef.current.visible = true;
        scene.overrideMaterial = initialOverrideMaterial;
        scene.background = initialBackground;
    });

    return (
        <group ref={groupRef} position={position} rotation-x={Math.PI / 2}>
            <mesh
                geometry={planeGeometry}
                scale={[1, -1, 1]}
                rotation={[-Math.PI / 2, 0, 0]}
            >
                <meshBasicMaterial
                    ref={materialRef}
                    transparent
                    map={renderTarget.texture}
                    opacity={opacity}
                    depthWrite={false}
                />
            </mesh>
            <orthographicCamera
                ref={shadowCameraRef}
                args={[-width / 2, width / 2, height / 2, -height / 2, 0, far]}
            />
        </group>
    );
}

// 9 Asset .glb + 8 Balok 3D Prosedural, masing-masing memiliki id yang cocok dengan src/data/skills.ts
const SKILLS_DATA = [
    { id: 'javascript', name: 'JavaScript', logoUrl: '/models/skills/js-logo.glb' },
    { id: 'typescript', name: 'TypeScript', logoUrl: '/models/skills/ts-logo.glb' },
    { id: 'python', name: 'Python', logoUrl: '/models/skills/python-logo.glb' },
    { id: 'nodejs', name: 'Node.js', logoUrl: '/models/skills/node-js-logo.glb' },
    { id: 'react', name: 'React', logoUrl: '/models/skills/react_logo.glb' },
    { id: 'laravel', name: 'Laravel', logoUrl: '/models/skills/laravel.glb' },
    { id: 'docker', name: 'Docker', logoUrl: '/models/skills/docker-logo.glb' },
    { id: 'git', name: 'Git', logoUrl: '/models/skills/git.glb' },
    { id: 'github', name: 'GitHub', logoUrl: '/models/skills/github.glb' },

    { id: 'postgresql', name: 'PostgreSQL', type: 'postgresql', color: '#336791' },
    { id: 'mysql', name: 'MySQL', type: 'mysql', color: '#00618A' },
    { id: 'nextjs', name: 'Next.js', type: 'nextjs', color: '#111111' },
    { id: 'kotlin', name: 'Kotlin', type: 'kotlin', color: '#7F52FF' },
    { id: 'postman', name: 'Postman', type: 'postman', color: '#FF6C37' },
    { id: 'langchain', name: 'LangChain', type: 'langchain', color: '#1C3C3C' },
    { id: 'llm', name: 'LLM', type: 'llm', color: '#5B21B6' },
    { id: 'ai', name: 'AI', type: 'ai', color: '#0F172A' },
];

export default function SkillsSection({ scrollStateRef }) {
    const scroll = useScroll();
    const { camera, pointer, viewport } = useThree();

    const isMobile = viewport.width < 5.5;
    const floorY = isMobile ? -2.35 : -2.15;
    const boxSize = isMobile ? 0.62 : 0.88;

    const hasTriggeredRef = useRef(false);
    const sectionStateRef = useRef({
        z: SKILLS_SECTION_START_Z,
        scale: 1.0,
        visible: false,
    });

    const [dropActive, setDropActive] = useState(false);
    const [resetCount, setResetCount] = useState(0);
    const [heldSkillId, setHeldSkillId] = useState(null);

    const draggedRbRef = useRef(null);
    const dragOffset = useRef(new Vector3());
    const dragPlane = useRef(
        new Plane(new Vector3(0, 0, 1), -SKILLS_SECTION_FINAL_Z)
    );
    const raycaster = useRef(new Raycaster());
    const targetPoint = useRef(new Vector3());
    const hoveredSetRef = useRef(new Set());

    const handleStartDrag = useCallback(
        (skillId, rb) => {
            if (!rb) return;
            draggedRbRef.current = rb;
            setHeldSkillId(skillId);
            document.body.style.cursor = 'grabbing';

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
        },
        [camera, pointer]
    );

    const handleHoverChange = useCallback((skillId, isHovering) => {
        if (isHovering) {
            hoveredSetRef.current.add(skillId);
        } else {
            hoveredSetRef.current.delete(skillId);
        }
        if (!draggedRbRef.current) {
            document.body.style.cursor =
                hoveredSetRef.current.size > 0 ? 'grab' : 'auto';
        }
    }, []);

    useEffect(() => {
        const handlePointerUp = () => {
            if (draggedRbRef.current) {
                draggedRbRef.current = null;
                setHeldSkillId(null);
                document.body.style.cursor =
                    hoveredSetRef.current.size > 0 ? 'grab' : 'auto';
            }
        };
        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('mouseup', handlePointerUp);
        window.addEventListener('touchend', handlePointerUp);
        window.addEventListener('touchcancel', handlePointerUp);
        return () => {
            window.removeEventListener('pointerup', handlePointerUp);
            window.removeEventListener('mouseup', handlePointerUp);
            window.removeEventListener('touchend', handlePointerUp);
            window.removeEventListener('touchcancel', handlePointerUp);
        };
    }, []);

    useFrame(() => {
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

        const isVisible = camera.position.z > SKILLS_SECTION_FINAL_Z + 1.0;
        sectionStateRef.current.scale = 1.0;
        sectionStateRef.current.visible = isVisible;

        if (offset > 0.7 && !hasTriggeredRef.current) {
            hasTriggeredRef.current = true;
            setDropActive(true);
        } else if (offset < 0.35 && hasTriggeredRef.current) {
            hasTriggeredRef.current = false;
            setDropActive(false);
            setHeldSkillId(null);
            draggedRbRef.current = null;
            setResetCount((prev) => prev + 1);
        }

        if (draggedRbRef.current) {
            const rb = draggedRbRef.current;
            rb.wakeUp();

            raycaster.current.setFromCamera(pointer, camera);
            const hit = raycaster.current.ray.intersectPlane(
                dragPlane.current,
                targetPoint.current
            );

            if (hit) {
                const currentPos = rb.translation();
                const maxDragX = Math.max(1.5, viewport.width / 2 - boxSize * 0.7);
                const desiredX = MathUtils.clamp(
                    targetPoint.current.x + dragOffset.current.x,
                    -maxDragX,
                    maxDragX
                );
                const minY = floorY + boxSize * 0.55;
                const maxY = viewport.height / 2 - boxSize * 0.5;
                const desiredY = MathUtils.clamp(
                    targetPoint.current.y + dragOffset.current.y,
                    minY,
                    maxY
                );

                // Batasi kecepatan maksimum drag agar tidak menembus objek lain
                const velX = MathUtils.clamp((desiredX - currentPos.x) * 16, -20, 20);
                const velY = MathUtils.clamp((desiredY - currentPos.y) * 16, -20, 20);

                rb.setLinvel({ x: velX, y: velY, z: 0 }, true);

                const angVel = rb.angvel();
                rb.setAngvel({ x: 0, y: 0, z: angVel.z * 0.8 }, true);
            }
        }
    });

    const halfWidth = Math.max(1.8, viewport.width / 2 - 0.25);
    const wallThickness = 2.0; // Dinding tebal 2.0 unit agar mustahil ditembus

    return (
        <group>
            <pointLight
                position={[4, 7, SKILLS_SECTION_FINAL_Z + 6]}
                intensity={6}
                distance={35}
                decay={1.5}
            />

            {/* Lantai dipertebal */}
            <RigidBody
                type="fixed"
                position={[0, floorY - 1.0, SKILLS_SECTION_FINAL_Z]}
                friction={0.95}
            >
                <CuboidCollider args={[30, 1.0, 4]} />
            </RigidBody>

            {/* Dinding kiri & kanan ekstra tebal */}
            <RigidBody
                type="fixed"
                position={[-(halfWidth + wallThickness), 0, SKILLS_SECTION_FINAL_Z]}
                friction={0.5}
            >
                <CuboidCollider args={[wallThickness, 25, 4]} />
            </RigidBody>
            <RigidBody
                type="fixed"
                position={[halfWidth + wallThickness, 0, SKILLS_SECTION_FINAL_Z]}
                friction={0.5}
            >
                <CuboidCollider args={[wallThickness, 25, 4]} />
            </RigidBody>

            <SkillsFloorShadow
                position={[0, floorY + 0.01, SKILLS_SECTION_FINAL_Z]}
                width={22}
                height={4}
                blur={2.2}
                far={5}
                opacity={0.85}
                visibleRef={sectionStateRef}
                isAnyHeld={Boolean(heldSkillId)}
            />

            {SKILLS_DATA.map((skill, index) => (
                <SkillLogo
                    key={skill.id}
                    skill={skill}
                    index={index}
                    active={dropActive}
                    resetCount={resetCount}
                    sectionZ={SKILLS_SECTION_FINAL_Z}
                    spreadWidth={viewport.width}
                    boxSize={boxSize}
                    sectionStateRef={sectionStateRef}
                    isHeld={heldSkillId === skill.id}
                    onStartDrag={handleStartDrag}
                    onHoverChange={handleHoverChange}
                />
            ))}
        </group>
    );
}