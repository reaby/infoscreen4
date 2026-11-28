import * as fabric from "fabric";

export const DEFAULT_PEN_WIDTH = 4;

// Drops points closer than this (px) while drawing, so paths stay light and editable.
const PEN_DECIMATE = 2.5;

const POINT_EDIT_STYLE = {
    pointStyle: { controlFill: "#ff8a00", controlStroke: "#ffffff", controlSize: 10 },
    controlPointStyle: { controlFill: "#ffffff", controlStroke: "#ff8a00", controlSize: 8 },
};

export interface PenStroke {
    color: string;
    width: number;
}

/** Applies the stroke to the pen; widths below 1 would draw nothing. */
export function setPenStroke(canvas: fabric.Canvas, { color, width }: PenStroke) {
    const brush = canvas.freeDrawingBrush;
    if (!brush) return;
    brush.color = color;
    brush.width = Math.max(1, width);
}

/** Switches freehand drawing on. Each stroke becomes a selectable fabric.Path. */
export function startPen(canvas: fabric.Canvas, stroke: PenStroke) {
    canvas.discardActiveObject();
    const brush = new fabric.PencilBrush(canvas);
    brush.decimate = PEN_DECIMATE;
    canvas.freeDrawingBrush = brush;
    setPenStroke(canvas, stroke);
    canvas.isDrawingMode = true;
    canvas.requestRenderAll();
}

export function stopPen(canvas: fabric.Canvas) {
    canvas.isDrawingMode = false;
    canvas.requestRenderAll();
}

// Paths in point-editing mode, with the regular controls to restore afterwards.
const regularControls = new WeakMap<fabric.Path, Record<string, fabric.Control>>();

function startPointEditing(path: fabric.Path) {
    if (regularControls.has(path)) return;
    regularControls.set(path, path.controls);
    path.controls = fabric.controlsUtils.createPathControls(path, POINT_EDIT_STYLE);
    path.hasBorders = false;
    path.setCoords();
}

function stopPointEditing(path: fabric.Path) {
    const controls = regularControls.get(path);
    if (!controls) return;
    regularControls.delete(path);
    path.controls = controls;
    path.hasBorders = true;
    path.setCoords();
}

/**
 * Double-clicking a path toggles editing of its individual points and curve handles.
 * Deselecting the path returns it to the regular move/scale/rotate controls.
 * Returns a function that removes the behaviour.
 */
export function enablePathPointEditing(canvas: fabric.Canvas): () => void {
    const handleDoubleClick = ({ target }: { target?: fabric.FabricObject }) => {
        if (!(target instanceof fabric.Path)) return;
        if (regularControls.has(target)) stopPointEditing(target);
        else startPointEditing(target);
        canvas.requestRenderAll();
    };
    const handleDeselected = ({ deselected }: { deselected?: fabric.FabricObject[] }) => {
        for (const object of deselected ?? []) {
            if (object instanceof fabric.Path) stopPointEditing(object);
        }
    };

    canvas.on("mouse:dblclick", handleDoubleClick);
    canvas.on("selection:updated", handleDeselected);
    canvas.on("selection:cleared", handleDeselected);
    return () => {
        canvas.off("mouse:dblclick", handleDoubleClick);
        canvas.off("selection:updated", handleDeselected);
        canvas.off("selection:cleared", handleDeselected);
    };
}
