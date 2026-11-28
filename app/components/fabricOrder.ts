import * as fabric from "fabric";

export type OrderAction = "front" | "forward" | "backward" | "back";

/**
 * Moves the selected objects in the stacking order. A multi-selection is moved object by
 * object, in an order that keeps the selected objects in the same order among themselves.
 */
export function changeSelectionOrder(canvas: fabric.Canvas, action: OrderAction) {
    const stack = canvas.getObjects();
    const selected = canvas.getActiveObjects().sort((a, b) => stack.indexOf(a) - stack.indexOf(b));
    if (selected.length === 0) return;

    // Bottom-first for "front" and "backward", top-first for "forward" and "back": each object
    // then lands on the correct side of the ones already moved instead of swapping with them.
    const inMoveOrder = action === "front" || action === "backward" ? selected : [...selected].reverse();

    for (const object of inMoveOrder) {
        if (action === "front") canvas.bringObjectToFront(object);
        else if (action === "forward") canvas.bringObjectForward(object);
        else if (action === "backward") canvas.sendObjectBackwards(object);
        else canvas.sendObjectToBack(object);
    }

    // Record the change in the undo history.
    canvas.fire("object:modified", { target: canvas.getActiveObject()! });
    canvas.requestRenderAll();
}
