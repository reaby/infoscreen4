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

The toolbar has two rows. The top row works on the slide as a whole, the bottom row on its objects. Each section is labelled.

| Row | Section | Tools |
|:--|:--|:--|
| Top | **Slide** | Bundle, New bundle, New slide, Load slide, Save slide, Show once on display |
| Top | **History** | Undo, Redo |
| Top | **View** | Zoom out / in, Zoom 1×, Fit to screen, Show bundle background |
| Bottom | **Insert** | Pen, Add Rectangle, Add Text, Add Image from file, Add Video from file |
| Bottom | **Style** | Fill color, Stroke color, Stroke width, Border radius |
| Bottom | **Text** | Font, Manage fonts, Font weight, Font size, Italic, Underline, Align left / center / right / justify |
| Bottom | **Arrange** | Center horizontally / vertically / both, Align left / right edges |
| Bottom | **Order** | Bring to front, Bring forward, Send backward, Send to back (also in the right-click menu under **Order**) |
| Bottom | **Resize** | Fit to screen, Fill screen, for a selected image or video (also in the right-click menu under **Resize**) |

**Admin** (back to the admin page) is at the start of the top row and **Shortcut help** at its end.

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
| <kbd>Ctrl</kbd> + <kbd>D</kbd> | Duplicate the selected objects |
| Arrow keys | Nudge the selected object |
| <kbd>Ctrl</kbd> + arrow keys | Nudge in larger steps |
| Hold <kbd>Ctrl</kbd> while rotating | Snap to 15° steps |
