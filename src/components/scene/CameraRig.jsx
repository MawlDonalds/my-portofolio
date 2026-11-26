import { useScroll } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { MathUtils } from 'three';

export const PROFILE_CAMERA_Z = 8.5;
export const SKILLS_CAMERA_Z = 42.0;
export const SKILLS_SECTION_FINAL_Z = 33.5;
export const SKILLS_SECTION_START_Z = 33.5;

export default function CameraRig({
    scrollStateRef,
    profileDomRef,
    skillsDomRef,
    dragHintDomRef,
    onSectionChange,
    scrollElRef,
}) {
    const scroll = useScroll();
    const smoothOffset = useRef(0);
    const activeSectionRef = useRef('profile');

    useEffect(() => {
        const el = scroll?.el;
        if (!el) return;

        if (scrollElRef) {
            scrollElRef.current = el;
        }

        const handleGlobalWheel = (e) => {
            if (!el.contains(e.target)) {
                el.scrollTop += e.deltaY;
            }
        };

        window.addEventListener('wheel', handleGlobalWheel, { passive: true });
        return () => {
            window.removeEventListener('wheel', handleGlobalWheel);
        };
    }, [scroll, scrollElRef]);

    useFrame((state, delta) => {
        let rawOffset = 0;
        if (scroll?.el) {
            const maxScroll = scroll.el.scrollHeight - scroll.el.clientHeight;
            rawOffset =
                maxScroll > 0
                    ? MathUtils.clamp(scroll.el.scrollTop / maxScroll, 0, 1)
                    : 0;
        } else if (scroll) {
            rawOffset = scroll.offset;
        }

        smoothOffset.current = MathUtils.damp(
            smoothOffset.current,
            rawOffset,
            6,
            delta
        );

        const t = smoothOffset.current;
        if (scrollStateRef) {
            scrollStateRef.current = t;
        }

        const easedT = t * t * (3 - 2 * t);

        // 1. Kamera bergerak mundur sepanjang sumbu Z (8.5 -> 42.0)
        const targetCameraZ = MathUtils.lerp(
            PROFILE_CAMERA_Z,
            SKILLS_CAMERA_Z,
            easedT
        );
        state.camera.position.z = MathUtils.damp(
            state.camera.position.z,
            targetCameraZ,
            7,
            delta
        );

        // Parallax halus
        const targetCameraX = state.pointer.x * 0.18;
        const targetCameraY = state.pointer.y * 0.12;
        state.camera.position.x = MathUtils.damp(
            state.camera.position.x,
            targetCameraX,
            4,
            delta
        );
        state.camera.position.y = MathUtils.damp(
            state.camera.position.y,
            targetCameraY,
            4,
            delta
        );

        // 2. Profile: Menggunakan rasio perspektif kamera 3D yang sama persis dengan kotak 3D
        // sehingga jarak teks dan kotak 3D selalu terkunci proporsional (tidak merenggang)
        if (profileDomRef?.current) {
            const perspectiveScale = PROFILE_CAMERA_Z / state.camera.position.z;
            const fadeOutProgress = MathUtils.clamp((t - 0.42) / 0.33, 0, 1);
            const profileOpacity = 1 - fadeOutProgress;

            profileDomRef.current.style.opacity = profileOpacity.toFixed(3);
            profileDomRef.current.style.transform = `scale(${perspectiveScale.toFixed(4)})`;
            profileDomRef.current.style.visibility =
                profileOpacity <= 0.01 ? 'hidden' : 'visible';
        }

        // 3. Skills: Nongol dari FULL GEDE di depan kamera (scale 2.8 -> mengecil pas ke 1.0)
        if (skillsDomRef?.current) {
            const enterProgress = MathUtils.clamp((t - 0.38) / 0.52, 0, 1);
            const easedEnter = 1 - Math.pow(1 - enterProgress, 3);

            const skillsScale = MathUtils.lerp(2.8, 1.0, easedEnter);
            const skillsTranslateY = MathUtils.lerp(80, 0, easedEnter);
            const skillsOpacity = MathUtils.clamp((t - 0.38) / 0.22, 0, 1);

            skillsDomRef.current.style.opacity = skillsOpacity.toFixed(3);
            skillsDomRef.current.style.transform = `translate3d(0, ${skillsTranslateY.toFixed(1)}px, 0) scale(${skillsScale.toFixed(3)})`;
            skillsDomRef.current.style.visibility =
                skillsOpacity <= 0.01 ? 'hidden' : 'visible';
        }

        if (dragHintDomRef?.current) {
            const hintText = dragHintDomRef.current.querySelector('.hint-text');
            if (hintText) {
                const nextText =
                    t > 0.5
                        ? 'Drag & lempar logo skill-nya'
                        : 'Drag & drop huruf-nya';
                if (hintText.textContent !== nextText) {
                    hintText.textContent = nextText;
                }
            }
        }

        const nextSection = t >= 0.5 ? 'skills' : 'profile';
        if (nextSection !== activeSectionRef.current) {
            activeSectionRef.current = nextSection;
            if (onSectionChange) {
                onSectionChange(nextSection);
            }
        }
    });

    return null;
}