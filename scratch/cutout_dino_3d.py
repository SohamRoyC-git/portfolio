from PIL import Image
from collections import deque

def cutout_exterior_white(input_path, output_path, threshold=238):
    img = Image.open(input_path).convert("RGBA")
    width, height = img.size
    pixels = img.load()

    visited = [[False] * width for _ in range(height)]
    queue = deque()

    def is_white_bg(r, g, b):
        return r >= threshold and g >= threshold and b >= threshold

    # 1. Seed flood-fill from all four outer edges
    for x in range(width):
        queue.append((x, 0))
        queue.append((x, height - 1))
    for y in range(height):
        queue.append((0, y))
        queue.append((width - 1, y))

    # 2. Also seed any pure-white enclosed pockets in the headphone arch area (top 30% of image)
    for y in range(int(height * 0.08), int(height * 0.28), 4):
        for x in range(int(width * 0.22), int(width * 0.78), 4):
            r, g, b, a = pixels[x, y]
            if r >= 248 and g >= 248 and b >= 248:
                queue.append((x, y))

    # BFS flood-fill
    while queue:
        x, y = queue.popleft()
        if x < 0 or x >= width or y < 0 or y >= height:
            continue
        if visited[y][x]:
            continue
        visited[y][x] = True

        r, g, b, a = pixels[x, y]
        if is_white_bg(r, g, b):
            pixels[x, y] = (0, 0, 0, 0)
            queue.append((x + 1, y))
            queue.append((x - 1, y))
            queue.append((x, y + 1))
            queue.append((x, y - 1))

    # 3. Anti-alias & defringe 1-2px border adjacent to transparent background
    alpha_mask = [[pixels[x, y][3] for x in range(width)] for y in range(height)]
    for y in range(1, height - 1):
        for x in range(1, width - 1):
            if alpha_mask[y][x] > 0:
                neighbors_transparent = (
                    (alpha_mask[y-1][x] == 0) +
                    (alpha_mask[y+1][x] == 0) +
                    (alpha_mask[y][x-1] == 0) +
                    (alpha_mask[y][x+1] == 0)
                )
                if neighbors_transparent >= 1:
                    r, g, b, _ = pixels[x, y]
                    # If edge pixel is bright/washed out from white anti-aliasing, feather & defringe
                    lum = (r + g + b) / 3.0
                    if lum > 170:
                        new_a = max(0, min(255, int((255 - lum) * 3.0)))
                        # Defringe toward darker tone
                        pixels[x, y] = (int(r * 0.55), int(g * 0.55), int(b * 0.55), new_a)

    # 4. Crop tightly with 16px padding
    bbox = img.getbbox()
    if bbox:
        pad = 16
        crop_box = (
            max(0, bbox[0] - pad),
            max(0, bbox[1] - pad),
            min(width, bbox[2] + pad),
            min(height, bbox[3] + pad),
        )
        img = img.crop(crop_box)

    img.save(output_path, "PNG")
    print(f"Saved flawless transparent PNG: {output_path}, size={img.size}")

if __name__ == "__main__":
    cutout_exterior_white(
        "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e/dino_mascot_3d_white_bg_1795546787789.jpg",
        "public/assets/dino_model_3d.png",
        threshold=235
    )
