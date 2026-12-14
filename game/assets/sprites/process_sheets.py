#!/usr/bin/env python3
"""
Green screen removal for sprite sheets using flood-fill from edges.
This preserves green elements INSIDE characters (like baker's checkered pants)
by only removing connected green regions that touch the image borders.
"""

import numpy as np
from PIL import Image
from scipy import ndimage
import os

SHEETS_DIR = os.path.join(os.path.dirname(__file__), 'sheets')
OUT_DIR = os.path.dirname(__file__)

CHARS = ['boxer', 'baker', 'maranza', 'lawyer', 'ultras', 'harbour']

def is_green_bg(r, g, b):
    """Detect green screen background pixels - generous to catch JPEG-blurred edges."""
    return ((g > 60) &
            (g > r * 1.1) &
            (g > b * 1.1) &
            ((g.astype(int) - np.maximum(r, b).astype(int)) > 10))

def process_sheet(name):
    raw_path = os.path.join(SHEETS_DIR, f'{name}_raw.jpg')
    out_path = os.path.join(OUT_DIR, f'{name}_sheet.png')

    if not os.path.exists(raw_path):
        print(f'  SKIP {name} — no raw file')
        return

    img = Image.open(raw_path).convert('RGBA')
    pixels = np.array(img)
    h, w = pixels.shape[:2]
    r, g, b = pixels[:,:,0], pixels[:,:,1], pixels[:,:,2]

    # Step 1: Create green mask (all pixels that look like green screen)
    green_mask = is_green_bg(r, g, b)

    # Step 2: Flood-fill from edges only — this ensures we only remove
    # green that's connected to the border (the background), NOT green
    # inside the character (like baker's pants)
    edge_seed = np.zeros_like(green_mask)
    edge_seed[0, :] = True
    edge_seed[-1, :] = True
    edge_seed[:, 0] = True
    edge_seed[:, -1] = True

    # Label connected components in the green mask
    labeled, num_features = ndimage.label(green_mask)

    # Find which labels touch the edges
    edge_labels = set(np.unique(labeled[edge_seed]))
    edge_labels.discard(0)  # 0 = not green

    # Only remove green regions connected to edges
    bg_mask = np.isin(labeled, list(edge_labels))

    # Step 3: Erode the character boundary slightly to remove green fringe
    # Invert bg_mask to get character mask, then erode, then invert back
    char_mask = ~bg_mask
    char_eroded = ndimage.binary_erosion(char_mask, iterations=1)
    # The fringe zone = was character but got eroded away
    fringe = char_mask & ~char_eroded

    # Step 4: For fringe pixels, desaturate any remaining green tint
    fringe_idx = np.where(fringe)
    for i in range(len(fringe_idx[0])):
        y, x = fringe_idx[0][i], fringe_idx[1][i]
        pr, pg, pb = int(pixels[y, x, 0]), int(pixels[y, x, 1]), int(pixels[y, x, 2])
        if pg > pr and pg > pb:
            avg = (pr + pg + pb) // 3
            mix = 0.6
            pixels[y, x, 0] = int(pr * (1-mix) + avg * mix)
            pixels[y, x, 1] = int(pg * (1-mix) + avg * mix)
            pixels[y, x, 2] = int(pb * (1-mix) + avg * mix)

    # Step 5: Set background alpha to 0
    pixels[bg_mask, 3] = 0

    # Step 5a: Desaturate green channel for ALL remaining opaque pixels.
    # This neutralizes any chromakey green remnants (armpits, gaps, edges)
    # without needing to detect specific pixels. Pushes green toward
    # the average of R and B, which preserves brightness but kills green tint.
    opaque = pixels[:,:,3] > 0
    r_f = pixels[:,:,0].astype(float)
    g_f = pixels[:,:,1].astype(float)
    b_f = pixels[:,:,2].astype(float)
    avg_rb = (r_f + b_f) / 2.0

    # How much green exceeds the R-B average
    green_excess = np.maximum(0, g_f - avg_rb)
    # Scale: mild green (excess < 5) left alone, everything else aggressively desaturated
    desat_strength = np.clip((green_excess - 4) / 15.0, 0, 1) * 0.95
    new_g = g_f - green_excess * desat_strength
    pixels[:,:,1] = np.where(opaque, np.clip(new_g, 0, 255).astype(np.uint8), pixels[:,:,1])

    # Step 5b: Fill small holes inside character silhouette
    # These are small transparent areas (armpits, between legs) that are
    # technically connected to the background but visually part of the character
    char_opaque = pixels[:,:,3] > 0
    # Fill holes: any transparent region NOT connected to edges
    filled = ndimage.binary_fill_holes(char_opaque)
    holes = filled & ~char_opaque
    if np.any(holes):
        # For hole pixels, sample color from nearest opaque neighbor
        hole_idx = np.where(holes)
        # Use distance transform to find nearest opaque pixel colors
        dist, nearest_idx = ndimage.distance_transform_edt(~char_opaque, return_indices=True)
        for i in range(len(hole_idx[0])):
            y, x = hole_idx[0][i], hole_idx[1][i]
            ny, nx = nearest_idx[0][y, x], nearest_idx[1][y, x]
            pixels[y, x, 0] = pixels[ny, nx, 0]
            pixels[y, x, 1] = pixels[ny, nx, 1]
            pixels[y, x, 2] = pixels[ny, nx, 2]
            pixels[y, x, 3] = 255

    # Step 6: Anti-alias the edges slightly
    # Expand bg by 1px and blend alpha
    bg_mask_updated = pixels[:,:,3] == 0
    bg_expanded = ndimage.binary_dilation(bg_mask_updated, iterations=1)
    edge_zone = bg_expanded & ~bg_mask_updated
    edge_idx = np.where(edge_zone)
    for i in range(len(edge_idx[0])):
        y, x = edge_idx[0][i], edge_idx[1][i]
        pixels[y, x, 3] = max(0, pixels[y, x, 3] - 80)

    # Step 7: Clear cell-boundary gutters to prevent adjacent-cell bleed.
    # AI-generated sheets often have limbs crossing cell boundaries.
    # We clear a gutter strip on every internal cell edge so that no
    # character art from one cell leaks into the neighbouring cell.
    COLS, ROWS = 5, 2
    cell_w = w // COLS
    cell_h = h // ROWS
    GUTTER = 14  # px to clear on each side of internal cell borders

    for row in range(ROWS):
        for col in range(COLS):
            x0 = col * cell_w
            y0 = row * cell_h
            x1 = x0 + cell_w
            y1 = y0 + cell_h
            # Clear left gutter (skip leftmost column)
            if col > 0:
                pixels[y0:y1, x0:x0+GUTTER, 3] = 0
            # Clear right gutter (skip rightmost column)
            if col < COLS - 1:
                pixels[y0:y1, x1-GUTTER:x1, 3] = 0
            # Clear top gutter (skip top row)
            if row > 0:
                pixels[y0:y0+GUTTER, x0:x1, 3] = 0
            # Clear bottom gutter (skip bottom row)
            if row < ROWS - 1:
                pixels[y1-GUTTER:y1, x0:x1, 3] = 0

    result = Image.fromarray(pixels)
    result.save(out_path, 'PNG', optimize=True)
    print(f'  OK {name} → {out_path}')

if __name__ == '__main__':
    print('Processing sprite sheets (edge-flood green removal)...')
    for name in CHARS:
        print(f'Processing {name}...')
        process_sheet(name)
    print('Done!')
