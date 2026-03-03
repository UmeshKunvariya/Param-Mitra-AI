import numpy as np
from sklearn.linear_model import LinearRegression, LogisticRegression
from datetime import datetime, timedelta

def estimate_burnout_risk(signals: list) -> float:
    """
    Estimates burnout probability (0.0 to 1.0) using Logistic Regression.
    Features: sleep_hours, study_hours, stress_level, deadline_days_left.
    """
    if len(signals) < 3:
        return 0.2  # Baseline risk for new users
    
    # Synthetic training data for the "mental model" of burnout
    # This simulates a pre-trained understanding of burnout patterns
    X_train = np.array([
        [8, 2, 0.2, 10], [7, 4, 0.4, 7], [6, 6, 0.6, 5], 
        [5, 8, 0.8, 3], [4, 10, 0.9, 1], [9, 1, 0.1, 14]
    ])
    y_train = np.array([0, 0, 1, 1, 1, 0]) # 1 = High Burnout Risk
    
    model = LogisticRegression()
    model.fit(X_train, y_train)
    
    # Current user signal (latest)
    latest = signals[-1]
    X_current = np.array([[
        latest.sleep_hours, 
        latest.study_hours, 
        latest.stress_level, 
        latest.deadline_days_left
    ]])
    
    # Return probability of class 1
    prob = model.predict_proba(X_current)[0][1]
    return float(prob)

def estimate_stress_spike(signals: list) -> float:
    """
    Predicts if a stress spike is likely in the next 48 hours.
    Based on moving average and trend.
    """
    if len(signals) < 3:
        return 0.1
    
    stress_levels = [s.stress_level for s in signals]
    avg_stress = sum(stress_levels) / len(stress_levels)
    last_stress = stress_levels[-1]
    
    # Simple trend detection
    trend = last_stress - stress_levels[-2]
    
    # Probability increases if current stress is above average and trending up
    spike_prob = 0.3
    if last_stress > avg_stress:
        spike_prob += 0.3
    if trend > 0:
        spike_prob += 0.2
    
    return min(0.95, spike_prob)

def estimate_productivity_drop(signals: list) -> float:
    """
    Predicts likelihood of a productivity drop using Linear Regression on study hours vs sleep/stress.
    """
    if len(signals) < 5:
        return 0.1
    
    # Feature matrix: [sleep, stress, deadline]
    X = np.array([[s.sleep_hours, s.stress_level, s.deadline_days_left] for s in signals])
    y = np.array([s.study_hours for s in signals])
    
    model = LinearRegression()
    model.fit(X, y)
    
    # Prediction for "tomorrow" (assuming same stats as today but slightly more tired)
    latest = signals[-1]
    X_pred = np.array([[latest.sleep_hours * 0.9, latest.stress_level * 1.1, max(0, latest.deadline_days_left - 1)]])
    
    pred_study = model.predict(X_pred)[0]
    avg_study = sum(y) / len(y)
    
    # If predicted study is significantly lower than average, drop likelihood is high
    if avg_study == 0: return 0.0
    drop_ratio = (avg_study - pred_study) / avg_study
    return float(np.clip(drop_ratio, 0, 1))

def get_wellness_summary(signals: list, burnout_prob: float, stress_spike: float):
    """Uses the numeric results to generate a human-readable summary for Param Mitra."""
    if not signals:
        return "I'm still learning your patterns. Keep logging your day!"
    
    latest = signals[-1]
    
    if burnout_prob > 0.7:
        return f"Hey, you're hitting the red zone. Your sleep ({latest.sleep_hours}h) is low and study load is high. You need a break before you crash."
    if stress_spike > 0.6:
        return "I'm seeing a pattern here. Based on your stress levels trending up, you might see a major spike in the next 48 hours. Let's get ahead of it."
    
    return "You're doing alright, but keep an eye on your rest. Consistency is key!"
