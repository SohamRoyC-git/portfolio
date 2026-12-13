import cv2

img = cv2.imread(r"public\assets\3d_room_workspace.jpg")
x, y, bw, bh = 515, 309, 346, 224

# Draw 2px bright green rectangle
cv2.rectangle(img, (x, y), (x + bw, y + bh), (0, 255, 0), 2)
cv2.imwrite(r"C:\Users\roych\.gemini\antigravity\brain\9902c63b-eecd-4106-b61b-3af04bb3cb9e\screen_box_check.jpg", img)
print("Saved box check.")

