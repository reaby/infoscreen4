"use client";

import { useCallback, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import * as fabric from "fabric";
import { RgbaColorPicker } from "react-colorful";
import type { RgbaColor } from "react-colorful";
import { AlignLeft, AlignCenter, AlignRight, AlignJustify, AlignHorizontalJustifyCenter, AlignVerticalJustifyCenter, Crosshair, AlignStartVertical, AlignEndVertical, Undo2, Redo2, Italic, Underline, RectangleHorizontal, Type, ZoomIn, ZoomOut, Maximize2, HelpCircle, Trash2, Save, FolderOpen, FilePlus, ChevronDown, ImageIcon, Film, ArrowLeft, FolderPlus, MonitorUp, PenLine, Settings2, Wallpaper, ArrowUpToLine, ArrowUp, ArrowDown, ArrowDownToLine, Shrink, Expand } from "lucide-react";
import SlidePickerModal from "./SlidePickerModal";
import FileManagerDialog from "./FileManagerDialog";
import FontManagerDialog from "./FontManagerDialog";
import ShowOnceDialog from "./ShowOnceDialog";
import ToolbarSection from "./ToolbarSection";
import { changeSelectionOrder } from "./fabricOrder";
import { fitObjectToSlide, isMediaObject, MediaFitMode } from "./fabricMediaFit";
import { loadFabricJsonSafely, sanitizeCanvasJson } from "./fabricLoadHelpers";
import { FabricVideo } from "./FabricVideo";
import { DEFAULT_PEN_WIDTH, setPenStroke, startPen, stopPen } from "./fabricPen";
import { useFontRegistry } from "../hooks/useFontRegistry";
import { loadFontsIntoDocument } from "../lib/loadCustomFonts";

// Fully transparent: the object is drawn without fill or stroke.
const NO_COLOR: RgbaColor = { r: 0, g: 0, b: 0, a: 0 };
const DEFAULT_PEN_COLOR: RgbaColor = { r: 239, g: 68, b: 68, a: 1 }; // #ef4444, the red preset

interface ToolbarProps {
    canvas: fabric.Canvas | null;
    onZoomIn?: () => void;
    onZoomOut?: () => void;
    onActualZoom?: () => void;
    onResetZoom?: () => void;
    zoomLevel?: number;
    onUndo?: () => void;
    onRedo?: () => void;
    onClearCanvas?: () => void;
    onBundleMeta?: (meta: { width?: number; height?: number; backgroundColor?: string; backgroundFile?: string }) => void;
    onMissingAssets?: (hasMissingAssets: boolean) => void;
    onHelp?: () => void;
    initialBundle?: string;
    initialSlide?: string;
    showBackground?: boolean;
    onToggleBackground?: () => void;
}

export default function Toolbar({ canvas, onZoomIn, onZoomOut, onActualZoom, onResetZoom, zoomLevel = 1, onUndo, onRedo, onClearCanvas, onBundleMeta, onMissingAssets, onHelp, initialBundle, initialSlide, showBackground, onToggleBackground }: ToolbarProps) {
    const router = useRouter();
    const [fillColor, setFillColor] = useState<RgbaColor>({ r: 56, g: 189, b: 248, a: 1 });
    const [strokeColor, setStrokeColor] = useState<RgbaColor>({ r: 0, g: 0, b: 0, a: 1 });
    const [strokeWidth, setStrokeWidth] = useState(0);
    const [borderRadius, setBorderRadius] = useState(0);
    const [radiusEnabled, setRadiusEnabled] = useState(false);
    const [mediaSelected, setMediaSelected] = useState(false);
    const [fontFamily, setFontFamily] = useState("Montserrat");
    const [fontSize, setFontSize] = useState(24);
    const [fontWeight, setFontWeight] = useState("normal");
    const [italic, setItalic] = useState(false);
    const [underline, setUnderline] = useState(false);
    const [fillPresetsOpen, setFillPresetsOpen] = useState(false);
    const [strokePresetsOpen, setStrokePresetsOpen] = useState(false);

    // Bundle / slide state
    const [bundles, setBundles] = useState<string[]>([]);
    const [activeBundle, setActiveBundle] = useState(initialBundle ?? "default");
    const [slidePickerOpen, setSlidePickerOpen] = useState(false);
    const [mediaPickerMode, setMediaPickerMode] = useState<"image" | "video" | null>(null);
    const [showOnceOpen, setShowOnceOpen] = useState(false);
    const [penActive, setPenActive] = useState(false);
    const penStrokeRef = useRef({ color: DEFAULT_PEN_COLOR, width: DEFAULT_PEN_WIDTH });
    const [bundleSize, setBundleSize] = useState({ width: 1920, height: 1080 });

    const isVideoFile = (name: string) => /\.(mp4|webm|ogg)$/i.test(name);
    const fetchBundles = () =>
        fetch("/api/bundles").then((r) => r.json()).then((d) => {
            if (Array.isArray(d)) setBundles(d);
        }).catch(() => {});

    useEffect(() => { fetchBundles(); }, []);

    // Auto-load initialSlide when canvas becomes available
    useEffect(() => {
        if (!canvas || !initialSlide) return;
        fetch(`/api/bundles/${encodeURIComponent(initialBundle ?? "default")}/slides/${encodeURIComponent(initialSlide)}`)
            .then((r) => r.ok ? r.json() : null)
            .then(async (json) => {
                if (json) {
                    const result = await loadFabricJsonSafely(canvas, json);
                    canvas.requestRenderAll();
                    onMissingAssets?.(result.missingAssets);
                    onActualZoom?.();
                } else {
                    onMissingAssets?.(false);
                }
            })
            .catch(() => {
                onMissingAssets?.(false);
            });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [canvas]);

    useEffect(() => {
        if (!onBundleMeta) return;
        fetch(`/api/bundles/${encodeURIComponent(activeBundle)}`)
            .then((r) => r.json())
            .then((m) => {
                const width = m?.width ?? 1920;
                const height = m?.height ?? 1080;
                setBundleSize({ width, height });
                onBundleMeta({ width, height, backgroundColor: m?.backgroundColor, backgroundFile: m?.backgroundFile });
            })
            .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeBundle]);

    const handleSave = async () => {
        if (!canvas) return;
        const defaultName = initialSlide?.trim()
            ? initialSlide.trim().replace(/[^a-zA-Z0-9_\- ]/g, "-")
            : `slide-${Date.now()}`;
        const name = window.prompt("Slide name:", defaultName)?.trim().replace(/[^a-zA-Z0-9_\- ]/g, "-");
        if (!name) return;

        await fetch(`/api/bundles/${encodeURIComponent(activeBundle)}/slides/${encodeURIComponent(name)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sanitizeCanvasJson(canvas.toJSON())),
        });
    };

    const handleLoad = () => {
        if (!canvas) return;
        setSlidePickerOpen(true);
    };

    const handleSlideSelect = async (slide: string) => {
        setSlidePickerOpen(false);
        if (!canvas) return;
        const res = await fetch(`/api/bundles/${encodeURIComponent(activeBundle)}/slides/${encodeURIComponent(slide)}`);
        if (!res.ok) {
            onMissingAssets?.(false);
            return;
        }
        const json = await res.json();
        const result = await loadFabricJsonSafely(canvas, json);
        canvas.requestRenderAll();
        onMissingAssets?.(result.missingAssets);
        onActualZoom?.();
    };

    const handleNewBundle = () => {
        const name = window.prompt("New bundle name:")?.trim().replace(/[^a-zA-Z0-9_\- ]/g, "-");
        if (!name) return;
        fetch("/api/bundles", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name }),
        }).then(() => { fetchBundles(); setActiveBundle(name); }).catch(() => {});
    };

    const rgbaToString = ({ r, g, b, a }: RgbaColor) => `rgba(${r},${g},${b},${a})`;
    const parseToRgba = (color: string): RgbaColor | null => {
        try {
            const [r, g, b, a] = new fabric.Color(color).getSource();
            return { r, g, b, a };
        } catch {
            return null;
        }
    };
    const hexToRgba = (hex: string): RgbaColor => parseToRgba(hex) ?? { r: 0, g: 0, b: 0, a: 1 };
    const swatchClassName = (color: RgbaColor) => `toolbar-color-swatch-inner${color.a === 0 ? " toolbar-color-none" : ""}`;
    const fillDropdownRef = useRef<HTMLDivElement>(null);
    const strokeDropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleOutsideClick = (e: MouseEvent) => {
            if (fillDropdownRef.current && !fillDropdownRef.current.contains(e.target as Node)) {
                setFillPresetsOpen(false);
            }
            if (strokeDropdownRef.current && !strokeDropdownRef.current.contains(e.target as Node)) {
                setStrokePresetsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        return () => document.removeEventListener("mousedown", handleOutsideClick);
    }, []);

    useEffect(() => {
        if (!canvas) return;

        const syncFromObject = () => {
            const obj = canvas.getActiveObject();
            if (!obj) {
                setRadiusEnabled(false);
                setMediaSelected(false);
                return;
            }
            const fill = obj.get("fill");
            if (fill == null) setFillColor(NO_COLOR);
            else if (typeof fill === "string") { const c = parseToRgba(fill); if (c) setFillColor(c); }
            const stroke = obj.get("stroke");
            if (stroke == null) setStrokeColor(NO_COLOR);
            else if (typeof stroke === "string") { const c = parseToRgba(stroke); if (c) setStrokeColor(c); }
            setStrokeWidth(obj.get("strokeWidth") ?? 0);

            let radiusValue = 0;
            let canRadius = false;
            if (typeof (obj as any).rx === "number") {
                radiusValue = obj.get("rx") ?? 0;
                canRadius = true;
            } else if (typeof (obj as any).borderRadius === "number") {
                radiusValue = obj.get("borderRadius") ?? 0;
                canRadius = true;
            }
            setBorderRadius(radiusValue);
            setRadiusEnabled(canRadius);
            setMediaSelected(isMediaObject(obj));

            if (obj instanceof fabric.IText) {
                setFontFamily(obj.get("fontFamily") ?? "Montserrat");
                setFontSize(obj.get("fontSize") ?? 24);
                setFontWeight((obj.get("fontWeight") ?? "normal").toString());
                setItalic(obj.get("fontStyle") === "italic");
                setUnderline(obj.get("underline") ?? false);
            }
        };

        canvas.on("selection:created", syncFromObject);
        canvas.on("selection:updated", syncFromObject);
        const handleSelectionCleared = () => {
            setRadiusEnabled(false);
            setMediaSelected(false);
        };
        canvas.on("selection:cleared", handleSelectionCleared);

        return () => {
            canvas.off("selection:created", syncFromObject);
            canvas.off("selection:updated", syncFromObject);
            canvas.off("selection:cleared", handleSelectionCleared);
        };
    }, [canvas]);

    const colorPresets = [
        // Row 1: neutrals
        "#000000", "#ffffff", "#374151", "#6b7280", "#e2e8f0",
        // Row 2: red range (~350°→25°)
        "#f43f5e", "#ef4444", "#92400e", "#f97316", "#f59e0b",
        // Row 3: yellow→teal (~45°→174°)
        "#eab308", "#84cc16", "#22c55e", "#10b981", "#14b8a6",
        // Row 4: blue→pink (~199°→330°)
        "#38bdf8", "#3b82f6", "#6366f1", "#a855f7", "#ec4899",
    ];

    const addRectangle = () => {
        if (!canvas) return;

        const rect = new fabric.Rect({
            left: 100,
            top: 100,
            width: 150,
            height: 100,
            fill: "#38bdf8",
        });
        canvas.add(rect);
        canvas.requestRenderAll();
    };

    const addText = () => {
        if (!canvas) return;
        const text = new fabric.Textbox("Text", {
            left: 100,
            top: 100,
            fontSize: 48,
            fill: "#ffffff",
            fontFamily: "Inter",
            fontWeight: 700,
            stroke: "#000000",
            strokeWidth: 2,
            paintFirst: "stroke",
            strokeLineJoin: "round",
        });

        canvas.add(text);
        canvas.requestRenderAll();
    };

    const addImageFromFile = async (filename: string) => {
        if (!canvas) return;
        const fileUrl = `/api/files/images/${encodeURIComponent(filename)}`;
        let newObject: fabric.FabricObject;

        if (filename.toLowerCase().endsWith(".svg")) {
            const { objects, options } = await fabric.loadSVGFromURL(fileUrl);
            const validObjects = objects.filter((o): o is fabric.FabricObject => o !== null);
            newObject = fabric.util.groupSVGElements(validObjects, options);
        } else {
            newObject = await fabric.FabricImage.fromURL(fileUrl);
        }

        const center = canvas.getCenterPoint();
        newObject.set({
            left: center.x,
            top: center.y,
            originX: "center",
            originY: "center",
        });
        canvas.add(newObject);
        canvas.setActiveObject(newObject);
        canvas.requestRenderAll();
    };

    const addVideoFromFile = async (filename: string) => {
        if (!canvas) return;
        const fileUrl = `/api/files/videos/${encodeURIComponent(filename)}`;
        const center = canvas.getCenterPoint();
        const video = await FabricVideo.fromURL(fileUrl, {
            left: center.x,
            top: center.y,
            originX: "center",
            originY: "center",
        });
        // Keep the video's aspect ratio; shrink it to fit the slide when it is larger.
        const fitScale = Math.min(1, bundleSize.width / video.width, bundleSize.height / video.height);
        video.scale(fitScale);
        canvas.add(video);
        canvas.setActiveObject(video);
        canvas.requestRenderAll();
    };

    const handleMediaSelect = async (filename: string) => {
        const mode = mediaPickerMode;
        setMediaPickerMode(null);
        if (!mode) return;

        if (mode === "image") {
            if (isVideoFile(filename)) return;
            await addImageFromFile(filename);
            return;
        }

        if (!isVideoFile(filename)) return;
        await addVideoFromFile(filename);
    };

    const clearCanvas = () => {
        if (!canvas) return;
        if (onClearCanvas) {
            onClearCanvas();
        } else {
            canvas.clear();
        }
    };

    const handleColorChange = (color: RgbaColor) => {
        setFillColor(color);
        const css = rgbaToString(color);

        if (!canvas) return;

        const activeObject = canvas.getActiveObject();
        if (!activeObject) return;

        if (activeObject instanceof fabric.Textbox) {
            const selectionStart = activeObject.selectionStart ?? 0;
            const selectionEnd = activeObject.selectionEnd ?? 0;

            if (selectionStart !== selectionEnd) {
                activeObject.setSelectionStyles({ fill: css }, selectionStart, selectionEnd);
                activeObject.dirty = true;
                canvas.requestRenderAll();
                if (activeObject.isEditing) {
                    activeObject.initDimensions();
                    activeObject.setCoords();
                }
                canvas.requestRenderAll();
                return;
            }
        }

        activeObject.set({ fill: css });
        canvas.requestRenderAll();
    };

    // While the pen is on, the toolbar's stroke controls drive it. The pen remembers what it
    // last drew with, so selecting objects in between doesn't change it.
    const startDrawing = () => {
        if (!canvas) return;
        const { color, width } = penStrokeRef.current;
        setStrokeColor(color);
        setStrokeWidth(width);
        startPen(canvas, { color: rgbaToString(color), width });
        setPenActive(true);
    };

    const stopDrawing = useCallback(() => {
        if (!canvas) return;
        stopPen(canvas);
        setPenActive(false);
    }, [canvas]);

    const updatePenStroke = (stroke: Partial<{ color: RgbaColor; width: number }>) => {
        if (!canvas || !penActive) return;
        const current = penStrokeRef.current;
        // Remember only usable values: a transparent or zero-width pen draws nothing.
        penStrokeRef.current = {
            color: stroke.color && stroke.color.a > 0 ? stroke.color : current.color,
            width: stroke.width && stroke.width > 0 ? stroke.width : current.width,
        };
        setPenStroke(canvas, {
            color: rgbaToString(stroke.color ?? current.color),
            width: stroke.width ?? current.width,
        });
    };

    useEffect(() => {
        if (!penActive) return;
        const exitPenOnEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") stopDrawing();
        };
        window.addEventListener("keydown", exitPenOnEscape);
        return () => window.removeEventListener("keydown", exitPenOnEscape);
    }, [penActive, stopDrawing]);

    const handleStrokeColorChange = (color: RgbaColor) => {
        setStrokeColor(color);
        const css = rgbaToString(color);
        if (!canvas) return;
        updatePenStroke({ color });
        const activeObject = canvas.getActiveObject();
        if (!activeObject) return;
        if (activeObject instanceof fabric.Textbox) {
            const selectionStart = activeObject.selectionStart ?? 0;
            const selectionEnd = activeObject.selectionEnd ?? 0;
            if (selectionStart !== selectionEnd) {
                activeObject.setSelectionStyles({ stroke: css }, selectionStart, selectionEnd);
                activeObject.dirty = true;
                if (activeObject.isEditing) {
                    activeObject.initDimensions();
                    activeObject.setCoords();
                }
                canvas.requestRenderAll();
                return;
            }
        }
        activeObject.set({ stroke: css, paintFirst: "stroke" });
        canvas.requestRenderAll();
    };

    const handleStrokeWidthChange = (width: number) => {
        setStrokeWidth(width);
        if (!canvas) return;
        updatePenStroke({ width });
        const activeObject = canvas.getActiveObject();
        if (!activeObject) return;
        activeObject.set({ strokeWidth: width, paintFirst: "stroke" });
        canvas.requestRenderAll();
    };

    // Fits or fills the slide with the selected image or video.
    const handleFitMedia = (mode: MediaFitMode) => {
        const object = canvas?.getActiveObject();
        if (canvas && isMediaObject(object)) fitObjectToSlide(canvas, object, bundleSize, mode);
    };

    const handleBorderRadiusChange = (value: number) => {
        setBorderRadius(value);
        if (!canvas) return;
        const obj = canvas.getActiveObject();
        if (!obj) return;
        const props: Record<string, number> = {};
        if (typeof (obj as any).rx === "number") {
            props.rx = value;
            props.ry = value;
        } else if (typeof (obj as any).borderRadius === "number") {
            props.borderRadius = value;
        } else {
            return;
        }
        obj.set(props);
        obj.setCoords();
        canvas.requestRenderAll();
    };

    const [fontMgrOpen, setFontMgrOpen] = useState(false);
    const fontRegistry = useFontRegistry();
    useEffect(() => {
        loadFontsIntoDocument(fontRegistry);
    }, [fontRegistry]);
    const fontFamilies = [
        ...fontRegistry.builtIn,
        ...fontRegistry.uploaded.map((f) => f.replace(/\.(woff2?|ttf|otf)$/i, "")),
        ...fontRegistry.google,
    ];

    const handleFontFamily = (family: string) => {
        setFontFamily(family);
        if (!canvas) return;
        const obj = canvas.getActiveObject();
        if (!obj || !(obj instanceof fabric.IText)) return;
        obj.set({ fontFamily: family });
        canvas.requestRenderAll();
    };

    const handleFontSize = (size: number) => {
        setFontSize(size);
        if (!canvas) return;
        const obj = canvas.getActiveObject();
        if (!obj || !(obj instanceof fabric.IText)) return;
        obj.set({ fontSize: size });
        canvas.requestRenderAll();
    };

    const handleFontWeight = (weight: string) => {
        if (!canvas) return;
        const obj = canvas.getActiveObject();
        if (!obj || !(obj instanceof fabric.IText)) return;

        let parsedWeight: string | number = weight;
        if (weight !== "normal" && weight !== "bold") {
             parsedWeight = parseInt(weight, 10);
        }

        obj.set({ fontWeight: parsedWeight });
        setFontWeight(weight);
        canvas.requestRenderAll();
    };

    const handleToggleItalic = () => {
        if (!canvas) return;
        const obj = canvas.getActiveObject();
        if (!obj || !(obj instanceof fabric.IText)) return;
        const next = obj.get("fontStyle") === "italic" ? "normal" : "italic";
        obj.set({ fontStyle: next });
        setItalic(next === "italic");
        canvas.requestRenderAll();
    };

    const handleToggleUnderline = () => {
        if (!canvas) return;
        const obj = canvas.getActiveObject();
        if (!obj || !(obj instanceof fabric.IText)) return;
        const next = !obj.get("underline");
        obj.set({ underline: next });
        setUnderline(next);
        canvas.requestRenderAll();
    };

    const handleCenterObject = (axis: "h" | "v" | "both") => {
        if (!canvas) return;
        const activeObjects = canvas.getActiveObjects();
        if (activeObjects.length === 0) return;

        if (activeObjects.length === 1) {
            const obj = activeObjects[0];
            const center = obj.getCenterPoint();
            const targetX = (axis === "h" || axis === "both") ? (bundleSize.width / 2) : center.x;
            const targetY = (axis === "v" || axis === "both") ? (bundleSize.height / 2) : center.y;
            obj.setPositionByOrigin(new fabric.Point(targetX, targetY), "center", "center");
            obj.setCoords();
        } else {
            // In an ActiveSelection, (0,0) is the center of the selection's bounding box.
            // Moving each object's center there aligns it within the group.
            activeObjects.forEach(obj => {
                // getRelativeCenterPoint() returns center in parent-local (AS) space,
                // which is what setPositionByOrigin expects. getCenterPoint() would
                // return canvas-space coords and produce wrong results.
                const center = obj.getRelativeCenterPoint();
                const newX = (axis === "h" || axis === "both") ? 0 : center.x;
                const newY = (axis === "v" || axis === "both") ? 0 : center.y;
                obj.setPositionByOrigin(new fabric.Point(newX, newY), "center", "center");
                obj.setCoords();
            });
            // canvas.getActiveObject()?.setCoords();
        }
        canvas.requestRenderAll();
    };

    const handleAlignEdge = (edge: "left" | "right") => {
        if (!canvas) return;
        const activeObjects = canvas.getActiveObjects();
        if (activeObjects.length < 2) return;
        const selection = canvas.getActiveObject() as fabric.ActiveSelection;
        const halfW = selection.width / 2;
        activeObjects.forEach(obj => {
            const relCenter = obj.getRelativeCenterPoint();
            const halfObjW = obj.getScaledWidth() / 2;
            const newX = edge === "left" ? -halfW + halfObjW : halfW - halfObjW;
            obj.setPositionByOrigin(new fabric.Point(newX, relCenter.y), "center", "center");
            obj.setCoords();
        });
        canvas.getActiveObject()?.setCoords();
        canvas.requestRenderAll();
    };

    const handleTextAlign = (align: string) => {
        if (!canvas) return;
        const activeObject = canvas.getActiveObject();
        if (!activeObject || !(activeObject instanceof fabric.Textbox)) return;
        activeObject.set({ textAlign: align });
        canvas.requestRenderAll();
    };

    return (
        <>
        <div className="toolbar">
            {/* Row 1: the slide as a whole — file, history and view */}
            <div className="toolbar-row">
                <button onClick={() => router.push("/admin")} className="toolbar-btn" title="Back to admin"><ArrowLeft size={15} /> Admin</button>
                <ToolbarSection label="Slide">
                    <div className="toolbar-bundle-select-wrapper">
                        <select
                            value={activeBundle}
                            onChange={(e) => setActiveBundle(e.target.value)}
                            className="toolbar-select"
                            title="Active bundle"
                        >
                            {bundles.map((b) => <option key={b} value={b}>{b}</option>)}
                        </select>
                        <ChevronDown size={12} className="toolbar-bundle-chevron" />
                    </div>
                    <button onClick={handleNewBundle} className="toolbar-btn toolbar-btn-icon" title="New bundle"><FolderPlus size={15} /></button>
                    <button onClick={clearCanvas} className="toolbar-btn toolbar-btn-icon" title="New slide"><FilePlus size={15} /></button>
                    <button onClick={handleLoad} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Load slide"><FolderOpen size={15} /></button>
                    <button onClick={handleSave} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Save slide"><Save size={15} /></button>
                    <button onClick={() => setShowOnceOpen(true)} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Show once on display (not saved)"><MonitorUp size={15} /></button>
                </ToolbarSection>
                <ToolbarSection label="History">
                    <button onClick={onUndo} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Undo (Ctrl+Z)"><Undo2 size={15} /></button>
                    <button onClick={onRedo} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Redo (Ctrl+Y)"><Redo2 size={15} /></button>
                </ToolbarSection>
                <ToolbarSection label="View">
                    <button onClick={onZoomOut} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Zoom Out"><ZoomOut size={15} /></button>
                    <span className="toolbar-label toolbar-zoom-level">{Math.round((zoomLevel ?? 1) * 100)}%</span>
                    <button onClick={onZoomIn} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Zoom In"><ZoomIn size={15} /></button>
                    <button onClick={onActualZoom} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Zoom 1x">1x</button>
                    <button onClick={onResetZoom} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Fit to screen"><Maximize2 size={15} /></button>
                    <button
                        onClick={onToggleBackground}
                        className={`toolbar-btn toolbar-btn-icon${showBackground ? " toolbar-btn-active" : ""}`}
                        title={showBackground ? "Hide bundle background" : "Show bundle background"}
                    ><Wallpaper size={15} /></button>
                </ToolbarSection>
                <span className="toolbar-row-spacer" />
                <button onClick={onHelp} className="toolbar-btn toolbar-btn-icon" title="Shortcut help"><HelpCircle size={15} /></button>
            </div>

            {/* Row 2: adding and styling objects */}
            <div className="toolbar-row">
                <ToolbarSection label="Insert">
                    <button onClick={penActive ? stopDrawing : startDrawing} className={`toolbar-btn toolbar-btn-icon${penActive ? " toolbar-btn-active" : ""}`} disabled={!canvas} title={penActive ? "Stop drawing (Esc)" : "Pen: draw freehand with the stroke color and width"}><PenLine size={15} /></button>
                    <button onClick={addRectangle} className="toolbar-btn toolbar-btn-icon" title="Add Rectangle"><RectangleHorizontal size={15} /></button>
                    <button onClick={addText} className="toolbar-btn toolbar-btn-icon" title="Add Text"><Type size={15} /></button>
                    <button onClick={() => setMediaPickerMode("image")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Add Image from file"><ImageIcon size={15} /></button>
                    <button onClick={() => setMediaPickerMode("video")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Add Video from file"><Film size={15} /></button>
                </ToolbarSection>
                <ToolbarSection label="Style">
                    <label className="toolbar-label">Fill</label>
                    <div className="toolbar-presets-dropdown" ref={fillDropdownRef}>
                        <button className="toolbar-color-swatch" onClick={() => setFillPresetsOpen(o => !o)} disabled={!canvas} title="Fill color">
                            <span className={swatchClassName(fillColor)} style={{ background: rgbaToString(fillColor) }} />
                        </button>
                        {fillPresetsOpen && (
                            <div className="toolbar-presets-popover">
                                <RgbaColorPicker color={fillColor} onChange={handleColorChange} />
                                <button className="toolbar-color-none-btn" onClick={() => { handleColorChange(NO_COLOR); setFillPresetsOpen(false); }}><span className="toolbar-color-none" /> None</button>
                                <div className="toolbar-color-presets">
                                    {colorPresets.map((color) => (
                                        <button key={color} className="toolbar-color-preset" style={{ "--preset-color": color } as React.CSSProperties} onClick={() => { handleColorChange(hexToRgba(color)); setFillPresetsOpen(false); }} title={color} />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                    <label className="toolbar-label">Stroke</label>
                    <div className="toolbar-presets-dropdown" ref={strokeDropdownRef}>
                        <button className="toolbar-color-swatch" onClick={() => setStrokePresetsOpen(o => !o)} disabled={!canvas} title="Stroke color">
                            <span className={swatchClassName(strokeColor)} style={{ background: rgbaToString(strokeColor) }} />
                        </button>
                        {strokePresetsOpen && (
                            <div className="toolbar-presets-popover">
                                <RgbaColorPicker color={strokeColor} onChange={handleStrokeColorChange} />
                                <button className="toolbar-color-none-btn" onClick={() => { handleStrokeColorChange(NO_COLOR); setStrokePresetsOpen(false); }}><span className="toolbar-color-none" /> None</button>
                                <div className="toolbar-color-presets">
                                    {colorPresets.map((color) => (
                                        <button key={color} className="toolbar-color-preset" style={{ "--preset-color": color } as React.CSSProperties} onClick={() => { handleStrokeColorChange(hexToRgba(color)); setStrokePresetsOpen(false); }} title={color} />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                    <input type="number" min={0} max={100} value={strokeWidth} onChange={(e) => handleStrokeWidthChange(Number(e.target.value))} className="toolbar-number-input" disabled={!canvas} title="Stroke width" />
                    <label className="toolbar-label">Radius</label>
                    <input type="number" min={0} max={200} value={borderRadius} onChange={(e) => handleBorderRadiusChange(Number(e.target.value))} className="toolbar-number-input" disabled={!canvas || !radiusEnabled} title="Border radius" />
                </ToolbarSection>
                <ToolbarSection label="Text">
                    <select value={fontFamily} onChange={(e) => handleFontFamily(e.target.value)} className="toolbar-select" disabled={!canvas} title="Font">
                        {fontFamilies.map(f => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}
                    </select>
                    <button onClick={() => setFontMgrOpen(true)} className="toolbar-btn toolbar-btn-icon" title="Manage fonts"><Settings2 size={15} /></button>
                    <select value={fontWeight} onChange={(e) => handleFontWeight(e.target.value)} className="toolbar-select" disabled={!canvas} title="Font Weight">
                        <option value="100">Thin (100)</option>
                        <option value="200">Extra Light (200)</option>
                        <option value="300">Light (300)</option>
                        <option value="normal">Normal (400)</option>
                        <option value="500">Medium (500)</option>
                        <option value="600">Semi Bold (600)</option>
                        <option value="bold">Bold (700)</option>
                        <option value="800">Extra Bold (800)</option>
                        <option value="900">Black (900)</option>
                    </select>
                    <input type="number" min={6} max={400} value={fontSize} onChange={(e) => handleFontSize(Number(e.target.value))} className="toolbar-number-input" disabled={!canvas} title="Font size" />
                    <button onClick={handleToggleItalic} className={`toolbar-btn toolbar-btn-icon${italic ? " toolbar-btn-active" : ""}`} disabled={!canvas} title="Italic"><Italic size={15} /></button>
                    <button onClick={handleToggleUnderline} className={`toolbar-btn toolbar-btn-icon${underline ? " toolbar-btn-active" : ""}`} disabled={!canvas} title="Underline"><Underline size={15} /></button>
                    <span className="toolbar-section-divider" />
                    <button onClick={() => handleTextAlign("left")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Align Left"><AlignLeft size={15} /></button>
                    <button onClick={() => handleTextAlign("center")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Align Center"><AlignCenter size={15} /></button>
                    <button onClick={() => handleTextAlign("right")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Align Right"><AlignRight size={15} /></button>
                    <button onClick={() => handleTextAlign("justify")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Justify"><AlignJustify size={15} /></button>
                </ToolbarSection>
                <ToolbarSection label="Arrange">
                    <button onClick={() => handleCenterObject("h")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Center Horizontally"><AlignHorizontalJustifyCenter size={15} /></button>
                    <button onClick={() => handleCenterObject("v")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Center Vertically"><AlignVerticalJustifyCenter size={15} /></button>
                    <button onClick={() => handleCenterObject("both")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Center Both"><Crosshair size={15} /></button>
                    <button onClick={() => handleAlignEdge("left")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Align Left Edges"><AlignStartVertical size={15} /></button>
                    <button onClick={() => handleAlignEdge("right")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Align Right Edges"><AlignEndVertical size={15} /></button>
                </ToolbarSection>
                <ToolbarSection label="Order">
                    <button onClick={() => canvas && changeSelectionOrder(canvas, "front")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Bring to Front"><ArrowUpToLine size={15} /></button>
                    <button onClick={() => canvas && changeSelectionOrder(canvas, "forward")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Bring Forward"><ArrowUp size={15} /></button>
                    <button onClick={() => canvas && changeSelectionOrder(canvas, "backward")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Send Backward"><ArrowDown size={15} /></button>
                    <button onClick={() => canvas && changeSelectionOrder(canvas, "back")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas} title="Send to Back"><ArrowDownToLine size={15} /></button>
                </ToolbarSection>
                <ToolbarSection label="Resize">
                    <button onClick={() => handleFitMedia("fit")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas || !mediaSelected} title="Fit to Screen (image or video)"><Shrink size={15} /></button>
                    <button onClick={() => handleFitMedia("fill")} className="toolbar-btn toolbar-btn-icon" disabled={!canvas || !mediaSelected} title="Fill Screen (image or video)"><Expand size={15} /></button>
                </ToolbarSection>
            </div>
        </div>
        {slidePickerOpen && (
            <SlidePickerModal
                bundle={activeBundle}
                onSelect={handleSlideSelect}
                onClose={() => setSlidePickerOpen(false)}
            />
        )}
        {mediaPickerMode && (
            <FileManagerDialog
                basePath={mediaPickerMode === "image" ? "/api/files/images" : "/api/files/videos"}
                onSelect={(filename) => { handleMediaSelect(filename).catch(() => {}); }}
                onClose={() => setMediaPickerMode(null)}
            />
        )}
        {showOnceOpen && canvas && (
            <ShowOnceDialog
                bundle={activeBundle}
                getSlideJson={() => sanitizeCanvasJson(canvas.toJSON())}
                onClose={() => setShowOnceOpen(false)}
            />
        )}
        {fontMgrOpen && (
            <FontManagerDialog
                onChange={fontRegistry.refresh}
                onClose={() => setFontMgrOpen(false)}
            />
        )}
    </>
    );
}
