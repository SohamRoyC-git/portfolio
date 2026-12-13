import cv2
import numpy as np

img = cv2.imread(r"public\assets\3d_room_workspace.jpg")
h, w, _ = img.shape
print(f"Image dimensions: {w}x{h}")

# The screen is the dark gray rectangle in the center
# Let's inspect pixel values in the center area
# Center is x ~ w/2, y ~ h/2
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

# Find dark rectangular region near center
# Threshold for dark screen pixels
dark_mask = (gray < 85) & (gray > 40)

# Crop around center region
cx, cy = w // 2, int(h * 0.55)
region = dark_mask[int(h * 0.35):int(h * 0.75), int(w * 0.3):int(w * 0.7)]

# Find contours in region
contours, _ = cv2.findContours(dark_mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
best_box = None
max_area = 0

for c in contours:
    x, y, bw, bh = cv2.boundingRect(c)
    aspect = bw / float(bh)
    # Check if aspect ratio is roughly 16:10 (~1.4 to 1.7) and large area
    if 1.3 < aspect < 1.8 and bw > 300 and bh > 200:
        area = bw * bh
        if area > max_area:
            max_area = area
            best_box = (x, y, bw, bh)

if best_box:
    x, y, bw, bh = best_box
    print(f"Detected screen bounding box: x={x}, y={y}, width={bw}, height={bh}")
    print(f"Percentages: left={x/w*100:.2f}%, top={y/h*100:.2f}%, width={bw/w*100:.2f}%, height={bh/h*100:.2f}%")
else:
    print("Bounding box not automatically found, inspecting manually near center...")

