"use client";

import { useEffect, useRef, useState } from "react";
import * as fabric from "fabric";
import { deleteActiveObjects, duplicateActiveObjects } from "./fabricSelection";
import { changeSelectionOrder, OrderAction } from "./fabricOrder";
import { fitObjectToSlide, isMediaObject, MediaFitMode, SlideSize } from "./fabricMediaFit";
import "../styles/contextmenu.css";

interface ContextMenuProps {
    x: number;
    y: number;
    visible: boolean;
    onClose: () => void;
    canvas: fabric.Canvas | null;
    getSlideSize: () => SlideSize;
}

export default function ContextMenu({
    x,
    y,
    visible,
    onClose,
    canvas,
    getSlideSize,
}: ContextMenuProps) {
    const menuRef = useRef<HTMLDivElement>(null);
    const [openSubmenu, setOpenSubmenu] = useState<"order" | "resize" | null>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose();
            }
        };

        if (visible) {
            document.addEventListener("mousedown", handleClickOutside);
            return () => {
                document.removeEventListener("mousedown", handleClickOutside);
            };
        }
    }, [visible, onClose]);

    if (!visible || !canvas) return null;

    const handleDuplicate = async () => {
        await duplicateActiveObjects(canvas);
        onClose();
    };

    // Only a single image or video; inside a multi-selection positions are group-relative.
    const selectedMedia = canvas.getActiveObject();
    const canFitMedia = isMediaObject(selectedMedia);

    const handleFitMedia = (mode: MediaFitMode) => {
        if (isMediaObject(selectedMedia)) fitObjectToSlide(canvas, selectedMedia, getSlideSize(), mode);
        onClose();
    };

    const handleDelete = () => {
        deleteActiveObjects(canvas);
        onClose();
    };

    const handleOrder = (action: OrderAction) => {
        changeSelectionOrder(canvas, action);
        onClose();
    };

    return (
        <div
            ref={menuRef}
            className="context-menu"
            style={{
                position: "fixed",
                left: `${x}px`,
                top: `${y}px`,
            }}
        >
            <button onClick={handleDuplicate} className="context-menu-item">
                Duplicate
            </button>
            <div className="context-menu-separator" />
            <div
                className="context-menu-submenu-wrapper"
                onMouseEnter={() => setOpenSubmenu("order")}
                onMouseLeave={() => setOpenSubmenu(null)}
            >
                <button className="context-menu-item context-menu-submenu-trigger">
                    Order ▶
                </button>
                {openSubmenu === "order" && (
                    <div className="context-menu-submenu">
                        <button onClick={() => handleOrder("front")} className="context-menu-item">
                            Bring to Front
                        </button>
                        <button onClick={() => handleOrder("forward")} className="context-menu-item">
                            Send Forward
                        </button>
                        <button onClick={() => handleOrder("backward")} className="context-menu-item">
                            Send Backward
                        </button>
                        <button onClick={() => handleOrder("back")} className="context-menu-item">
                            Send to Back
                        </button>
                    </div>
                )}
            </div>
            {canFitMedia && (
                <div
                    className="context-menu-submenu-wrapper"
                    onMouseEnter={() => setOpenSubmenu("resize")}
                    onMouseLeave={() => setOpenSubmenu(null)}
                >
                    <button className="context-menu-item context-menu-submenu-trigger">
                        Resize ▶
                    </button>
                    {openSubmenu === "resize" && (
                        <div className="context-menu-submenu">
                            <button onClick={() => handleFitMedia("fit")} className="context-menu-item">
                                Fit to Screen
                            </button>
                            <button onClick={() => handleFitMedia("fill")} className="context-menu-item">
                                Fill Screen
                            </button>
                        </div>
                    )}
                </div>
            )}
            <div className="context-menu-separator" />
            <button
                onClick={handleDelete}
                className="context-menu-item context-menu-item-danger"
            >
                Delete
            </button>
        </div>
    );
}
