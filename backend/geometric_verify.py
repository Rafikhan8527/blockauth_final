import sys
import cv2
import numpy as np
import json

def geometric_similarity(img1_path, img2_path):
    img1 = cv2.imread(img1_path, cv2.IMREAD_GRAYSCALE)
    img2 = cv2.imread(img2_path, cv2.IMREAD_GRAYSCALE)
    if img1 is None or img2 is None:
        return {
            "inlier_ratio": 0.0,
            "inliers": 0,
            "total_matches": 0,
            "total_keypoints_img1": 0,
            "total_keypoints_img2": 0,
            "descriptor_shape_img1": [],
            "descriptor_sample": []
        }

    sift = cv2.SIFT_create()
    kp1, des1 = sift.detectAndCompute(img1, None)
    kp2, des2 = sift.detectAndCompute(img2, None)

    total_keypoints1 = len(kp1) if kp1 is not None else 0
    total_keypoints2 = len(kp2) if kp2 is not None else 0

    # Prepare descriptor info for the first image (would be stored in DB)
    descriptor_shape = list(des1.shape) if des1 is not None else []
    descriptor_sample = des1[0][:5].tolist() if des1 is not None else []

    if des1 is None or des2 is None or total_keypoints1 < 10 or total_keypoints2 < 10:
        return {
            "inlier_ratio": 0.0,
            "inliers": 0,
            "total_matches": 0,
            "total_keypoints_img1": total_keypoints1,
            "total_keypoints_img2": total_keypoints2,
            "descriptor_shape_img1": descriptor_shape,
            "descriptor_sample": descriptor_sample
        }

    # FLANN matcher
    FLANN_INDEX_KDTREE = 1
    index_params = dict(algorithm=FLANN_INDEX_KDTREE, trees=5)
    search_params = dict(checks=50)
    flann = cv2.FlannBasedMatcher(index_params, search_params)
    matches = flann.knnMatch(des1, des2, k=2)

    good_matches = []
    for m, n in matches:
        if m.distance < 0.75 * n.distance:
            good_matches.append(m)

    total_matches = len(good_matches)
    if total_matches < 10:
        return {
            "inlier_ratio": 0.0,
            "inliers": 0,
            "total_matches": total_matches,
            "total_keypoints_img1": total_keypoints1,
            "total_keypoints_img2": total_keypoints2,
            "descriptor_shape_img1": descriptor_shape,
            "descriptor_sample": descriptor_sample
        }

    src_pts = np.float32([kp1[m.queryIdx].pt for m in good_matches]).reshape(-1, 1, 2)
    dst_pts = np.float32([kp2[m.trainIdx].pt for m in good_matches]).reshape(-1, 1, 2)

    M, mask = cv2.findHomography(src_pts, dst_pts, cv2.RANSAC, 5.0)
    if M is None:
        return {
            "inlier_ratio": 0.0,
            "inliers": 0,
            "total_matches": total_matches,
            "total_keypoints_img1": total_keypoints1,
            "total_keypoints_img2": total_keypoints2,
            "descriptor_shape_img1": descriptor_shape,
            "descriptor_sample": descriptor_sample
        }

    inliers = int(mask.sum())
    inlier_ratio = inliers / total_matches if total_matches > 0 else 0.0
    return {
        "inlier_ratio": float(inlier_ratio),
        "inliers": inliers,
        "total_matches": total_matches,
        "total_keypoints_img1": total_keypoints1,
        "total_keypoints_img2": total_keypoints2,
        "descriptor_shape_img1": descriptor_shape,
        "descriptor_sample": descriptor_sample
    }

if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(json.dumps({
            "inlier_ratio": 0.0,
            "inliers": 0,
            "total_matches": 0,
            "total_keypoints_img1": 0,
            "total_keypoints_img2": 0,
            "descriptor_shape_img1": [],
            "descriptor_sample": []
        }))
        sys.exit(1)
    result = geometric_similarity(sys.argv[1], sys.argv[2])
    print(json.dumps(result))