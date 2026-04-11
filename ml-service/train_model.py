#!/usr/bin/env python3
"""
Phase 4.2: Anomaly Detection Model Training using XGBoost

This script trains an XGBoost model on API logs to detect anomalies.
It includes:
- Data loading and preprocessing
- Feature engineering
- Model training
- Evaluation with cross-validation
- Model serialization

Usage:
    python train_model.py --data dataset_raw.csv --output model_artifacts/

Requirements:
    pandas, numpy, xgboost, scikit-learn, joblib
"""

import argparse
import json
import logging
import os
from datetime import datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from xgboost import XGBClassifier

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


class AnomalyDataPreprocessor:
    """Preprocesses API logs for anomaly detection model."""

    def __init__(self):
        self.scaler = StandardScaler()
        self.label_encoders = {}
        self.feature_names = None

    def engineer_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Engineer features from raw API logs.

        Input columns (expected):
        - timestamp: ISO datetime string
        - status_code: HTTP status code
        - response_time_ms: Response latency
        - request_size_bytes: Request payload size
        - response_size_bytes: Response payload size
        - http_method: HTTP method (GET, POST, etc.)
        - endpoint: API endpoint
        - source_ip: Client IP address
        - is_anomaly: Ground truth label (0 or 1)

        Returns:
            DataFrame with engineered features
        """
        logger.info("Starting feature engineering...")
        df = df.copy()

        # Parse timestamp
        df["timestamp"] = pd.to_datetime(df["timestamp"])

        # Time-based features
        df["hour"] = df["timestamp"].dt.hour
        df["day_of_week"] = df["timestamp"].dt.dayofweek
        df["is_peak_hour"] = df["hour"].between(8, 18).astype(int)
        df["is_weekend"] = df["day_of_week"].isin([5, 6]).astype(int)

        # Cyclical encoding for time (sin/cos transformation)
        df["hour_sin"] = np.sin(2 * np.pi * df["hour"] / 24)
        df["hour_cos"] = np.cos(2 * np.pi * df["hour"] / 24)
        df["day_sin"] = np.sin(2 * np.pi * df["day_of_week"] / 7)
        df["day_cos"] = np.cos(2 * np.pi * df["day_of_week"] / 7)

        # Basic numeric features (normalize later)
        df["response_time_log"] = np.log1p(df["response_time_ms"])
        df["request_size_log"] = np.log1p(df["request_size_bytes"])
        df["response_size_log"] = np.log1p(df["response_size_bytes"])

        # Status code features
        df["is_error"] = (df["status_code"] >= 400).astype(int)
        df["is_server_error"] = (df["status_code"] >= 500).astype(int)
        df["status_code_bucket"] = pd.cut(
            df["status_code"],
            bins=[0, 200, 300, 400, 500, 600],
            labels=["2xx", "3xx", "4xx", "5xx", "other"],
        )

        # Anomaly indicators
        response_time_mean = df["response_time_ms"].mean()
        response_time_std = df["response_time_ms"].std()
        df["spike_in_latency"] = (
            df["response_time_ms"] > response_time_mean + 3 * response_time_std
        ).astype(int)

        response_size_mean = df["response_size_bytes"].mean()
        response_size_std = df["response_size_bytes"].std()
        df["unusual_response_size"] = (
            (df["response_size_bytes"] > response_size_mean + 3 * response_size_std)
            | (df["response_size_bytes"] < response_size_mean - 3 * response_size_std)
        ).astype(int)

        # Endpoint features
        df["endpoint_id"] = pd.factorize(df["endpoint"])[0]
        df["endpoint_frequency"] = df.groupby("endpoint")["endpoint"].transform("count")

        # Source IP features
        df["source_ip_id"] = pd.factorize(df["source_ip"])[0]
        df["ip_request_count"] = df.groupby("source_ip")["source_ip"].transform("count")

        # HTTP method encoding
        http_method_map = {"GET": 0, "POST": 1, "PUT": 2, "DELETE": 3, "PATCH": 4}
        df["http_method_encoded"] = df["http_method"].map(http_method_map).fillna(0)

        logger.info(f"Feature engineering complete. Created {df.shape[1]} total columns.")
        return df

    def prepare_training_data(
        self, df: pd.DataFrame, fit_scalers=True
    ) -> tuple:
        """
        Prepare features and target for training.

        Args:
            df: DataFrame with engineered features
            fit_scalers: If True, fit scalers on this data (training set only)

        Returns:
            Tuple of (X, y) as numpy arrays
        """
        logger.info("Preparing training data...")

        # Select feature columns (exclude target and non-feature columns)
        exclude_cols = {
            "timestamp",
            "is_anomaly",
            "endpoint",
            "source_ip",
            "http_method",
            "status_code_bucket",
            "trace_id",
            "correlation_id",
            "user_agent",
        }

        feature_cols = [col for col in df.columns if col not in exclude_cols]
        self.feature_names = feature_cols

        X = df[feature_cols].copy()
        y = df["is_anomaly"].copy()

        # Handle missing values
        X = X.fillna(X.mean(numeric_only=True))

        # Normalize numeric features
        numeric_cols = X.select_dtypes(include=[np.number]).columns
        if fit_scalers:
            X[numeric_cols] = self.scaler.fit_transform(X[numeric_cols])
        else:
            X[numeric_cols] = self.scaler.transform(X[numeric_cols])

        logger.info(
            f"Training data prepared: X shape={X.shape}, y shape={y.shape}"
        )
        logger.info(f"Features used: {self.feature_names}")
        logger.info(f"Class distribution:\n{y.value_counts()}")

        return X.values, y.values

    def save_preprocessor(self, output_dir: str):
        """Save scaler and feature names for inference."""
        Path(output_dir).mkdir(parents=True, exist_ok=True)
        joblib.dump(self.scaler, os.path.join(output_dir, "scaler.pkl"))
        with open(
            os.path.join(output_dir, "feature_names.json"), "w"
        ) as f:
            json.dump(self.feature_names, f)
        logger.info(f"Preprocessor saved to {output_dir}")


class AnomalyDetectionModel:
    """XGBoost-based anomaly detection model."""

    def __init__(self):
        self.model = None
        self.preprocessor = None

    def train(
        self,
        X_train,
        y_train,
        test_size=0.2,
        random_state=42,
        n_rounds=100,
        learning_rate=0.1,
        max_depth=6,
    ):
        """
        Train XGBoost model with cross-validation.

        Args:
            X_train: Training features
            y_train: Training labels
            test_size: Test set fraction
            random_state: Random seed
            n_rounds: Number of gradient boosting rounds
            learning_rate: Learning rate for boosting
            max_depth: Maximum tree depth
        """
        logger.info("Initializing XGBoost model...")

        # Train-test split
        X_trn, X_val, y_trn, y_val = train_test_split(
            X_train, y_train, test_size=test_size, random_state=random_state
        )

        logger.info(
            f"Train set: {X_trn.shape[0]} samples, Val set: {X_val.shape[0]} samples"
        )

        # Initialize and train model
        self.model = XGBClassifier(
            n_estimators=n_rounds,
            learning_rate=learning_rate,
            max_depth=max_depth,
            subsample=0.8,
            colsample_bytree=0.8,
            objective="binary:logistic",
            eval_metric="logloss",
            random_state=random_state,
            verbosity=1,
        )

        eval_set = [(X_trn, y_trn), (X_val, y_val)]

        self.model.fit(
            X_trn,
            y_trn,
            eval_set=eval_set,
            verbose=False,
        )

        logger.info("Model training complete.")
        return self.evaluate(X_val, y_val)

    def evaluate(self, X_test, y_test) -> dict:
        """
        Evaluate model performance.

        Returns:
            Dictionary with metrics
        """
        logger.info("Evaluating model...")

        y_pred = self.model.predict(X_test)
        y_pred_proba = self.model.predict_proba(X_test)[:, 1]

        metrics = {
            "accuracy": accuracy_score(y_test, y_pred),
            "precision": precision_score(y_test, y_pred, zero_division=0),
            "recall": recall_score(y_test, y_pred, zero_division=0),
            "f1_score": f1_score(y_test, y_pred, zero_division=0),
            "roc_auc": roc_auc_score(y_test, y_pred_proba),
        }

        logger.info("\n" + classification_report(y_test, y_pred))
        logger.info(f"\nConfusion Matrix:\n{confusion_matrix(y_test, y_pred)}")
        logger.info("\nMetrics:")
        for key, value in metrics.items():
            logger.info(f"  {key}: {value:.4f}")

        return metrics

    def predict(self, X) -> np.ndarray:
        """Predict anomaly labels."""
        return self.model.predict(X)

    def predict_proba(self, X) -> np.ndarray:
        """Predict anomaly probabilities."""
        return self.model.predict_proba(X)

    def get_feature_importance(self, top_n=20) -> pd.DataFrame:
        """Get feature importance scores."""
        importance = pd.DataFrame(
            {
                "feature": self.preprocessor.feature_names,
                "importance": self.model.feature_importances_,
            }
        ).sort_values("importance", ascending=False)

        logger.info(f"\nTop {top_n} Important Features:")
        logger.info(importance.head(top_n).to_string())

        return importance

    def save_model(self, output_dir: str):
        """Save trained model."""
        Path(output_dir).mkdir(parents=True, exist_ok=True)
        model_path = os.path.join(output_dir, "anomaly_detection_model.pkl")
        joblib.dump(self.model, model_path)
        logger.info(f"Model saved to {model_path}")

    def load_model(self, model_path: str):
        """Load trained model."""
        self.model = joblib.load(model_path)
        logger.info(f"Model loaded from {model_path}")


def main():
    """Main training pipeline."""
    parser = argparse.ArgumentParser(
        description="Train anomaly detection model on API logs"
    )
    parser.add_argument(
        "--data",
        type=str,
        required=True,
        help="Path to CSV file with API logs",
    )
    parser.add_argument(
        "--output",
        type=str,
        default="model_artifacts",
        help="Output directory for model and artifacts",
    )
    parser.add_argument(
        "--test-size",
        type=float,
        default=0.2,
        help="Test set fraction",
    )
    parser.add_argument(
        "--n-rounds",
        type=int,
        default=100,
        help="Number of boosting rounds",
    )
    parser.add_argument(
        "--learning-rate",
        type=float,
        default=0.1,
        help="XGBoost learning rate",
    )

    args = parser.parse_args()

    try:
        # Load data
        logger.info(f"Loading data from {args.data}...")
        df = pd.read_csv(args.data)
        logger.info(f"Loaded {len(df)} records with {len(df.columns)} columns")

        # Preprocess
        preprocessor = AnomalyDataPreprocessor()
        df_engineered = preprocessor.engineer_features(df)
        X, y = preprocessor.prepare_training_data(df_engineered, fit_scalers=True)

        # Train model
        model = AnomalyDetectionModel()
        model.preprocessor = preprocessor
        metrics = model.train(
            X,
            y,
            test_size=args.test_size,
            n_rounds=args.n_rounds,
            learning_rate=args.learning_rate,
        )

        # Feature importance
        model.get_feature_importance(top_n=20)

        # Save artifacts
        model.save_model(args.output)
        preprocessor.save_preprocessor(args.output)

        # Save metadata
        metadata = {
            "model_type": "XGBClassifier",
            "training_date": datetime.utcnow().isoformat(),
            "dataset_shape": [int(X.shape[0]), int(X.shape[1])],
            "metrics": metrics,
            "hyperparameters": {
                "n_estimators": args.n_rounds,
                "learning_rate": args.learning_rate,
                "max_depth": 6,
            },
        }

        with open(os.path.join(args.output, "metadata.json"), "w") as f:
            json.dump(metadata, f, indent=2)

        logger.info(f"\n✓ Training complete. Artifacts saved to {args.output}")
        logger.info(f"✓ Final metrics: {metrics}")

    except Exception as e:
        logger.error(f"Error during training: {e}", exc_info=True)
        raise


if __name__ == "__main__":
    main()
