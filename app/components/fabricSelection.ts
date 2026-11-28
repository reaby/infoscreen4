import * as fabric from "fabric";

/**
 * Removes every selected object. A multi-selection is an ActiveSelection wrapper that
 * isn't on the canvas itself, so its members must be removed one by one.
 */
export function deleteActiveObjects(canvas: fabric.Canvas) {
    const selected = canvas.getActiveObjects();
    if (selected.length === 0) return;
    canvas.discardActiveObject();
    canvas.remove(...selected);
    canvas.requestRenderAll();
}
