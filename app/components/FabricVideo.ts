"use client";

import * as fabric from "fabric";
import { releaseVideoElement } from "../lib/mediaRelease";

type FabricVideoOptions = fabric.TOptions<fabric.ImageProps> & {
    videoSrc?: string;
    videoElWidth?: number;
    videoElHeight?: number;
    loop?: boolean;
    muted?: boolean;
};

export class FabricVideo extends fabric.FabricImage {
    static type = "FabricVideo";

    declare videoSrc: string;
    declare videoElWidth: number;
    declare videoElHeight: number;
    declare loop: boolean;
    declare muted: boolean;

    constructor(element: HTMLVideoElement, options: FabricVideoOptions = {}) {
        super(element as unknown as fabric.ImageSource, options);
        this.videoSrc = options.videoSrc ?? element.currentSrc ?? element.src ?? "";
        this.videoElWidth = options.videoElWidth ?? element.width;
        this.videoElHeight = options.videoElHeight ?? element.height;
        this.loop = options.loop ?? element.loop;
        this.muted = options.muted ?? element.muted;
    }

    // @ts-expect-error — Fabric's toObject has a complex generic constraint that TypeScript
    // cannot reconcile across subclasses. Runtime behavior is correct.
    toObject(propertiesToInclude: string[] = []): Record<string, any> {
        return {
            ...super.toObject(propertiesToInclude as any),
            videoSrc: this.videoSrc,
            videoElWidth: this.videoElWidth,
            videoElHeight: this.videoElHeight,
            loop: this.loop,
            muted: this.muted,
        };
    }

    // Fabric only drops its reference to the element. A detached <video> that is still
    // playing is never garbage-collected and keeps decoding, so stop it and free its source.
    dispose(): void {
        const videoEl = this.getElement();
        super.dispose();
        if (videoEl instanceof HTMLVideoElement) releaseVideoElement(videoEl);
    }

    /**
     * Creates a looping, muted video object sized to the video's own resolution, so it keeps
     * its aspect ratio. Rejects when the file can't be loaded as a video.
     */
    static async fromURL(url: string, options: FabricVideoOptions = {}): Promise<FabricVideo> {
        const videoEl = createVideoElement(url, true, true);
        await waitForVideoMetadata(videoEl);
        // Fabric crops the source by the element's size, so it must match the video's pixels.
        videoEl.width = videoEl.videoWidth;
        videoEl.height = videoEl.videoHeight;
        videoEl.play().catch(() => {});
        return new FabricVideo(videoEl, {
            ...options,
            videoSrc: url,
            videoElWidth: videoEl.videoWidth,
            videoElHeight: videoEl.videoHeight,
            loop: true,
            muted: true,
        });
    }

    // Called by Fabric's enlivenObjects during loadFromJSON
    static fromObject(options: any, _context?: any): Promise<FabricVideo> {
        const {
            videoSrc,
            videoElWidth = 1280,
            videoElHeight = 720,
            loop = true,
            muted = true,
            // Strip parent fields that don't apply to video
            type: _type,
            src: _src,
            filters: _filters,
            resizeFilter: _resizeFilter,
            ...fabricProps
        } = options;

        const videoEl = createVideoElement(videoSrc, loop, muted);
        videoEl.width = videoElWidth;
        videoEl.height = videoElHeight;
        videoEl.play().catch(() => {});

        const instance = new FabricVideo(videoEl, {
            ...fabricProps,
            videoSrc,
            videoElWidth,
            videoElHeight,
            loop,
            muted,
        });

        return Promise.resolve(instance);
    }
}

function createVideoElement(src: string, loop: boolean, muted: boolean): HTMLVideoElement {
    const videoEl = document.createElement("video");
    const source = document.createElement("source");
    source.src = src;
    videoEl.appendChild(source);
    videoEl.loop = loop;
    videoEl.muted = muted;
    videoEl.playsInline = true;
    return videoEl;
}

function waitForVideoMetadata(videoEl: HTMLVideoElement): Promise<void> {
    return new Promise((resolve, reject) => {
        videoEl.addEventListener("loadedmetadata", () => resolve(), { once: true });
        // A <source> child reports load failures on itself, not on the <video>.
        videoEl.querySelector("source")?.addEventListener("error", () => reject(new Error("Could not load video")), { once: true });
        videoEl.addEventListener("error", () => reject(new Error("Could not load video")), { once: true });
        videoEl.load();
    });
}

/**
 * True when any object (including inside groups) draws a <video>, i.e. the canvas
 * must be redrawn every frame. Checks the element rather than the class, so it also
 * holds for objects created before a hot reload replaced the FabricVideo class.
 */
export function containsVideo(objects: fabric.FabricObject[]): boolean {
    return objects.some((obj) =>
        obj instanceof fabric.Group
            ? containsVideo(obj.getObjects())
            : obj instanceof fabric.FabricImage && obj.getElement() instanceof HTMLVideoElement
    );
}

// Register so loadFromJSON can reconstruct FabricVideo by type name
fabric.classRegistry.setClass(FabricVideo);
