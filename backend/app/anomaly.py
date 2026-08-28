import numpy as np
from sklearn.ensemble import IsolationForest
from typing import List, Dict, Any

class OrbitalAnomalyDetector:
    def __init__(self):
        pass

    def extract_features(self, objects: List[Dict[str, Any]]) -> np.ndarray:
        features = []
        for obj in objects:
            inc = float(obj.get("INCLINATION", 51.6))
            ecc = float(obj.get("ECCENTRICITY", 0.001))
            mean_motion = float(obj.get("MEAN_MOTION", 15.0))
            bstar = float(obj.get("BSTAR", 0.0001))
            mm_dot = float(obj.get("MEAN_MOTION_DOT", 0.0))
            alt = float(obj.get("ALTITUDE", 500.0))

            features.append([inc, ecc, mean_motion, bstar, mm_dot, alt])
        return np.array(features)

    def fit_and_score(self, objects: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        if not objects:
            return []

        X = self.extract_features(objects)
        # Always instantiate a fresh model instance for clean thread-safe execution
        model = IsolationForest(n_estimators=100, contamination=0.10, random_state=42)
        model.fit(X)

        # Decision function: lower values mean more anomalous
        raw_scores = model.decision_function(X)

        # Normalize raw scores to [0.0, 1.0] where 1.0 is highest anomaly risk
        min_s, max_s = raw_scores.min(), raw_scores.max()
        if max_s == min_s:
            norm_scores = np.zeros_like(raw_scores)
        else:
            norm_scores = 1.0 - (raw_scores - min_s) / (max_s - min_s)

        results = []
        for i, obj in enumerate(objects):
            score = float(round(norm_scores[i], 3))
            is_anomaly = score > 0.65 or (obj.get("OBJECT_TYPE") == "DEBRIS" and score > 0.55)
            
            # Determine primary anomaly driver factor
            primary_driver = "Stable Trajectory"
            if obj.get("BSTAR", 0.0) > 0.0005:
                primary_driver = "Atmospheric Drag Spike"
            elif abs(obj.get("MEAN_MOTION_DOT", 0.0)) > 0.00008:
                primary_driver = "Rapid Orbit Decay / Maneuver"
            elif obj.get("ECCENTRICITY", 0.0) > 0.005:
                primary_driver = "Eccentric Drift Anomaly"
            elif score > 0.65:
                primary_driver = "Unusual Inclination / Orbit Perturbation"

            obj_copy = dict(obj)
            obj_copy["anomaly_score"] = score
            obj_copy["is_anomaly"] = is_anomaly
            obj_copy["anomaly_driver"] = primary_driver if is_anomaly else "Normal"
            results.append(obj_copy)

        return results

anomaly_detector = OrbitalAnomalyDetector()
