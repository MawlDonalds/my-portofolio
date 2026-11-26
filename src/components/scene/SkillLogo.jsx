import { Html, RoundedBox, useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import {
    RigidBody,
    CuboidCollider,
    CylinderCollider,
} from '@react-three/rapier';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Box3,
    Vector3,
    Group,
    Quaternion,
    Euler,
    MeshStandardMaterial,
    DoubleSide,
    CanvasTexture,
    SRGBColorSpace,
    MathUtils,
} from 'three';
import { SKILLS_INFO_BY_ID } from '../../data/skills';

const LEVEL_DOTS_MAP = {
    Beginner: 1,
    Intermediate: 2,
    Advanced: 3,
};

// Daftar logo yang bentuknya bundar / tanda tambah (+) agar memakai CylinderCollider (tidak mengambang di pojok & 1000x lebih ringan dari hull)
const ROUND_COLLIDER_IDS = new Set(['python', 'react', 'github', 'git']);

// Reusable Quaternion & Euler agar tidak membuat objek baru (garbage collection) di dalam useFrame
const tempQuat = new Quaternion();

let sharedHoldShadowTexture = null;
function getHoldShadowTexture() {
    if (sharedHoldShadowTexture) return sharedHoldShadowTexture;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.18)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    sharedHoldShadowTexture = new CanvasTexture(canvas);
    sharedHoldShadowTexture.needsUpdate = true;
    return sharedHoldShadowTexture;
}

