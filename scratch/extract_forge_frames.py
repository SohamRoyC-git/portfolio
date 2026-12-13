import cv2
import os

video_path = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e/.user_uploaded/media_1793309307606_05ae3173.mp4"
out_dir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e/scratch/forge_frames"
os.makedirs(out_dir, exist_ok=True)

cap = cv2.VideoCapture(video_path)
fps = cap.get(cv2.CAP_PROP_FPS)
total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
duration = total_frames / fps if fps > 0 else 0
print(f"FPS: {fps}, Total Frames: {total_frames}, Duration: {duration:.2f}s")

# Extract a frame every 0.5s or key transition frames
saved = 0
for i in range(0, total_frames, max(1, int(fps * 0.4))):
    cap.set(cv2.CAP_PROP_POS_FRAMES, i)
    ret, frame = cap.read()
    if ret:
        cv2.imwrite(f"{out_dir}/frame_{i:04d}_{i/fps:.1f}s.jpg", frame)
        saved += 1
        if saved >= 25:
            break

cap.release()
print(f"Extracted {saved} frames to {out_dir}")

