---
title: Slide editor
parent: User guide
nav_order: 2
---

# Slide editor
{: .no_toc }

The editor (`/admin/editor`) is a visual canvas built on Fabric.js. Slides are saved as JSON files in `data/slides/`. Open it with **Create new slide**, or select a slide in the admin and click **Edit slide**.

![The slide editor with a text object selected]({{ '/assets/images/screenshots/editor.png' | relative_url }})

1. TOC
{:toc}

## Toolbar

| Group | Tools |
|:--|:--|
| **File** | New slide, Load slide, Save slide, Show once on display, Back to admin |
| **Insert** | Add Text, Add Rectangle, Add Image from file, Add Video from file, Pen |
| **Text** | Font, Font size, Font weight, Italic, Underline, Align left / center / right / justify |
| **Style** | Fill color, Stroke color, Stroke width, Border radius |
| **Arrange** | Align left / right edges, Center horizontally / vertically / both |
| **View** | Zoom in / out, Zoom 1×, Fit to screen |
| **History** | Undo, Redo |
| **Other** | Manage fonts, Shortcut help |

{: .tip }
Editor slides are shared. If a slide is used in several bundles, saving it changes it in all of them.

## Drawing with the pen

Click **Pen** to draw freehand on the canvas. It draws with the toolbar's **Stroke color** and **Stroke width**, which you can change while drawing. Click **Pen** again or press <kbd>Esc</kbd> to stop.

Each stroke becomes its own object: select it to move, scale, rotate or recolor it like any other object. **Double-click** a stroke to edit its points and curve handles; double-click again or select something else to return to the normal handles.

## Show once on display

**Show once on display** (the monitor button next to **Save slide**) puts the canvas on a display as it is now, without saving it. Pick the display and how many seconds to show it:

- With a duration, the display goes back to the slide it was showing afterwards, and carries on cycling if it was cycling.
- With `0`, the slide stays until you show another slide, activate a bundle or black out the display in the admin. **Resume cycle** returns to the slide it interrupted.

The slide is kept in server memory only, so it disappears when the server restarts. It uses the size and background of the bundle selected in the editor toolbar.

## Keyboard shortcuts

Click **Shortcut help** (the **?** button) in the toolbar to see these in the editor.

![Keyboard shortcut help]({{ '/assets/images/screenshots/editor-shortcuts.png' | relative_url }})

### Navigation

| Shortcut | Action |
|:--|:--|
| <kbd>Ctrl</kbd> + mouse wheel | Zoom in / out |
| <kbd>Ctrl</kbd> + <kbd>+</kbd> / <kbd>Ctrl</kbd> + <kbd>-</kbd> | Zoom in / out in 10% steps |
| <kbd>Ctrl</kbd> + <kbd>0</kbd> | Reset zoom to 100% (the top-row zero key, whatever its label on your layout) |
| Middle mouse drag | Pan the canvas |

### Editing

| Shortcut | Action |
|:--|:--|
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> | Undo |
| <kbd>Ctrl</kbd> + <kbd>Y</kbd> / <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> | Redo |
| <kbd>Delete</kbd> / <kbd>Backspace</kbd> | Remove the selected object |
| Arrow keys | Nudge the selected object |
| <kbd>Ctrl</kbd> + arrow keys | Nudge in larger steps |
| Hold <kbd>Ctrl</kbd> while rotating | Snap to 15° steps |
