import cv2
import os

video_path = r"C:\Users\roych\.gemini\antigravity\brain\9902c63b-eecd-4106-b61b-3af04bb3cb9e\.user_uploaded\media_1793775300511_7ee28fbf.mp4"
output_dir = r"C:\Users\roych\.gemini\antigravity\brain\9902c63b-eecd-4106-b61b-3af04bb3cb9e\inspiration_2_frames"
os.makedirs(output_dir, exist_ok=True)

cap = cv2.VideoCapture(video_path)
if not cap.isOpened():
    print("Error opening video")
    exit(1)

total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
fps = cap.get(cv2.CAP_PROP_FPS)
duration = total_frames / fps if fps > 0 else 0
print(f"Total frames: {total_frames}, FPS: {fps}, Duration: {duration:.2f}s")

# Extract 15 evenly spaced frames
num_samples = 15
step = max(1, total_frames // num_samples)

frame_idx = 0
saved_count = 0
while True:
    ret, frame = cap.read()
    if not ret:
        break
    if frame_idx % step == 0 and saved_count < num_samples:
        out_path = os.path.join(output_dir, f"frame_{saved_count:02d}_{frame_idx}.jpg")
        cv2.imwrite(out_path, frame)
        print(f"Saved: {out_path}")
        saved_count += 1
    frame_idx += 1

cap.release()
print(f"Finished extracting {saved_count} frames.")

