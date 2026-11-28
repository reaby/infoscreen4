import * as fabric from "fabric";
import { FabricVideo } from "./FabricVideo";

const DUPLICATE_OFFSET = 10; // px the copy is moved right and down, so it doesn't hide the original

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

/** `clone()` fails for media objects, so they are rebuilt from their serialized form. */
async function cloneObject(object: fabric.FabricObject): Promise<fabric.FabricObject> {
    const raw = object.toObject() as Record<string, unknown>;
    if (raw.type === "FabricVideo") return FabricVideo.fromObject(raw);
    if (raw.type === "image") return fabric.FabricImage.fromObject(raw);
    return object.clone();
}

/** Copies the selected objects, slightly offset, and selects the copies. */
export async function duplicateActiveObjects(canvas: fabric.Canvas) {
    const selected = canvas.getActiveObjects();
    if (selected.length === 0) return;
    // Inside a multi-selection positions are relative to the selection; dropping it
    // gives the objects back their canvas positions before they are copied.
    canvas.discardActiveObject();

    const copies: fabric.FabricObject[] = [];
    for (const object of selected) {
        try {
            const copy = await cloneObject(object);
            copy.set({ left: copy.left + DUPLICATE_OFFSET, top: copy.top + DUPLICATE_OFFSET });
            canvas.add(copy);
            copies.push(copy);
        } catch {
            // Skip objects that can't be copied rather than abort the whole duplicate.
        }
    }

    if (copies.length === 1) canvas.setActiveObject(copies[0]);
    else if (copies.length > 1) canvas.setActiveObject(new fabric.ActiveSelection(copies, { canvas }));
    canvas.requestRenderAll();
}
