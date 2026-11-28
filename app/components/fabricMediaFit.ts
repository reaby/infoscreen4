import * as fabric from "fabric";

export type MediaFitMode = "fit" | "fill";

export interface SlideSize {
    width: number;
    height: number;
}

/** Images and videos (FabricVideo extends FabricImage). */
export function isMediaObject(object: fabric.FabricObject | undefined): object is fabric.FabricImage {
    return object instanceof fabric.FabricImage;
}

/**
 * Scales the object, keeping its aspect ratio, and centres it on the slide.
 * "fit" shows all of it inside the slide; "fill" covers the whole slide, overflowing the
 * longer side (the display only shows what is inside the slide).
 */
export function fitObjectToSlide(canvas: fabric.Canvas, object: fabric.FabricObject, slide: SlideSize, mode: MediaFitMode) {
    const scaleToWidth = slide.width / object.width;
    const scaleToHeight = slide.height / object.height;
    const scale = mode === "fit" ? Math.min(scaleToWidth, scaleToHeight) : Math.max(scaleToWidth, scaleToHeight);

    object.set({ angle: 0, skewX: 0, skewY: 0, scaleX: scale, scaleY: scale });
    object.setPositionByOrigin(new fabric.Point(slide.width / 2, slide.height / 2), "center", "center");
    object.setCoords();
    canvas.fire("object:modified", { target: object });
    canvas.requestRenderAll();
}