function createProceduralSkillTexture(skill) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.scale(0.5, 0.5);
    const type = (skill.type || skill.name || '').toLowerCase();

    ctx.clearRect(0, 0, 512, 512);

    const drawDatabaseIcon = (cx, cy, w, h, strokeColor, fillColor) => {
        const rx = w / 2;
        const ry = 26;
        ctx.fillStyle = fillColor;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 14;

        ctx.beginPath();
        ctx.moveTo(cx - rx, cy - h / 2);
        ctx.lineTo(cx - rx, cy + h / 2);
        ctx.ellipse(cx, cy + h / 2, rx, ry, 0, Math.PI, 0, true);
        ctx.lineTo(cx + rx, cy - h / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(cx, cy - h / 2, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        [-h * 0.16, h * 0.18].forEach((offsetY) => {
            ctx.beginPath();
            ctx.ellipse(cx, cy + offsetY, rx, ry, 0, 0, Math.PI);
            ctx.stroke();
        });
    };

    if (type.includes('postgres')) {
        drawDatabaseIcon(256, 200, 190, 150, '#FFFFFF', '#254E70');
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 58px Poppins, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PG', 256, 218);
        ctx.font = '700 52px Poppins, Arial, sans-serif';
        ctx.fillText('PostgreSQL', 256, 415);
    } else if (type.includes('mysql')) {
        drawDatabaseIcon(256, 195, 190, 145, '#F29111', '#004E70');
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 52px Poppins, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SQL', 256, 215);
        ctx.fillStyle = '#F29111';
        ctx.font = '800 62px Poppins, Arial, sans-serif';
        ctx.fillText('MySQL', 256, 415);
    } else if (type.includes('next')) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.arc(256, 210, 115, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 24;
        ctx.beginPath();
        ctx.moveTo(205, 270);
        ctx.lineTo(205, 150);
        ctx.lineTo(325, 305);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(295, 150);
        ctx.lineTo(295, 245);
        ctx.stroke();

        ctx.font = '700 54px Poppins, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('NEXT.JS', 256, 420);
    } else if (type.includes('kotlin')) {
        const grad = ctx.createLinearGradient(150, 100, 360, 310);
        grad.addColorStop(0, '#F88909');
        grad.addColorStop(0.5, '#E44857');
        grad.addColorStop(1, '#FFFFFF');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(160, 105);
        ctx.lineTo(355, 105);
        ctx.lineTo(255, 205);
        ctx.lineTo(355, 305);
        ctx.lineTo(160, 305);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 58px Poppins, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Kotlin', 256, 420);
    } else if (type.includes('postman')) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.arc(256, 205, 100, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(190, 265);
        ctx.lineTo(320, 145);
        ctx.lineTo(285, 245);
        ctx.lineTo(240, 220);
        ctx.closePath();
        ctx.fill();

        ctx.font = '700 56px Poppins, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Postman', 256, 420);
    } else if (type.includes('langchain')) {
        ctx.strokeStyle = '#A3E635';
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';

        ctx.save();
        ctx.translate(220, 195);
        ctx.rotate(-Math.PI / 5);
        ctx.strokeRect(-55, -32, 110, 64);
        ctx.restore();

        ctx.strokeStyle = '#FFFFFF';
        ctx.save();
        ctx.translate(292, 225);
        ctx.rotate(-Math.PI / 5);
        ctx.strokeRect(-55, -32, 110, 64);
        ctx.restore();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 52px Poppins, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('LangChain', 256, 420);
    } else if (type.includes('llm')) {
        const nodes = [
            [165, 145],
            [165, 245],
            [256, 115],
            [256, 195],
            [256, 275],
            [347, 145],
            [347, 245],
        ];
        ctx.strokeStyle = '#C4B5FD';
        ctx.lineWidth = 8;
        nodes.forEach(([x1, y1], i) => {
            nodes.slice(i + 1).forEach(([x2, y2]) => {
                if (Math.abs(x1 - x2) <= 100) {
                    ctx.beginPath();
                    ctx.moveTo(x1, y1);
                    ctx.lineTo(x2, y2);
                    ctx.stroke();
                }
            });
        });
        nodes.forEach(([x, y]) => {
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(x, y, 18, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 84px Poppins, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('LLM', 256, 420);
    } else {
        const drawStar = (cx, cy, r) => {
            ctx.beginPath();
            ctx.moveTo(cx, cy - r);
            ctx.quadraticCurveTo(cx, cy, cx + r, cy);
            ctx.quadraticCurveTo(cx, cy, cx, cy + r);
            ctx.quadraticCurveTo(cx, cy, cx - r, cy);
            ctx.quadraticCurveTo(cx, cy, cx, cy - r);
            ctx.closePath();
            ctx.fill();
        };

        ctx.fillStyle = '#38BDF8';
        drawStar(235, 195, 105);
        ctx.fillStyle = '#34D399';
        drawStar(330, 125, 45);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 92px Poppins, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(skill.name || 'AI', 256, 425);
    }

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
}

function CodeLogoMesh({ skill, boxSize }) {
    const accentColor = skill.color || '#1E293B';
    const texture = useMemo(() => createProceduralSkillTexture(skill), [skill]);

    const depth = boxSize * 0.26;
    const planeSize = boxSize * 0.86;

    return (
        <group>
            <RoundedBox
                args={[boxSize, boxSize, depth]}
                radius={boxSize * 0.14}
                smoothness={2}
            >
                <meshStandardMaterial
                    color={accentColor}
                    roughness={0.42}
                    metalness={0.1}
                />
            </RoundedBox>

            <mesh position={[0, 0, depth / 2 + 0.004]}>
                <planeGeometry args={[planeSize, planeSize]} />
                <meshStandardMaterial
                    map={texture}
                    transparent
                    roughness={0.35}
                    metalness={0.05}
                />
            </mesh>

            <mesh
                position={[0, 0, -(depth / 2 + 0.004)]}
                rotation={[0, Math.PI, 0]}
            >
                <planeGeometry args={[planeSize, planeSize]} />
                <meshStandardMaterial
                    map={texture}
                    transparent
                    roughness={0.35}
                    metalness={0.05}
                />
            </mesh>
        </group>
    );
}

function GltfLogoMesh({ modelPath, boxSize, color }) {
    const { scene } = useGLTF(modelPath);

    const logoModel = useMemo(() => {
        const clone = scene.clone(true);

        clone.traverse((child) => {
            if (
                !child.isMesh &&
                Math.abs(child.rotation.y) > 0.3 &&
                Math.abs(child.rotation.y) < 1.0
            ) {
                child.rotation.y = 0;
            }

            if (child.isMesh) {
                if (child.material) {
                    if (child.material.transmission > 0) {
                        child.material = new MeshStandardMaterial({
                            color: color || '#24292e',
                            roughness: 0.4,
                            metalness: 0.15,
                            side: DoubleSide,
                        });
                    } else {
                        const mat = child.material.clone();
                        if (mat.emissive) {
                            mat.emissive.setRGB(0, 0, 0);
                        }
                        mat.roughness = Math.min(mat.roughness ?? 0.5, 0.5);
                        child.material = mat;
                    }
                }
            }
        });

        const wrapper = new Group();
        wrapper.add(clone);
        wrapper.updateMatrixWorld(true);

        let bounds = new Box3().setFromObject(wrapper);
        const center = new Vector3();
        const size = new Vector3();
        bounds.getSize(size);

        if (size.x < size.z * 0.6) {
            clone.rotation.y = -Math.PI / 2;
            wrapper.updateMatrixWorld(true);
            bounds = new Box3().setFromObject(wrapper);
            bounds.getSize(size);
        }

        bounds.getCenter(center);
        clone.position.sub(center);

        const maxDim = Math.max(size.x, size.y, 0.001);
        const scale = boxSize / maxDim;
        const isThinModel = size.z < maxDim * 0.2;
        const depthScale = isThinModel ? scale * 2.4 : scale;
        wrapper.scale.set(scale, scale, depthScale);
        wrapper.updateMatrixWorld(true);

        return wrapper;
    }, [scene, boxSize, color]);

    return <primitive object={logoModel} />;
}

export default function SkillLogo({
    skill,
    index,
    active,
    resetCount,
    sectionZ,
    spreadWidth,
    boxSize,
    sectionStateRef,
    isHeld = false,
    onStartDrag,
    onHoverChange,
}) {
    const rbRef = useRef(null);
    const visualGroupRef = useRef(null);
    const holdEffectGroupRef = useRef(null);
    const holdShadowMatRef = useRef(null);
    const bubbleAnchorRef = useRef(null);

    const holdScaleRef = useRef(1);
    const holdTiltXRef = useRef(0);
    const holdTiltYRef = useRef(0);
    const holdTiltZRef = useRef(0);
    const holdShadowOpacityRef = useRef(0);
    const placementRef = useRef('top');

    const [bubbleMounted, setBubbleMounted] = useState(false);
    const [bubbleVisible, setBubbleVisible] = useState(false);
    const [placement, setPlacement] = useState('top');

    const { viewport } = useThree();

    const skillId = skill.id || skill.name.toLowerCase();
    const skillInfo = SKILLS_INFO_BY_ID[skillId] || {
        id: skillId,
        name: skill.name,
        category: 'Technology',
        level: 'Intermediate',
        projects: 5,
    };
    const filledDots = LEVEL_DOTS_MAP[skillInfo.level] || 2;
    const ariaLabel = `${skillInfo.name}, ${skillInfo.category}, Level: ${skillInfo.level}, Used in ${skillInfo.projects} projects`;

    const hasGltfModel = Boolean(
        skill.logoUrl && skill.logoUrl.endsWith('.glb')
    );
    const useRoundCollider = ROUND_COLLIDER_IDS.has(skillId);
    const holdShadowTexture = useMemo(() => getHoldShadowTexture(), []);

    useEffect(() => {
        let fadeTimer;
        let unmountTimer;
        let rafId;

        if (isHeld) {
            setBubbleMounted(true);
            rafId = requestAnimationFrame(() => {
                setBubbleVisible(true);
            });
        } else if (bubbleMounted) {
            fadeTimer = setTimeout(() => {
                setBubbleVisible(false);
                unmountTimer = setTimeout(() => {
                    setBubbleMounted(false);
                }, 480);
            }, 900);
        }

        return () => {
            if (rafId) cancelAnimationFrame(rafId);
            if (fadeTimer) clearTimeout(fadeTimer);
            if (unmountTimer) clearTimeout(unmountTimer);
        };
    }, [isHeld, bubbleMounted]);

    const spawnConfig = useMemo(() => {
        const cols = 5;
        const col = index % cols;
        const row = Math.floor(index / cols);
        const safeSpread = Math.max(2.4, spreadWidth * 0.68);
        const colSpacing = safeSpread / cols;
        const baseX = (col - (cols - 1) / 2) * colSpacing;
        const jitterX = (Math.random() - 0.5) * (colSpacing * 0.35);
        const randomX = baseX + jitterX;
        // Jarak vertikal antar baris dibuat 1.35 unit (lebih besar dari boxSize 0.88) agar bebas tabrakan di udara
        const startY = 5.2 + row * 1.35 + col * 0.22;
        const randomRotZ = (Math.random() - 0.5) * 1.2;
        const randomAngVelZ = (Math.random() - 0.5) * 2.0;
        const delayMs = index * 90;
        return {
            x: randomX,
            y: startY,
            rotZ: randomRotZ,
            angVelZ: randomAngVelZ,
            delayMs,
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [index, resetCount, spreadWidth]);
    useEffect(() => {
        const rb = rbRef.current;
        if (!rb) return;
        const quat = new Quaternion().setFromEuler(
            new Euler(0, 0, spawnConfig.rotZ)
        );
        const parkAboveScreen = () => {
            if (!rbRef.current) return;
            rbRef.current.setBodyType(2, true); // 2 = kinematicPosition (tidak akan saling mental saat parkir di atas)
            rbRef.current.setGravityScale(0, true);
            rbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
            rbRef.current.setAngvel({ x: 0, y: 0, z: 0 }, true);
            rbRef.current.setTranslation(
                { x: spawnConfig.x, y: spawnConfig.y, z: sectionZ },
                true
            );
            rbRef.current.setRotation(quat, true);
        };
        parkAboveScreen();
        if (!active) {
            return;
        }
        const timer = setTimeout(() => {
            if (!rbRef.current) return;
            rbRef.current.setBodyType(0, true); // 0 = dynamic saat gilirannya jatuh
            rbRef.current.setTranslation(
                { x: spawnConfig.x, y: spawnConfig.y, z: sectionZ },
                true
            );
            rbRef.current.setRotation(quat, true);
            rbRef.current.setLinvel(
                { x: (Math.random() - 0.5) * 0.4, y: -1.2, z: 0 },
                true
            );
            rbRef.current.setAngvel(
                { x: 0, y: 0, z: spawnConfig.angVelZ },
                true
            );
            rbRef.current.setGravityScale(1, true);
            rbRef.current.wakeUp();
        }, spawnConfig.delayMs);
        return () => clearTimeout(timer);
    }, [active, spawnConfig, sectionZ]);
    useFrame((_, delta) => {
        if (!sectionStateRef?.current || !visualGroupRef.current) return;
        const { visible } = sectionStateRef.current;
        visualGroupRef.current.visible = visible;
        if (!visible) return;
        // SAFETY NET: Jika ada logo yang terpental keluar batas layar / jatuh ke bawah lantai, otomatis kembalikan dari atas
        if (active && rbRef.current) {
            const pos = rbRef.current.translation();
            const maxBoundX = viewport.width / 2 + 1.5;
            if (pos.y < -5.0 || Math.abs(pos.x) > maxBoundX || pos.y > 18.0) {
                rbRef.current.setLinvel({ x: 0, y: -1.0, z: 0 }, true);
                rbRef.current.setAngvel({ x: 0, y: 0, z: 0 }, true);
                rbRef.current.setTranslation(
                    {
                        x: MathUtils.clamp(spawnConfig.x, -2, 2),
                        y: 4.8,
                        z: sectionZ,
                    },
                    true
                );
            }
        }
        if (
            isHeld ||
            bubbleMounted ||
            Math.abs(holdScaleRef.current - 1.0) > 0.001
        ) {
            const targetScale = isHeld ? 1.08 : 1.0;
            const targetTiltX = isHeld ? -0.14 : 0;
            const targetTiltY = isHeld ? 0.16 : 0;
            const targetTiltZ = isHeld ? 0.07 : 0;
            const targetShadowOpacity = isHeld ? 0.9 : 0;
            holdScaleRef.current = MathUtils.damp(
                holdScaleRef.current,
                targetScale,
                14,
                delta
            );
            holdTiltXRef.current = MathUtils.damp(
                holdTiltXRef.current,
                targetTiltX,
                12,
                delta
            );
            holdTiltYRef.current = MathUtils.damp(
                holdTiltYRef.current,
                targetTiltY,
                12,
                delta
            );
            holdTiltZRef.current = MathUtils.damp(
                holdTiltZRef.current,
                targetTiltZ,
                12,
                delta
            );
            holdShadowOpacityRef.current = MathUtils.damp(
                holdShadowOpacityRef.current,
                targetShadowOpacity,
                12,
                delta
            );
            if (holdEffectGroupRef.current) {
                holdEffectGroupRef.current.scale.setScalar(
                    holdScaleRef.current
                );
                holdEffectGroupRef.current.rotation.set(
                    holdTiltXRef.current,
                    holdTiltYRef.current,
                    holdTiltZRef.current
                );
            }
            if (holdShadowMatRef.current) {
                holdShadowMatRef.current.opacity = holdShadowOpacityRef.current;
            }
        }
        if (bubbleMounted && rbRef.current && bubbleAnchorRef.current) {
            const rot = rbRef.current.rotation();
            tempQuat.set(rot.x, rot.y, rot.z, rot.w).invert();
            bubbleAnchorRef.current.quaternion.copy(tempQuat);
            const pos = rbRef.current.translation();
            const halfW = viewport.width / 2;
            const halfH = viewport.height / 2;
            let nextPlacement = 'top';
            if (pos.y > halfH - 1.55) {
                nextPlacement = 'bottom';
            } else if (pos.x < -halfW + 1.45) {
                nextPlacement = 'right';
            } else if (pos.x > halfW - 1.45) {
                nextPlacement = 'left';
            }
            if (nextPlacement !== placementRef.current) {
                placementRef.current = nextPlacement;
                setPlacement(nextPlacement);
            }
        }
    });

    const halfBox = boxSize * 0.46;
    const halfDepth = boxSize * 0.14;

    return (
        <RigidBody
            ref={rbRef}
            colliders={false}
            position={[spawnConfig.x, spawnConfig.y, sectionZ]}
            rotation={[0, 0, spawnConfig.rotZ]}
            gravityScale={0}
            restitution={0.28}
            friction={0.85}
            linearDamping={1.2}
            angularDamping={2.0}
            enabledTranslations={[true, true, false]}
            enabledRotations={[false, false, true]}
            ccd={true}
            onPointerOver={(e) => {
                e.stopPropagation();
                if (onHoverChange) onHoverChange(skillId, true);
            }}
            onPointerOut={() => {
                if (onHoverChange) onHoverChange(skillId, false);
            }}
            onPointerDown={(e) => {
                e.stopPropagation();
                if (onStartDrag && rbRef.current) {
                    onStartDrag(skillId, rbRef.current);
                }
            }}
        >
            {/* Collider primitif ringan (tanpa proses QuickHull 97.000 vertices) */}
            {useRoundCollider ? (
                <CylinderCollider
                    args={[halfDepth, halfBox]}
                    rotation={[Math.PI / 2, 0, 0]}
                />
            ) : (
                <CuboidCollider args={[halfBox, halfBox, halfDepth]} />
            )}

            <group ref={visualGroupRef}>
                <group ref={holdEffectGroupRef}>
                    {hasGltfModel ? (
                        <GltfLogoMesh
                            modelPath={skill.logoUrl}
                            boxSize={boxSize}
                            color={skill.color}
                        />
                    ) : (
                        <CodeLogoMesh skill={skill} boxSize={boxSize} />
                    )}
                </group>

                {bubbleMounted && (
                    <group ref={bubbleAnchorRef}>
                        <mesh
                            position={[0, -boxSize * 0.62, -0.1]}
                            scale={[1.45, 0.42, 1]}
                        >
                            <planeGeometry args={[boxSize, boxSize]} />
                            <meshBasicMaterial
                                ref={holdShadowMatRef}
                                map={holdShadowTexture}
                                transparent
                                opacity={0}
                                depthWrite={false}
                            />
                        </mesh>

                        <Html
                            center
                            position={[0, 0, 0]}
                            zIndexRange={[100, 0]}
                            style={{ pointerEvents: 'none' }}
                        >
                            <div
                                role="region"
                                aria-label={ariaLabel}
                                style={{ pointerEvents: 'none' }}
                            >
                                <div
                                    className={`skill-info-bubble placement-${placement} ${bubbleVisible ? 'is-visible' : ''
                                        }`}
                                >
                                    <div className="skill-bubble-name">
                                        {skillInfo.name}
                                    </div>
                                    <div className="skill-bubble-category">
                                        {skillInfo.category}
                                    </div>
                                    <div className="skill-bubble-level">
                                        <span
                                            className="skill-level-dots"
                                            aria-hidden="true"
                                        >
                                            {[1, 2, 3].map((dot) => (
                                                <span
                                                    key={dot}
                                                    className={`skill-level-dot ${dot <= filledDots
                                                        ? 'filled'
                                                        : ''
                                                        }`}
                                                />
                                            ))}
                                        </span>
                                        <span className="skill-level-label">
                                            {skillInfo.level}
                                        </span>
                                    </div>
                                    <div className="skill-bubble-projects">
                                        Used in {skillInfo.projects} projects
                                    </div>
                                    <span
                                        className="skill-bubble-pointer"
                                        aria-hidden="true"
                                    />
                                </div>
                            </div>
                        </Html>
                    </group>
                )}
            </group>
        </RigidBody>
    );
}