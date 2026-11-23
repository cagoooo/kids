import React, { createContext, useContext, useState, useEffect } from "react";

interface SoundContextType {
    isMuted: boolean;
    toggleMute: () => void;
    playClick: () => void;
    playHover: () => void;
    playCorrect: () => void;
    playWrong: () => void;
}

const SoundContext = createContext<SoundContextType | undefined>(undefined);

// 全站共用單一 AudioContext（瀏覽器對數量有上限，不可每次播放都新建）
let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
        sharedAudioCtx = new AudioContextClass() as AudioContext;
    }
    const ctx = sharedAudioCtx as AudioContext;
    if (ctx.state === "suspended") {
        ctx.resume().catch(() => { });
    }
    return ctx;
}

// 手機震動回饋（裝置不支援時略過）
function vibrate(pattern: number | number[]) {
    try {
        if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
            navigator.vibrate(pattern);
        }
    } catch {
        // 忽略震動錯誤
    }
}

export function SoundProvider({ children }: { children: React.ReactNode }) {
    const [isMuted, setIsMuted] = useState(() => {
        const saved = localStorage.getItem("kidszone_muted");
        return saved ? JSON.parse(saved) : false;
    });

    useEffect(() => {
        localStorage.setItem("kidszone_muted", JSON.stringify(isMuted));
    }, [isMuted]);

    // Mobile Audio Unlock
    useEffect(() => {
        const unlockAudio = () => {
            const ctx = getAudioContext();
            if (ctx) {
                // Create a silent buffer to wake up the audio engine
                const buffer = ctx.createBuffer(1, 1, 22050);
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                source.start(0);
            }
        };

        document.addEventListener('touchstart', unlockAudio, { once: true });
        document.addEventListener('click', unlockAudio, { once: true });
        return () => {
            document.removeEventListener('touchstart', unlockAudio);
            document.removeEventListener('click', unlockAudio);
        };
    }, []);

    const toggleMute = () => setIsMuted(!isMuted);

    // Placeholder sound functions - in a real app, these would play audio files
    // We can use the Web Audio API or HTML5 Audio here later
    const playTone = (type: "sine" | "sawtooth", freq: number, duration: number, endFreq?: number) => {
        if (isMuted) return;
        try {
            const ctx = getAudioContext();
            if (!ctx) return;

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.type = type;
            osc.frequency.setValueAtTime(freq, ctx.currentTime);
            if (endFreq) {
                osc.frequency.setValueAtTime(endFreq, ctx.currentTime + 0.1);
            }

            gain.gain.setValueAtTime(0.1, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + duration);

            osc.start();
            osc.stop(ctx.currentTime + duration);
        } catch (e) {
            // Silently fail on audio errors to prevent crash
            console.warn("Audio play failed", e);
        }
    };

    const playClick = () => playTone("sine", 440, 0.1);

    const playHover = () => {
        if (isMuted) return;
        playTone("sine", 880, 0.05); // Higher pitch, shorter duration for hover
    };

    const playCorrect = () => {
        if (isMuted) return;
        playTone("sine", 523.25, 0.3, 659.25); // C5 -> E5 sequence simulated poorly here, but good enough for now
        vibrate(40);
    };

    const playWrong = () => {
        playTone("sawtooth", 200, 0.3);
        if (!isMuted) vibrate([60, 40, 60]);
    };

    return (
        <SoundContext.Provider value={{ isMuted, toggleMute, playClick, playHover, playCorrect, playWrong }}>
            {children}
        </SoundContext.Provider>
    );
}

export function useSound() {
    const context = useContext(SoundContext);
    if (context === undefined) {
        throw new Error("useSound must be used within a SoundProvider");
    }
    return context;
}
