import { Canvas } from '@react-three/fiber';
import { ScrollControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { Suspense, useRef } from 'react';
import CameraRig, { PROFILE_CAMERA_Z } from './scene/CameraRig';
import ProfileSection from './scene/ProfileSection';
import SkillsSection from './scene/SkillsSection';

export default function ProfileScene({
    profileDomRef,
    skillsDomRef,
    dragHintDomRef,
    onSectionChange,
    scrollElRef,
}) {
    const scrollStateRef = useRef(0);

    return (
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>
            <Canvas
                camera={{ position: [0, 0, PROFILE_CAMERA_Z], fov: 45 }}
                shadows
                dpr={[1, 2]}
                gl={{ alpha: true, antialias: true }}
                style={{ width: '100%', height: '100%' }}
            >
                <Suspense fallback={null}>
                    <ambientLight intensity={1.55} />
                    <directionalLight
                        position={[4, 8, 12]}
                        intensity={2.4}
                        castShadow
                    />
                    <directionalLight position={[-5, 6, 36]} intensity={1.4} />

                    <ScrollControls pages={2} damping={0.18}>
                        <CameraRig
                            scrollStateRef={scrollStateRef}
                            profileDomRef={profileDomRef}
                            skillsDomRef={skillsDomRef}
                            dragHintDomRef={dragHintDomRef}
                            onSectionChange={onSectionChange}
                            scrollElRef={scrollElRef}
                        />

                        <Physics gravity={[0, -18, 0]}>
                            <ProfileSection scrollStateRef={scrollStateRef} />
                            <SkillsSection scrollStateRef={scrollStateRef} />
                        </Physics>
                    </ScrollControls>
                </Suspense>
            </Canvas>
        </div>
    );
}