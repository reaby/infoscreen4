"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useSocket } from "../hooks/useSocket";

const DEFAULT_DURATION_SECONDS = 10;

const inputStyle = { padding: "8px", background: "#3a3a3a", color: "white", border: "1px solid #555", fontSize: 14 };

export interface ShowOnceDialogProps {
    bundle: string;
    /** The slide as it is on the canvas right now, unsaved changes included. */
    getSlideJson: () => object;
    onClose: () => void;
}

/** Sends the editor's current slide to a display once, without saving it. */
export default function ShowOnceDialog({ bundle, getSlideJson, onClose }: ShowOnceDialogProps) {
    const { connected, state, showTemporarySlide } = useSocket("admin");
    const [chosenDisplayId, setChosenDisplayId] = useState<string | null>(null);
    const [duration, setDuration] = useState(DEFAULT_DURATION_SECONDS);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const displays = state.displayConfigs;
    const displayId = chosenDisplayId ?? displays[0]?.id ?? "";
    const validDuration = Number.isFinite(duration) && duration >= 0;
    const canSend = connected && !!displayId && validDuration && !sending;

    const handleSend = async () => {
        if (!canSend) return;
        setSending(true);
        setError(null);
        try {
            await showTemporarySlide(displayId, bundle, getSlideJson(), duration);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not show the slide");
            setSending(false);
        }
    };

    return (
        <div className="slide-picker-overlay" onClick={onClose}>
            <div className="slide-picker-modal" onClick={(e) => e.stopPropagation()} style={{ width: 380 }}>
                <div className="slide-picker-header">
                    <span>Show once on display</span>
                    <button className="toolbar-btn toolbar-btn-icon" onClick={onClose} title="Close">
                        <X size={14} />
                    </button>
                </div>
                <div className="slide-picker-body" style={{ gap: 10 }}>
                    {error && <div className="fm-error">{error}</div>}
                    <label className="toolbar-label" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        Display
                        <select
                            value={displayId}
                            onChange={(e) => setChosenDisplayId(e.target.value)}
                            disabled={!connected || displays.length === 0}
                            style={inputStyle}
                        >
                            {displays.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </label>
                    <label className="toolbar-label" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        Duration in seconds (0 = until something else is shown)
                        <input
                            type="number"
                            min={0}
                            value={duration}
                            onChange={(e) => setDuration(e.target.valueAsNumber)}
                            onKeyDown={(e) => { if (e.key === "Enter") void handleSend(); }}
                            style={inputStyle}
                            autoFocus
                        />
                    </label>
                    <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                        <button className="fm-btn primary" disabled={!canSend} onClick={() => void handleSend()}>
                            {sending ? "Sending…" : connected ? "Show now" : "Connecting…"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
